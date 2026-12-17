class VoiceCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();

    this.targetRate = 16000;
    this.phase = 0;
    this.sum = 0;
    this.weight = 0;
    this.frame = new ArrayBuffer(640);
    this.view = new DataView(this.frame);
    this.index = 0;
  }

  emitSample(value) {
    const sample = Math.max(-1, Math.min(1, value));

    this.view.setInt16(
      this.index * 2,
      Math.round(sample < 0 ? sample * 32768 : sample * 32767),
      true
    );

    this.index++;

    if (this.index === 320) {
      this.port.postMessage(this.frame, [this.frame]);

      this.frame = new ArrayBuffer(640);
      this.view = new DataView(this.frame);
      this.index = 0;
    }
  }

  process(inputs) {
    const channel = inputs[0]?.[0];

    if (!channel) return true;

    for (const value of channel) {
      let remaining = this.targetRate;

      while (remaining > 0) {
        const portion = Math.min(
          remaining,
          sampleRate - this.phase
        );

        this.sum += value * portion;
        this.weight += portion;
        this.phase += portion;
        remaining -= portion;

        if (this.phase >= sampleRate) {
          this.emitSample(this.sum / this.weight);
          this.phase = 0;
          this.sum = 0;
          this.weight = 0;
        }
      }
    }

    return true;
  }
}

registerProcessor('voice-capture', VoiceCaptureProcessor);
