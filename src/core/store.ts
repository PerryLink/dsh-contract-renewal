import { appendFile, mkdir, open, readFile, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { ContractError, validateContract, validateRecord, type ContractInput, type ContractRecord } from './contract.js'

/** One JSON object per line, under the local write root. */
export const REGISTRY_FILENAME = 'contracts.jsonl'

/** Minimal store contract; the plugin uses {@link FileContractStore}. */
export interface ContractStore {
  readonly file?: string
  load(): Promise<ContractRecord[]>
  append(records: readonly ContractRecord[]): Promise<void>
}

/**
 * Append-only JSONL registry at `<baseDir>/contracts.jsonl`.
 *
 * JSONL keeps every registration on its own line, so a later reader can skip a
 * damaged line without rewriting history. A damaged line is reported as
 * `E_CONTRACT_STORE_FAILED` instead of being silently dropped.
 */
export class FileContractStore implements ContractStore {
  readonly file: string
  readonly baseDir: string

  constructor(baseDir: string) {
    this.baseDir = baseDir
    this.file = path.join(baseDir, REGISTRY_FILENAME)
  }

  async load(): Promise<ContractRecord[]> {
    let raw: string
    try {
      raw = await readFile(this.file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw new ContractError('E_CONTRACT_STORE_FAILED', `${this.file}: ${String((error as Error).message)}`)
    }
    const records: ContractRecord[] = []
    for (const [index, line] of raw.split(/\r?\n/).entries()) {
      if (line.trim() === '') continue
      try {
        records.push(validateRecord(JSON.parse(line)))
      } catch (error) {
        throw new ContractError(
          'E_CONTRACT_STORE_FAILED',
          `${this.file}:${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
        )
      }
    }
    return records
  }

  async append(records: readonly ContractRecord[]): Promise<void> {
    if (records.length === 0) return
    const body = `${records.map((record) => JSON.stringify(record)).join('\n')}\n`
    try {
      await mkdir(this.baseDir, { recursive: true })
      await appendFile(this.file, body, 'utf8')
    } catch (error) {
      throw new ContractError('E_CONTRACT_STORE_FAILED', `${this.file}: ${String((error as Error).message)}`)
    }
  }
}

export interface IngestResult {
  record: ContractRecord
  total: number
}

// Serialise read-check-append inside this process. Node can interleave two
// ingestContract calls at the load() await; without this lock both would see
// the same pre-image and append duplicate contract numbers.
const fileLocks = new Map<string, Promise<void>>()
const objectLocks = new WeakMap<object, Promise<void>>()
const LOCK_TIMEOUT_MS = 5000
const LOCK_STALE_MS = 30_000
const LOCK_RETRY_MS = 25

/** Cross-process advisory lock: exclusive-create `<file>.lock`, wait, and clean stale locks. */
async function acquireFileLock(lockPath: string): Promise<() => Promise<void>> {
  try {
    await mkdir(path.dirname(lockPath), { recursive: true })
  } catch (error) {
    throw new ContractError('E_CONTRACT_STORE_FAILED', `${lockPath}: ${String((error as Error).message)}`)
  }
  const deadline = Date.now() + LOCK_TIMEOUT_MS
  for (;;) {
    try {
      const handle = await open(lockPath, 'wx')
      await handle.writeFile(JSON.stringify({ pid: process.pid, created_at: new Date().toISOString() }), 'utf8')
      await handle.close()
      let released = false
      return async () => {
        if (released) return
        released = true
        await unlink(lockPath).catch(() => undefined)
      }
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'EEXIST') throw new ContractError('E_CONTRACT_STORE_FAILED', `${lockPath}: ${String((error as Error).message)}`)
      try {
        const info = await stat(lockPath)
        if (Date.now() - info.mtimeMs > LOCK_STALE_MS) {
          await unlink(lockPath).catch(() => undefined)
          continue
        }
      } catch {
        continue
      }
      if (Date.now() >= deadline) throw new ContractError('E_CONTRACT_STORE_FAILED', `timed out waiting for registry lock: ${lockPath}`)
      await new Promise((resolve) => setTimeout(resolve, LOCK_RETRY_MS))
    }
  }
}

async function withStoreLock<T>(store: ContractStore, task: () => Promise<T>): Promise<T> {
  const key = store.file
  const previous = key !== undefined ? fileLocks.get(key) ?? Promise.resolve() : objectLocks.get(store) ?? Promise.resolve()
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  const current = previous.then(() => gate)
  if (key !== undefined) fileLocks.set(key, current)
  else objectLocks.set(store, current)
  await previous
  try {
    return await task()
  } finally {
    release()
    if (key !== undefined) {
      if (fileLocks.get(key) === current) fileLocks.delete(key)
    } else if (objectLocks.get(store) === current) {
      objectLocks.delete(store)
    }
  }
}

/**
 * Register one contract. Contract numbers are unique case-insensitively, so
 * `demo-001` and `DEMO-001` are the same contract and the second ingest fails
 * with `E_CONTRACT_DUPLICATE`.
 */
export async function ingestContract(
  store: ContractStore,
  input: ContractInput,
  now: Date = new Date(),
): Promise<IngestResult> {
  return withStoreLock(store, async () => {
    const release = store.file === undefined ? undefined : await acquireFileLock(`${store.file}.lock`)
    try {
      const contract = validateContract(input)
      const records = await store.load()
      const key = contract.contract_no.toUpperCase()
      if (records.some((record) => record.contract_no.toUpperCase() === key)) {
        throw new ContractError('E_CONTRACT_DUPLICATE', contract.contract_no)
      }
      const record: ContractRecord = { ...contract, created_at: now.toISOString() }
      await store.append([record])
      return { record, total: records.length + 1 }
    } finally {
      await release?.()
    }
  })
}
