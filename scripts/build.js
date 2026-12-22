const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const packagePath = path.join(__dirname, '..', 'package.json')
const previousVersion = JSON.parse(fs.readFileSync(packagePath, 'utf8')).version
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const colorEnabled = process.stdout.isTTY && !process.env.NO_COLOR

function runNpm(args) {
    return spawnSync(npmCommand, args, {
        encoding: 'utf8',
        shell: process.platform === 'win32'
    })
}

function printLine(message, succeeded, result) {
    const color = succeeded ? '\u001b[32m' : '\u001b[31m'
    process.stdout.write(`${colorEnabled ? color : ''}${message}${colorEnabled ? '\u001b[0m' : ''}\n`)

    if (!succeeded && result) {
        if (result.stdout) process.stdout.write(result.stdout)
        if (result.stderr) process.stderr.write(result.stderr)
        if (result.error) process.stderr.write(`${result.error.message}\n`)
    }
}

const versionResult = runNpm(['version', 'patch', '--no-git-tag-version', '--silent'])
const versionSucceeded = versionResult.status === 0
const newVersion = versionSucceeded
    ? JSON.parse(fs.readFileSync(packagePath, 'utf8')).version
    : 'unchanged'

printLine(
    versionSucceeded ? `Version updated ${previousVersion} -> ${newVersion}` : `Version update failed (${previousVersion})`,
    versionSucceeded,
    versionSucceeded ? null : versionResult
)

const stages = [
    { label: 'Compile', script: 'build:compile', word: 'passed' },
    { label: 'Webpack', script: 'build:webpack', word: 'success' },
    { label: 'Sass', script: 'sass', word: 'success' },
    { label: 'Bundle generator', script: 'build:bundle', word: 'success' }
]

let buildSucceeded = versionSucceeded

for (const stage of stages) {
    const result = runNpm(['run', stage.script])
    const succeeded = result.status === 0
    printLine(`${stage.label} ${succeeded ? stage.word : 'failed'}`, succeeded, result)
    buildSucceeded = buildSucceeded && succeeded
}

process.exitCode = buildSucceeded ? 0 : 1