param(
  [string]$OutPath = (Join-Path $PSScriptRoot "..\..\src\windows\MoveNow.ico")
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2.0
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Render-MoveNowPng([int]$px) {
  $bmp = New-Object System.Drawing.Bitmap($px, $px, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::Transparent)

  $s = [float]$px
  $pad = $s * 0.085
  $cardW = $s - $pad * 2.0
  $corner = $s * 0.22
  $bgPath = New-RoundedRectPath $pad $pad $cardW $cardW $corner

  $oatmeal = [System.Drawing.Color]::FromArgb(255, 245, 242, 235)
  $bgBrush = New-Object System.Drawing.SolidBrush($oatmeal)
  $g.FillPath($bgBrush, $bgPath)

  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(20, 51, 56, 61), [Math]::Max(1.0, $s * 0.01))
  $g.DrawPath($borderPen, $bgPath)

  $cx = $s * 0.5
  $cy = $s * 0.5
  $haloR = $s * 0.31
  $haloBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(52, 115, 160, 143))
  $g.FillEllipse($haloBrush, $cx - $haloR, $cy - $haloR, $haloR * 2.0, $haloR * 2.0)

  $bodyW = $s * 0.42
  $bodyH = $s * 0.40
  $bodyPath = New-RoundedRectPath ($cx - $bodyW / 2.0) ($cy - $bodyH / 2.0) $bodyW $bodyH ($bodyW * 0.44)
  $apricot = [System.Drawing.Color]::FromArgb(255, 223, 134, 102)
  $bodyBrush = New-Object System.Drawing.SolidBrush($apricot)
  $g.FillPath($bodyBrush, $bodyPath)

  if ($px -ge 32) {
    $eyeW = $s * 0.038
    $eyeH = $s * 0.050
    $eyeY = $cy - $s * 0.015
    $offset = $s * 0.068
    $eyeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 41, 46, 48))
    $g.FillEllipse($eyeBrush, $cx - $offset - $eyeW / 2.0, $eyeY - $eyeH / 2.0, $eyeW, $eyeH)
    $g.FillEllipse($eyeBrush, $cx + $offset - $eyeW / 2.0, $eyeY - $eyeH / 2.0, $eyeW, $eyeH)
    $eyeBrush.Dispose()
  }

  $bgBrush.Dispose()
  $borderPen.Dispose()
  $haloBrush.Dispose()
  $bodyBrush.Dispose()
  $bgPath.Dispose()
  $bodyPath.Dispose()
  $g.Dispose()

  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  return ,($ms.ToArray())
}

$sizes = @(16, 32, 48, 256)
$pngList = @()
foreach ($sz in $sizes) {
  $pngList += ,(Render-MoveNowPng $sz)
}

$outDir = Split-Path -Parent $OutPath
if (!(Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }

$fs = [System.IO.File]::Open($OutPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)

# ICONDIR: Reserved(2), Type=1(2), Count(2)
$bw.Write([UInt16]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $sz = $sizes[$i]
  $bytes = $pngList[$i]
  $dimByte = if ($sz -ge 256) { [byte]0 } else { [byte]$sz }
  $bw.Write($dimByte)            # bWidth
  $bw.Write($dimByte)            # bHeight
  $bw.Write([byte]0)             # bColorCount
  $bw.Write([byte]0)             # bReserved
  $bw.Write([UInt16]1)           # wPlanes
  $bw.Write([UInt16]32)          # wBitCount
  $bw.Write([UInt32]$bytes.Length)
  $bw.Write([UInt32]$offset)
  $offset += $bytes.Length
}

foreach ($bytes in $pngList) {
  $bw.Write($bytes)
}

$bw.Flush()
$bw.Dispose()
$fs.Dispose()
Write-Host "Generated Windows icon: $OutPath"
