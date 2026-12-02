param([string]$Deck, [string]$OutDir)
New-Item -ItemType Directory -Force $OutDir | Out-Null
Get-ChildItem $OutDir -Filter *.png | Remove-Item -Force
$ppt = New-Object -ComObject PowerPoint.Application
$hadOpen = $ppt.Presentations.Count
$p = $ppt.Presentations.Open($Deck, $true, $false, $false)
$i = 1
foreach ($s in $p.Slides) {
  $s.Export((Join-Path $OutDir ("slide-{0:D2}.png" -f $i)), "PNG", 1600, 900)
  $i++
}
$p.Close()
if ($hadOpen -eq 0) { $ppt.Quit() }
"Exported $($i-1) slides"
