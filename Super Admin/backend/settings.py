"""Server-only configuration. No credentials in API responses or browser bundles."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRIVATE = ROOT / "private"
DATABASE_URL = os.getenv("VOICE_DATABASE_URL", "sqlite+aiosqlite:///" + (PRIVATE / "voice.sqlite").as_posix())
DEV_AUTH = os.getenv("VOICE_DEV_AUTH", "false").lower() == "true"
ORIGIN = os.getenv("VOICE_BROWSER_ORIGIN", "http://localhost:5173")
SUPABASE_URL = os.getenv("VOICE_SUPABASE_URL", "").rstrip("/")
LIVEKIT_URL = os.getenv("LIVEKIT_URL", "")
MAX_SECONDS = 180
LANGUAGES = ("en", "si", "ta", "si-en", "ta-en")


def capabilities():
    required = [
        "LIVEKIT_URL",
        "LIVEKIT_API_KEY",
        "LIVEKIT_API_SECRET",
        "SINHALA_API_BASE",
        "SINHALA_API_KEY",
        "VOICE_LLM_BASE",
        "VOICE_LLM_KEY",
        "VOICE_LLM_MODEL",
    ]
    missing = [key for key in required if not os.getenv(key)]
    return {
        "mode": "local development" if DEV_AUTH else "authenticated service",
        "real_configured": not missing,
        "real_enabled": False,
        "real_gate": "Disabled in local milestone; LiveKit media adapter and provider acceptance tests are pending.",
        "missing_variables": missing,
        "outbound_enabled": False,
        "payments_enabled": False,
        "languages": [
            dict(
                language=lang,
                documented=(
                    "Sinhala only; batch ASR/TTS, one default voice"
                    if lang == "si"
                    else "Not supported by supplied Sinhala v1 guide"
                ),
                configured=not missing and lang == "si",
                tested="NOT TESTED",
                mock="Scripted text fixtures only",
            )
            for lang in LANGUAGES
        ],
        "latency": "Useful audible latency NOT MEASURED; text-worker timing is not speech latency",
    }

# Fixture data is available only to isolated automated tests, never dashboard users.
SAMPLE_DATA = os.getenv('VOICE_TEST_FIXTURES', 'false').lower() == 'true'
