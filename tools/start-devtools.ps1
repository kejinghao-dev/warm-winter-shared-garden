$exe = 'C:\Program Files (x86)\Tencent\微信web开发者工具\微信开发者工具.exe'
$process = Start-Process -FilePath $exe -PassThru
Start-Sleep -Seconds 6
$process.Refresh()
$process | Select-Object Id, HasExited, MainWindowTitle | Format-List
