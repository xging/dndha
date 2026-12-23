import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const requestedArguments = process.argv.slice(2)
const tasks = requestedArguments.length > 0 ? requestedArguments : ['assembleDebug']

const isWindows = process.platform === 'win32'
const gradleCommand = isWindows ? process.env.ComSpec ?? 'cmd.exe' : './gradlew'
const gradleArguments = isWindows ? ['/d', '/c', 'gradlew.bat', ...tasks] : tasks
const androidDirectory = fileURLToPath(new URL('../android/', import.meta.url))
const result = spawnSync(gradleCommand, gradleArguments, {
  cwd: androidDirectory,
  stdio: 'inherit',
})

if (result.error) {
  throw result.error
}

process.exitCode = result.status ?? 1
