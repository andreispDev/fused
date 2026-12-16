# Builds the Windows installer in three steps: screens, local server, desktop window.
# Needs: Node.js, the backend venv (backend\.venv), Rust and the Visual Studio C++ build tools.
# Result: desktop\src-tauri\target\release\bundle\nsis\Train of Thoughts_<version>_x64-setup.exe
# Each step is checked by its exit code. Not $ErrorActionPreference = "Stop": in Windows
# PowerShell 5.1 that turns any warning a tool prints (to stderr) into a fatal error.
$root = Split-Path $PSScriptRoot -Parent

function Invoke-Checked([string]$folder, [scriptblock]$command) {
    Push-Location $folder
    try {
        & $command
        if ($LASTEXITCODE -ne 0) { throw "Failed in ${folder}: $command" }
    } finally { Pop-Location }
}

Write-Host "1/3 Building the screens (frontend)"
Invoke-Checked "$root\frontend" { npm run build }

Write-Host "2/3 Bundling the local server (PyInstaller)"
Invoke-Checked "$root\backend" { .venv\Scripts\pip install -q -r requirements-desktop.txt }
Invoke-Checked $PSScriptRoot {
    ..\backend\.venv\Scripts\pyinstaller backend.spec --noconfirm `
        --distpath build\backend --workpath build\pyinstaller
}

Write-Host "3/3 Building the desktop app and installer (Tauri)"
Invoke-Checked $PSScriptRoot { npm install --silent }
Invoke-Checked $PSScriptRoot { npx tauri build }
