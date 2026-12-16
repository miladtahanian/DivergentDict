Add-Type -AssemblyName System.Drawing

function New-Icon {
  param(
    [int]$Size,
    [string]$OutPath,
    [bool]$Rounded = $true,
    [double]$GlyphScale = 0.62
  )
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(124, 111, 240),
    [System.Drawing.Color]::FromArgb(76, 63, 214),
    45.0
  )
  if ($Rounded) {
    $radius = [int]($Size * 0.22)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $radius * 2
    $path.AddArc(0, 0, $d, $d, 180, 90)
    $path.AddArc($Size - $d, 0, $d, $d, 270, 90)
    $path.AddArc($Size - $d, $Size - $d, $d, $d, 0, 90)
    $path.AddArc(0, $Size - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    $g.FillPath($brush, $path)
  } else {
    $g.FillRectangle($brush, $rect)
  }

  $fontSize = [single]($Size * $GlyphScale)
  $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $textRect = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
  $white = [System.Drawing.Brushes]::White
  $g.DrawString("D", $font, $white, $textRect, $format)

  $dot = [int]($Size * 0.09)
  $dotX = [int]($Size * 0.68)
  $dotY = [int]($Size * 0.27)
  $gold = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 209, 102))
  $g.FillEllipse($gold, $dotX, $dotY, $dot, $dot)

  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

New-Icon -Size 192 -OutPath "public/icons/icon-192.png"
New-Icon -Size 512 -OutPath "public/icons/icon-512.png"
New-Icon -Size 180 -OutPath "public/icons/apple-touch-icon.png"
New-Icon -Size 192 -OutPath "public/icons/maskable-192.png" -Rounded $false -GlyphScale 0.52
New-Icon -Size 512 -OutPath "public/icons/maskable-512.png" -Rounded $false -GlyphScale 0.52
"icons generated"
