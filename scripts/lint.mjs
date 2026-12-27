#!/usr/bin/env node
/** Metadata and package-surface lint. No network, no install. */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const read = (file) => readFileSync(file, 'utf8')
const pkg = JSON.parse(read('package.json'))
const problems = []
const check = (ok, message) => {
  if (!ok) problems.push(message)
}

check(pkg.name === 'dsh-contract-renewal', `package name must be dsh-contract-renewal, got ${pkg.name}`)
check(/^\d+\.\d+\.\d+(?:-alpha\.\d+)?$/.test(pkg.version), `unexpected version ${pkg.version}`)
check(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'dsh.bundle.patch missing')
check(!pkg.dsh?.client, 'this package must not declare a client bundle')
check(existsSync('cordis.patch.yml'), 'cordis.patch.yml is missing')
check(pkg.engines?.node === '>=24.9.0 <25 || >=26.13.1', 'engines.node must be >=24.9.0 <25 || >=26.13.1')
check(pkg.engines?.dsh === '>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0', 'engines.dsh must be >=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0')
check(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, 'this package must have no runtime dependencies')

const demo = pkg.dsh?.demo
check(Boolean(demo), 'dsh.demo is missing')
if (demo) {
  for (const key of ['sample', 'expect', 'screenshot']) check(existsSync(demo[key]), `dsh.demo.${key} does not exist: ${demo[key]}`)
  check(typeof demo.prompt === 'string' && demo.prompt.length > 0, 'dsh.demo.prompt is missing')
  check(demo.network === false, 'dsh.demo.network must be false')
  check(Array.isArray(demo.external) && demo.external.length === 0, 'dsh.demo.external must be empty')
  check(Array.isArray(demo.reads) && demo.reads.length > 0, 'dsh.demo.reads is missing')
  check(Array.isArray(demo.writes) && demo.writes.length > 0, 'dsh.demo.writes is missing')
}

const files = pkg.files ?? []
for (const entry of ['samples', 'docs/assets', 'TROUBLESHOOTING.md', 'README.md', 'screenshots.json', 'LICENSE', 'NOTICE']) {
  check(files.includes(entry), `files[] must include ${entry}`)
}

const readmeZh = read('README.md')
const readme = read('README-en.md')
const troubleshooting = read('TROUBLESHOOTING.md')
const docsText = [readmeZh, readme, troubleshooting, ...(existsSync('docs') ? readdirSync('docs').filter((f) => f.endsWith('.md')).map((f) => read('docs/' + f)) : [])].join('\n')
for (const [label, text, patterns] of [
  ['README', readmeZh, [/## 简介/, /## 快速上手/, /## 核心能力/, /## 配置/, /## 安全边界/, /^#{2,3}\s*FAQ/m, /## 兼容性/]],
  ['README.en', readme, [/## Overview/i, /## Quick Start/i, /## Core Capabilities/i, /## Configuration/i, /## Security Boundaries/i, /FAQ/i, /## Compatibility/i]],
]) {
  for (const pattern of patterns) check(pattern.test(text), `${label} is missing section matching ${pattern}`)
}
for (const [label, pattern] of [['读', /读/], ['写', /写/], ['联网', /联网|网络|外联|离线/], ['外部系统', /外部|模型|离线/]]) {
  check(pattern.test(readmeZh), `README must document ${label}`)
}

const codeMatches = [...troubleshooting.matchAll(/\bE_CONTRACT_[A-Z0-9_]+\b/g)].map((match) => match[0])
check(new Set(codeMatches).size >= 3, `TROUBLESHOOTING must list at least 3 E_CONTRACT_* codes, got ${new Set(codeMatches).size}`)

const srcFiles = []
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (entry.name.endsWith('.ts')) srcFiles.push(full)
  }
}
walk('src')
const source = srcFiles.map(read).join('\n')
check(/\bE_CONTRACT_/.test(source), 'src must define stable E_CONTRACT_* error codes')
check(!/(^|[^\w.])(fetch\s*\(|axios|http\.request|https\.request|new WebSocket|undici)/.test(source), 'src must not contain network calls')
for (const name of ['contract_ingest', 'contract_upcoming', 'contract_report']) {
  check(source.includes(`'${name}'`), `src must define the ${name} tool`)
}

const screenshots = JSON.parse(read('screenshots.json'))
check(Array.isArray(screenshots) && screenshots.length > 0, 'screenshots.json must contain at least one entry')
check(screenshots.some((entry) => entry.command && entry.run_at && entry.output_sha256), 'screenshots.json needs command + run_at + output_sha256')

if (problems.length > 0) {
  for (const problem of problems) console.error(`lint: ${problem}`)
  process.exit(1)
}
console.log(`lint ok: ${srcFiles.length} source files, ${files.length} published entries`)
