import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import { createTools } from './tools.js'

export const name = 'dsh-contract-renewal'
export const inject = ['tools']

/** Local write root: `$DSH_CONTRACT_HOME`, else `$DSH_HOME/storages/dsh-contract-renewal`. */
export function resolveBaseDir(env: NodeJS.ProcessEnv = process.env): string {
  const override = env.DSH_CONTRACT_HOME?.trim()
  if (override) return override
  const dshHome = env.DSH_HOME?.trim()
  return path.join(dshHome || process.cwd(), 'storages', 'dsh-contract-renewal')
}

export async function apply(ctx: Context): Promise<void> {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted) return
  const registerTools = () => {
    const disposers = createTools({ baseDir: resolveBaseDir() }).map((tool) => ctx.tools.register(tool))
    return () => {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        if (typeof disposers[i] === 'function') disposers[i]()
      }
    }
  }
  if (typeof ctx.effect === 'function') ctx.effect(registerTools, 'dsh-contract-renewal: tools')
  else registerTools()
}
