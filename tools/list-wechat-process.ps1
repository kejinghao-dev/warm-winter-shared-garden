Get-Process | Where-Object {
  $_.ProcessName -like '*微信*' -or
  $_.ProcessName -like '*wechat*' -or
  $_.MainWindowTitle -like '*微信开发者工具*' -or
  $_.Path -like '*微信web开发者工具*'
} | Select-Object Id, ProcessName, MainWindowTitle, Path | Format-List
