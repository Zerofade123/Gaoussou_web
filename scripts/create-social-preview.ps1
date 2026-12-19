# Run once on Windows when the social-card artwork needs updating.
Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 1200,630
$canvas = [System.Drawing.Graphics]::FromImage($bitmap)
$canvas.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$canvas.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$background = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#07111f'))
$text = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#e9f0f7'))
$accent = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#49e6c7'))
$muted = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#aebed0'))
$labelFont = New-Object System.Drawing.Font 'Arial',19
$nameFont = New-Object System.Drawing.Font 'Arial',51,([System.Drawing.FontStyle]::Bold)
$subFont = New-Object System.Drawing.Font 'Arial',27
$canvas.FillRectangle($background,0,0,1200,630)
$canvas.FillRectangle($accent,72,90,90,7)
$canvas.DrawString('SOFTWARE ENGINEERING PORTFOLIO',$labelFont,$accent,72,126)
$canvas.DrawString('Gaoussou Douga',$nameFont,$text,68,202)
$canvas.DrawString('Keita',$nameFont,$text,68,286)
$canvas.DrawString('Useful software. A security mindset.',$subFont,$muted,72,410)
$canvas.DrawString('zerofadecloud.com',$labelFont,$accent,72,525)
$target = Join-Path $PSScriptRoot '..\assets\social-preview.png'
$bitmap.Save([IO.Path]::GetFullPath($target),[System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Dispose()
$bitmap.Dispose()
$background.Dispose(); $text.Dispose(); $accent.Dispose(); $muted.Dispose()
$labelFont.Dispose(); $nameFont.Dispose(); $subFont.Dispose()
