param([ValidateSet('init','api','voice','maintenance','test')][string]$Service='api')
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$voicePython=Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $voicePython)) {throw 'Create backend\.venv and install requirements.txt first. See README.md.'}
$env:VOICE_DEV_AUTH='true'
$env:VOICE_BROWSER_ORIGIN='http://localhost:5173'
switch ($Service) {
 'init' { & $voicePython -m alembic upgrade head; if ($LASTEXITCODE -eq 0) { & $voicePython -m db } }
 'api' { & $voicePython -m uvicorn api:app --host 127.0.0.1 --port 8010 }
 'voice' { & $voicePython voice_worker.py }
 'maintenance' { & $voicePython background_worker.py }
 'test' { & $voicePython -m pytest -q }
}
exit $LASTEXITCODE
