# Local English demonstration audio. These are not ICORENIC model recordings.
Add-Type -AssemblyName System.Speech
$previewRoot = Join-Path $PSScriptRoot '../Main Web/assets/audio'
$previews = @(
    @{ Id='characters'; Voice='Microsoft Zira Desktop'; Rate=1; Text='Wait! Did that little cloud just talk? Come on, adventure is waiting. Let us see where the story takes us.' },
    @{ Id='entertainment'; Voice='Microsoft David Desktop'; Rate=1; Text='Tonight, a new story begins. Big ideas, unexpected moments, and a world of possibilities. Stay with us.' },
    @{ Id='advertisement'; Voice='Microsoft Zira Desktop'; Rate=0; Text='A little care in every detail. Discover something made for your everyday. Your next favorite is waiting.' },
    @{ Id='narration'; Voice='Microsoft David Desktop'; Rate=-1; Text='The city was still quiet when the first light reached the water. For a moment, everything felt possible.' },
    @{ Id='conversational'; Voice='Microsoft Zira Desktop'; Rate=0; Text='Hi there. It is good to hear from you. Tell me a little about what you need, and we can take it from there.' },
    @{ Id='educational'; Voice='Microsoft David Desktop'; Rate=-1; Text='Let us take this one step at a time. Listen to the example, try it yourself, and repeat whenever you need.' },
    @{ Id='social-media'; Voice='Microsoft Zira Desktop'; Rate=2; Text='Here is a small idea that can make a big difference. Start with your story, find your voice, and make it yours.' }
)
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    foreach ($preview in $previews) {
        $synth.SelectVoice($preview.Voice)
        $synth.Rate = $preview.Rate
        $synth.SetOutputToWaveFile((Join-Path $previewRoot ('library-' + $preview.Id + '.wav')))
        $synth.Speak($preview.Text)
        $synth.SetOutputToNull()
    }
} finally { $synth.Dispose() }
