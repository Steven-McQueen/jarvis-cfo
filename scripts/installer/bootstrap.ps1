# AlphaStream Intelligence: sets up (or repairs) everything the app needs on this
# computer. Run by the installer after it copies the files, and by update.ps1 after
# new files are applied. Safe to run again at any time:
#   - never replaces an existing ~/.openjarvis\config.toml (and never runs `jarvis init`)
#   - never touches keys, data or the watchlist
#   - skips Ollama and models that are already there
param(
    [string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)),
    [string]$Model = "qwen3:1.7b",
    [switch]$SkipOllama,
    [switch]$SkipModel,
    [switch]$Quiet
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$logs = Join-Path $Root "logs"
New-Item -ItemType Directory -Force $logs | Out-Null
Start-Transcript -Path (Join-Path $logs "bootstrap.log") -Append | Out-Null

function Step($m) { Write-Host ""; Write-Host "== $m" }
$oj = Join-Path $Root "platform\openjarvis"
$backend = Join-Path $Root "modules\finance\backend"
$uv = Join-Path $Root "tools\uv.exe"
if (-not (Test-Path $uv)) { $uv = (Get-Command uv -ErrorAction SilentlyContinue).Source }
if (-not $uv) { throw "uv.exe is missing from the installation (tools\uv.exe)." }
$version = (Get-Content (Join-Path $Root "VERSION") -ErrorAction SilentlyContinue | Select-Object -First 1)
if (-not $version) { $version = "0.0.0" }

try {
    Step "Python environment for the app"
    # The upstream package takes its version from git tags; there is no git history here.
    $env:SETUPTOOLS_SCM_PRETEND_VERSION = "1.0.0"
    $env:HATCH_VCS_PRETEND_VERSION = "1.0.0"
    $env:UV_PYTHON_PREFERENCE = "managed"
    & $uv python install 3.12
    if ($LASTEXITCODE -ne 0) { throw "Could not install Python" }
    Push-Location $oj
    & $uv sync --extra server --python 3.12
    if ($LASTEXITCODE -ne 0) { throw "Could not install the app's Python packages" }
    $wheels = Join-Path $Root "wheels"
    if (Test-Path $wheels) {
        Get-ChildItem $wheels -Filter *.whl | ForEach-Object {
            & $uv pip install --python (Join-Path $oj ".venv\Scripts\python.exe") $_.FullName
            if ($LASTEXITCODE -ne 0) { Write-Warning "Optional component $($_.Name) did not install; memory search may be unavailable." }
        }
    }
    Pop-Location

    Step "Python environment for Finance"
    $venv = Join-Path $backend ".venv"
    if (-not (Test-Path (Join-Path $venv "Scripts\python.exe"))) {
        & $uv venv $venv --python 3.12
        if ($LASTEXITCODE -ne 0) { throw "Could not create the Finance environment" }
    }
    & $uv pip install --python (Join-Path $venv "Scripts\python.exe") `
        -r (Join-Path $backend "requirements.txt") -r (Join-Path $Root "modules\finance\mcp\requirements.txt")
    if ($LASTEXITCODE -ne 0) { throw "Could not install the Finance packages" }

    if (-not $SkipOllama) {
        Step "Ollama (local models)"
        $ollama = (Get-Command ollama -ErrorAction SilentlyContinue).Source
        if (-not $ollama) {
            $cand = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
            if (Test-Path $cand) { $ollama = $cand }
        }
        if ($ollama) { Write-Host "Ollama is already installed: $ollama" }
        else {
            $setup = Join-Path $env:TEMP "OllamaSetup.exe"
            Write-Host "Downloading Ollama..."
            Invoke-WebRequest "https://ollama.com/download/OllamaSetup.exe" -OutFile $setup
            Start-Process $setup -ArgumentList "/VERYSILENT", "/NORESTART" -Wait
            $ollama = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
            if (-not (Test-Path $ollama)) { Write-Warning "Ollama did not install. Install it from https://ollama.com and re-run this script."; $ollama = $null }
        }
        if ($ollama -and -not $SkipModel) {
            # Make sure the Ollama server is up, then pull a default model only if none exists.
            try { Invoke-RestMethod "http://127.0.0.1:11434/api/tags" -TimeoutSec 3 | Out-Null }
            catch {
                Start-Process $ollama -ArgumentList "serve" -WindowStyle Hidden
                Start-Sleep -Seconds 5
            }
            $have = @(& $ollama list 2>$null | Select-Object -Skip 1)
            if ($have.Count -eq 0) {
                Step "Default model $Model (one-time download)"
                & $ollama pull $Model
                if ($LASTEXITCODE -ne 0) { Write-Warning "Model download failed. Pull one later with: ollama pull $Model" }
            } else { Write-Host "Models already present, leaving them alone." }
        }
    }

    Step "App configuration"
    $cfgDir = Join-Path $env:USERPROFILE ".openjarvis"
    $cfg = Join-Path $cfgDir "config.toml"
    New-Item -ItemType Directory -Force $cfgDir | Out-Null
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    if (-not (Test-Path $cfg)) {
        $toml = @"
# AlphaStream Intelligence configuration (created by the installer; edit freely)
[engine]
default = "ollama"

[engine.ollama]
host = "http://localhost:11434"

[intelligence]
default_model = "$Model"

[security]
profile = "personal"
"@
        [System.IO.File]::WriteAllText($cfg, $toml + "`n", $utf8)
        Write-Host "Created $cfg"
    } else { Write-Host "Existing configuration kept: $cfg" }

    # Finance tools for the assistant (adds [tools.mcp] only if it is missing; keeps a backup).
    try { & (Join-Path $Root "scripts\register-finance-tools.ps1") } catch { Write-Warning "Finance tools not registered: $_" }

    Step "Shortcuts and start at login"
    & (Join-Path $Root "scripts\install-shortcuts.ps1")
    $run = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
    $launch = Join-Path $Root "scripts\launch-alphastream.ps1"
    $cmd = "`"$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe`" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$launch`" -NoWindow"
    Set-ItemProperty -Path $run -Name "AlphaStream Intelligence" -Value $cmd

    Set-Content -Path (Join-Path $Root "installed-version.txt") -Value $version
    Write-Host ""
    Write-Host "AlphaStream Intelligence $version is ready."
}
finally { Stop-Transcript | Out-Null }
