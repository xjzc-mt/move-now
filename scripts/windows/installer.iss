#ifndef MyAppVersion
  #define MyAppVersion "0.1.0"
#endif

#ifndef StageDir
  #define StageDir "..\..\build\windows-stage"
#endif

#ifndef OutputDir
  #define OutputDir "..\..\build"
#endif

[Setup]
AppId={{9B7C5E44-6F31-4C5E-A28D-7A1E6F38C912}
AppName=MoveNow
AppVersion={#MyAppVersion}
AppVerName=MoveNow {#MyAppVersion}
AppPublisher=MoveNow Contributors
AppPublisherURL=https://github.com/xjzc-mt/move-now
AppSupportURL=https://github.com/xjzc-mt/move-now/issues
AppUpdatesURL=https://github.com/xjzc-mt/move-now/releases
DefaultDirName={autopf}\MoveNow
DefaultGroupName=MoveNow
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir={#OutputDir}
OutputBaseFilename=MoveNow-v{#MyAppVersion}-Windows-x64-setup
SetupIconFile=..\..\src\windows\MoveNow.ico
UninstallDisplayIcon={app}\MoveNow.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=force
RestartApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional shortcuts:"; Flags: unchecked

[Files]
Source: "{#StageDir}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\MoveNow"; Filename: "{app}\MoveNow.exe"
Name: "{group}\Uninstall MoveNow"; Filename: "{uninstallexe}"
Name: "{autodesktop}\MoveNow"; Filename: "{app}\MoveNow.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\MoveNow.exe"; Description: "Launch MoveNow"; Flags: nowait postinstall skipifsilent
Filename: "{app}\MoveNow.exe"; Flags: nowait skipifnotsilent
