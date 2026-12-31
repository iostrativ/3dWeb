# shot5.ps1 — capture clean 3D frames at the Part 5 seat shots.
# Usage: powershell -ExecutionPolicy Bypass -File vehicle/shot5.ps1
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$out = 'C:\Strativ\Projects\3dWeb\docs'
if (!(Test-Path $out)) { New-Item -ItemType Directory -Path $out | Out-Null }
foreach ($shot in @('seatDriver','seatPassenger','seatRear')) {
  $ud = Join-Path $env:TEMP ("opencode\shot5-" + $shot + "-" + (Get-Random))
  $png = Join-Path $out ("vehicle-p5-" + $shot + ".png")
  $url = "http://localhost:8000/vehicle/?shot=$shot&clean=1"
  $p = Start-Process -FilePath $chrome -ArgumentList @(
    '--headless=new', "--user-data-dir=$ud", '--enable-unsafe-swiftshader',
    '--no-first-run', '--no-default-browser-check', '--window-size=1600,900',
    '--virtual-time-budget=6000',
    "--screenshot=$png", $url
  ) -PassThru -Wait -NoNewWindow
  Start-Sleep -Milliseconds 300
  Remove-Item -Recurse -Force $ud -ErrorAction SilentlyContinue
  if (Test-Path $png) { "captured $png" } else { "FAILED $shot" }
}
