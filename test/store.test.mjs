import test from 'node:test'
import assert from 'node:assert/strict'
import { access, mkdtemp, readFile, rm, utimes, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'
import os from 'node:os'
import path from 'node:path'
import { FileContractStore, REGISTRY_FILENAME, ingestContract } from '../lib/core/store.js'

const contract = {
  contract_no: 'DEMO-STORE-001',
  counterparty: 'Acme, Inc.',
  start_date: '2026-01-01',
  end_date: '2026-12-01',
  renewal_window_days: 30,
  owner: '王敏',
  amount: 1000,
}

async function tempDir(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-contract-store-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('ingestContract appends one JSONL record and returns the running total', async (t) => {
  const dir = await tempDir(t)
  const store = new FileContractStore(dir)
  assert.deepEqual(await store.load(), [])
  const first = await ingestContract(store, contract, new Date('2026-11-02T12:00:00Z'))
  assert.equal(first.total, 1)
  const second = await ingestContract(store, { ...contract, contract_no: 'DEMO-STORE-002' })
  assert.equal(second.total, 2)
  const lines = (await readFile(path.join(dir, REGISTRY_FILENAME), 'utf8')).trim().split('\n')
  assert.equal(lines.length, 2)
  const reloaded = await new FileContractStore(dir).load()
  assert.equal(reloaded.length, 2)
  assert.equal(reloaded[0].created_at, '2026-11-02T12:00:00.000Z')
})

test('ingestContract creates the registry directory when it does not exist yet', async (t) => {
  const dir = await tempDir(t)
  const nested = path.join(dir, 'nested', 'store')
  const store = new FileContractStore(nested)
  const result = await ingestContract(store, contract)
  assert.equal(result.total, 1)
  assert.equal((await new FileContractStore(nested).load()).length, 1)
})

test('duplicate contract numbers are rejected case-insensitively', async (t) => {
  const dir = await tempDir(t)
  const store = new FileContractStore(dir)
  await ingestContract(store, contract)
  await assert.rejects(() => ingestContract(store, contract), (error) => error.code === 'E_CONTRACT_DUPLICATE')
  await assert.rejects(
    () => ingestContract(store, { ...contract, contract_no: contract.contract_no.toLowerCase() }),
    (error) => error.code === 'E_CONTRACT_DUPLICATE',
  )
  assert.equal((await store.load()).length, 1)
})

test('an empty or missing registry loads as an empty list', async (t) => {
  const dir = await tempDir(t)
  assert.deepEqual(await new FileContractStore(dir).load(), [])
  await writeFile(path.join(dir, REGISTRY_FILENAME), '\n\n', 'utf8')
  assert.deepEqual(await new FileContractStore(dir).load(), [])
})

test('a damaged registry line fails closed with E_CONTRACT_STORE_FAILED', async (t) => {
  const dir = await tempDir(t)
  await writeFile(path.join(dir, REGISTRY_FILENAME), `${JSON.stringify({ ...contract, created_at: 'x' })}\n{not json}\n`, 'utf8')
  await assert.rejects(() => new FileContractStore(dir).load(), (error) => error.code === 'E_CONTRACT_STORE_FAILED')
})

test('concurrent ingests serialize so duplicate checks and totals stay consistent', async (t) => {
  const dir = await tempDir(t)
  const store = new FileContractStore(dir)
  const results = await Promise.allSettled([
    ingestContract(store, contract),
    ingestContract(store, { ...contract }),
  ])
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal(results.filter((r) => r.status === 'rejected' && r.reason?.code === 'E_CONTRACT_DUPLICATE').length, 1)
  assert.equal((await store.load()).length, 1)

  const dir2 = await tempDir(t)
  const store2 = new FileContractStore(dir2)
  const totals = await Promise.all([
    ingestContract(store2, contract),
    ingestContract(store2, { ...contract, contract_no: 'DEMO-STORE-002' }),
  ])
  assert.deepEqual(totals.map((r) => r.total).sort(), [1, 2])
  assert.equal((await store2.load()).length, 2)
})

test('registry file lock is removed and stale locks are recovered', async (t) => {
  const dir = await tempDir(t)
  const store = new FileContractStore(dir)
  const lockPath = path.join(dir, `${REGISTRY_FILENAME}.lock`)
  await writeFile(lockPath, 'stale lock', 'utf8')
  const old = new Date(Date.now() - 120_000)
  await utimes(lockPath, old, old)
  await ingestContract(store, contract)
  assert.equal((await store.load()).length, 1)
  await assert.rejects(() => access(lockPath))
})

const execFileAsync = promisify(execFile)

test('two processes racing to register the same contract yield exactly one row', async (t) => {
  const dir = await tempDir(t)
  const storeModule = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../lib/core/store.js')
  const worker = `import { FileContractStore, ingestContract } from ${JSON.stringify(pathToFileURL(storeModule).href)}; const store = new FileContractStore(${JSON.stringify(dir)}); try { await ingestContract(store, ${JSON.stringify(contract)}); process.stdout.write('OK') } catch (error) { process.stderr.write(String(error?.code ?? error)); process.exit(1) }`
  const results = await Promise.allSettled([
    execFileAsync(process.execPath, ['--input-type=module', '-e', worker]),
    execFileAsync(process.execPath, ['--input-type=module', '-e', worker]),
  ])
  const fulfilled = results.filter((result) => result.status === 'fulfilled')
  const rejected = results.filter((result) => result.status === 'rejected')
  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 1)
  assert.equal(rejected[0].reason.stderr.includes('E_CONTRACT_DUPLICATE'), true)
  assert.equal((await new FileContractStore(dir).load()).length, 1)
})
