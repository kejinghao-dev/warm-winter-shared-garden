const { spawnSync } = require('child_process')

const CLI = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\cli.bat'
const args = process.argv.slice(2)

const quotedArgs = args.map((arg) => {
  const value = String(arg)
  return /[\s"]/g.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value
})
const command = `"${CLI}" ${quotedArgs.join(' ')}`

const result = spawnSync(command, {
  cwd: process.cwd(),
  encoding: 'utf8',
  shell: true,
  maxBuffer: 20 * 1024 * 1024
})

if (result.stdout) process.stdout.write(result.stdout)
if (result.stderr) process.stderr.write(result.stderr)
if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}
process.exit(result.status == null ? 1 : result.status)
