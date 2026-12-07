; Inno Setup script for the AlphaStream Intelligence Windows installer.
; Built by .github/workflows/release.yml:
;   iscc /DPayload=<folder with the staged program files> /DAppVersion=<x.y.z> /DOutDir=<folder> alphastream.iss
; Installs for the current user only (no administrator rights needed). Installing a
; newer version over an existing one keeps the Python environments, keys and data.

#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
#ifndef Payload
  #error Payload folder not given
#endif
#ifndef OutDir
  #define OutDir "."
#endif

[Setup]
AppId={{8C4C6F4A-6B0B-4B1B-9D6E-A1F5A51A5701}
AppName=AlphaStream Intelligence
AppVersion={#AppVersion}
AppPublisher=AlphaStream
DefaultDirName={localappdata}\AlphaStream Intelligence
DefaultGroupName=AlphaStream Intelligence
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir={#OutDir}
OutputBaseFilename=AlphaStream-Intelligence-Setup
SetupIconFile={#Payload}\assets\brand\app-icon.ico
UninstallDisplayIcon={app}\assets\brand\app-icon.ico
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
; Setup shows its own message about the first-run download.
InfoBeforeFile=welcome.txt

[Files]
Source: "{#Payload}\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs ignoreversion; Excludes: ".venv\*,node_modules\*,.env"

[Run]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; \
  Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\scripts\installer\bootstrap.ps1"" -Root ""{app}"""; \
  StatusMsg: "Setting up the app, Ollama and the first model (this can take 10 to 20 minutes)..."; \
  Flags: waituntilterminated
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; \
  Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\scripts\launch-alphastream.ps1"""; \
  Description: "Open AlphaStream Intelligence now"; Flags: postinstall nowait skipifsilent runhidden

[UninstallRun]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; \
  Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""Remove-ItemProperty -Path HKCU:\Software\Microsoft\Windows\CurrentVersion\Run -Name 'AlphaStream Intelligence' -ErrorAction SilentlyContinue; Remove-Item ([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'AlphaStream Intelligence.lnk')) -ErrorAction SilentlyContinue; Remove-Item ([IO.Path]::Combine([Environment]::GetFolderPath('Programs'),'AlphaStream Intelligence.lnk')) -ErrorAction SilentlyContinue"""; \
  Flags: runhidden waituntilterminated

[UninstallDelete]
; Your settings, keys and chats live in your user folder (.openjarvis) and are left alone.
Type: filesandordirs; Name: "{app}\platform"
Type: filesandordirs; Name: "{app}\modules"
Type: filesandordirs; Name: "{app}\logs"
