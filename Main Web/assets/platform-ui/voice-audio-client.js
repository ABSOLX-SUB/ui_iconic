export async function createVoiceAudio({
  onFrame = () => {},
  onError = () => {}
} = {}) {
  if (!navigator.mediaDevices?.getUserMedia ||
      !window.AudioContext ||
      !window.AudioWorkletNode) {
    throw new Error('This browser does not support live voice audio.');
  }

  const context = new AudioContext();

  let microphone;
  let source;
  let capture;
  let silentOutput;
  let closed = false;
  let capturing = false;
  let nextPlaybackTime = 0;

  const playing = new Set();

  function clearPlayback() {
    for (const node of playing) {
      try { node.stop(); } catch {}
      node.disconnect();
    }

    playing.clear();
    nextPlaybackTime = 0;
  }

  async function close() {
    if (closed) return;

    closed = true;
    capturing = false;

    clearPlayback();

    if (capture) {
      capture.port.onmessage = null;
      capture.disconnect();
    }

    source?.disconnect();
    silentOutput?.disconnect();

    microphone?.getTracks().forEach(track => track.stop());

    if (context.state !== 'closed') {
      await context.close();
    }
  }

  try {
    await context.resume();

    microphone = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      },
      video: false
    });

    await context.audioWorklet.addModule(
      new URL('./voice-capture-worklet.js', import.meta.url)
    );

    source = context.createMediaStreamSource(microphone);

    capture = new AudioWorkletNode(
      context,
      'voice-capture'
    );

    silentOutput = context.createGain();
    silentOutput.gain.value = 0;

    source.connect(capture);
    capture.connect(silentOutput);
    silentOutput.connect(context.destination);

    capture.port.onmessage = event => {
      if (closed || !capturing) return;

      if (event.data instanceof ArrayBuffer &&
          event.data.byteLength === 640) {
        onFrame(event.data);
      }
    };

    capture.addEventListener('processorerror', () => {
      onError('Microphone audio processing failed.');
      void close().catch(() => {});
    });

    microphone.getAudioTracks().forEach(track => {
      track.addEventListener('ended', () => {
        if (!closed) {
          onError('Microphone disconnected.');
          void close().catch(() => {});
        }
      });
    });

    return {
      startCapture() {
        if (!closed) capturing = true;
      },

      stopCapture() {
        capturing = false;
      },

      playPCM(frame) {
        if (closed ||
            !(frame instanceof ArrayBuffer) ||
            frame.byteLength === 0 ||
            frame.byteLength % 2 !== 0 ||
            frame.byteLength > 640) {
          return;
        }

        const view = new DataView(frame);

        const buffer = context.createBuffer(
          1,
          frame.byteLength / 2,
          16000
        );

        const samples = buffer.getChannelData(0);

        for (let i = 0; i < samples.length; i++) {
          samples[i] = view.getInt16(i * 2, true) / 32768;
        }

        if (nextPlaybackTime - context.currentTime > 3) {
          clearPlayback();
          onError('Voice playback buffer exceeded its limit.');
          return;
        }

        const node = context.createBufferSource();

        node.buffer = buffer;
        node.connect(context.destination);

        const startTime =
          nextPlaybackTime > context.currentTime
            ? nextPlaybackTime
            : context.currentTime + 0.08;

        playing.add(node);

        node.onended = () => {
          playing.delete(node);
          node.disconnect();
        };

        node.start(startTime);

        nextPlaybackTime = startTime + buffer.duration;
      },

      clearPlayback,
      close,

      isPlaying() {
        return playing.size > 0;
      }
    };
  } catch (error) {
    await close();
    throw error;
  }
}
