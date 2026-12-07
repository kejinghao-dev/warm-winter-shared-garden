Get-CimInstance Win32_Process -Filter "ProcessId=18268 or ProcessId=18448" |
  Select-Object ProcessId, Name, ExecutablePath, CommandLine |
  Format-List
