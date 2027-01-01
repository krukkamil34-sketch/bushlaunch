param([string]$name, [string]$dir, [string]$key = '')
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class W { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int t, bool r); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr h, ref P p); public struct R { public int l, t, r, b; } public struct P { public int x, y; } }
'@
$g = Get-Process java, javaw -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if ($g) { [void][W]::SetForegroundWindow($g.MainWindowHandle); Start-Sleep -Milliseconds 300 }
if ($key -match '^click (\d+) (\d+)$') { $p = New-Object W+P; [void][W]::ClientToScreen($g.MainWindowHandle, [ref]$p); [void][W]::SetCursorPos($p.x + [int]$Matches[1], $p.y + [int]$Matches[2]); Start-Sleep -Milliseconds 400; [W]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 90; [W]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero) }
elseif ($key -match '^key (\d+) (\d+) (\d+) (\d+)$') { $v = [byte]$Matches[1]; $sc = [byte]$Matches[2]; $x = [uint32]$Matches[3]; [W]::keybd_event($v, $sc, $x, [UIntPtr]::Zero); Start-Sleep -Milliseconds ([int]$Matches[4]); if ($name) { $s = 1 }; if ([int]$Matches[4] -gt 900) { $b = New-Object Drawing.Bitmap 1024, 700; [Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save("$dir\$name.png"); $name = '' }; [W]::keybd_event($v, $sc, ($x -bor 2), [UIntPtr]::Zero) }
if ($name) { Start-Sleep -Milliseconds 1500; $b = New-Object Drawing.Bitmap 1024, 700; [Drawing.Graphics]::FromImage($b).CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save("$dir\$name.png") }
Write-Output $g.MainWindowTitle
