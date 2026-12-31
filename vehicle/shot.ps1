# shot.ps1 — capture clean 3D frames of the vehicle page at each shot.
# Usage: powershell -ExecutionPolicy Bypass -File vehicle/shot.ps1
# (headless Chrome --screenshot REQUIRES an explicit --user-data-dir here;
#  Chrome prints "bytes written" to stderr — that is a success, not an error)
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$out = 'C:\Strativ\Projects\3dWeb\docs'
if (!(Test-Path $out)) { New-Item -ItemType Directory -Path $out | Out-Null }
foreach ($shot in @('hero','side','front','rear')) {
  $ud = Join-Path $env:TEMP ("opencode\shot-" + $shot + "-" + (Get-Random))
  $png = Join-Path $out ("vehicle-p2-" + $shot + ".png")
  $p = Start-Process -FilePath $chrome -ArgumentList @(
    '--headless=new', "--user-data-dir=$ud", '--enable-unsafe-swiftshader',
    '--no-first-run', '--no-default-browser-check', '--window-size=1600,900',
    '--virtual-time-budget=6000',
    "--screenshot=$png", "http://localhost:8000/vehicle/?shot=$shot&clean=1"
  ) -PassThru -Wait -NoNewWindow
  Start-Sleep -Milliseconds 300
  Remove-Item -Recurse -Force $ud -ErrorAction SilentlyContinue
  if (Test-Path $png) { "captured $png" } else { "FAILED $shot" }
}