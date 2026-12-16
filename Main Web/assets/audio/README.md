# Sinhala greeting demos

## English category previews

The homepage uses `library-*.wav`: seven English scripts for Characters, Entertainment, Advertisement, Narration, Conversational, Educational, and Social Media. Generated locally with Microsoft Windows System.Speech (David and Zira Desktop) using `scripts/generate-library-previews.ps1` on 2026-12-07. These are illustrative synthesized clips, not ICORENIC model recordings or seven distinct model voices. The original greeting files below remain available on the separate voice samples page.

All four clips say: ආයුබෝවන්, කොහොමද ඔයාට?

Generated on 2026-11-30 using node-edge-tts 1.2.12 and Microsoft's online Sinhala voices.
These are synthesized demonstration clips, not ICORENIC model recordings.

| File | Voice | Rate | Pitch |
| --- | --- | --- | --- |
| greeting-warm.mp3 | si-LK-ThiliniNeural | -8% | default |
| greeting-expressive.mp3 | si-LK-ThiliniNeural | +8% | +4Hz |
| greeting-clear.mp3 | si-LK-SameeraNeural | default | default |
| greeting-calm.mp3 | si-LK-SameeraNeural | -15% | -3Hz |

The site plays the local MP3 files. Runtime playback does not contact a speech provider.
The character mouth, body, and waveform use a Web Audio analyser; they are not phoneme-level lip sync.
