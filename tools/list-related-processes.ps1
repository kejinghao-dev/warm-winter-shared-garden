Get-Process | Where-Object {
  $_.Path -and ($_.Path -match 'Tencent|微信|wechat|devtools|electron|nwjs')
} | Select-Object Id, ProcessName, MainWindowTitle, Path | Format-Table -AutoSize
