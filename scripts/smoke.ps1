# Sprawdza gotowy BushClient-Setup.exe na prawdziwym Windowsie: instalacja, naprawa, start launchera i odinstalowanie.
param([string]$Setup = "dist\BushClient-Setup.exe")
$ErrorActionPreference = 'Stop'
$Setup = (Resolve-Path $Setup).Path
$dir = Join-Path $env:TEMP 'Zażółć gęślą\Bush Client'
$data = Join-Path $env:APPDATA '.bushlauncher'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\BushClient'
$desk = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Bush Client.lnk'
$menu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Bush Client.lnk'
function Check($what, $ok) { if ($ok) { Write-Host "  ok $what" } else { Get-Content (Join-Path $env:TEMP 'BushClient-Setup.log') -Encoding UTF8 -ErrorAction SilentlyContinue; throw "BŁĄD: $what" } }
function Install { $p = Start-Process $Setup -ArgumentList '/S', "`"--dir=$dir`"" -Wait -PassThru; Check 'instalator zakończył się poprawnie' ($p.ExitCode -eq 0) }

Install
$exe = Join-Path $dir 'Bush Client.exe'
Check 'pliki launchera' (Test-Path -LiteralPath $exe)
Check 'wpis na liście aplikacji' ((Get-ItemProperty $key).InstallLocation -eq $dir)
Check 'wydawca' ((Get-ItemProperty $key).Publisher -eq 'Bush Client Team')
Check 'skróty' ((Test-Path $desk) -and (Test-Path $menu))
Check 'cel skrótu' ((New-Object -ComObject WScript.Shell).CreateShortcut($desk).TargetPath -like '*Bush Client.exe')

New-Item -ItemType Directory -Force "$data\instances\test\saves\Swiat" | Out-Null
Set-Content "$data\instances\test\saves\Swiat\level.dat" 'x'
$before = (Get-FileHash (Join-Path $dir 'ffmpeg.dll')).Hash
Set-Content (Join-Path $dir 'ffmpeg.dll') 'zepsute'
Install
Check 'naprawa uszkodzonego pliku' ((Get-FileHash (Join-Path $dir 'ffmpeg.dll')).Hash -eq $before)

Start-Process $exe
$n = 0; while (-not (Test-Path "$data\launcher.pid") -and $n++ -lt 60) { Start-Sleep 1 }
Check 'launcher się uruchamia' (Test-Path "$data\launcher.pid")
Start-Process $exe -ArgumentList '--quit'
$n = 0; while ((Test-Path "$data\launcher.pid") -and $n++ -lt 30) { Start-Sleep 1 }
Check 'launcher zamyka się na prośbę instalatora' (-not (Test-Path "$data\launcher.pid"))
Start-Sleep 3

Start-Process $exe -ArgumentList '--uninstall', '/S' -Wait
$n = 0; while ((Test-Path -LiteralPath $dir) -and $n++ -lt 60) { Start-Sleep 1 }
if (Test-Path -LiteralPath $dir) { Get-ChildItem -LiteralPath $dir -Force | Select-Object -First 20 | ForEach-Object { Write-Host "  zostało: $($_.Name)" }; Get-ChildItem $env:TEMP -Filter 'bush-uninstall-*' | ForEach-Object { Write-Host "  skrypt: $($_.Name)" }; Get-Process | Where-Object { $_.ProcessName -match 'Bush|powershell' } | ForEach-Object { Write-Host "  proces: $($_.ProcessName) $($_.Id)" } }
Check 'pliki launchera usunięte' (-not (Test-Path -LiteralPath $dir))
Check 'wpis i skróty usunięte' (-not (Test-Path $key) -and -not (Test-Path $desk) -and -not (Test-Path $menu))
Check 'świat został' (Test-Path "$data\instances\test\saves\Swiat\level.dat")
Write-Host 'Instalator działa na tym systemie.'
