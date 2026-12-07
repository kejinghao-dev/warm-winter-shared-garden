$ids = 18268,11400,6312,10812,6000,14200,6116,10060,9928,15572,18448,10492,12820,2004,4388,3808,908
Get-Process -Id $ids -ErrorAction SilentlyContinue |
  Select-Object Id, ProcessName, MainWindowTitle, Path |
  Format-Table -AutoSize
