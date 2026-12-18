import { build, context } from 'esbuild'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const isWatch = process.argv.includes('--watch')
const outDir = resolve('dist-electron')
mkdirSync(outDir, { recursive: true })

const commonOptions = {
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  sourcemap: true,
  logLevel: 'info',
  external: ['electron', 'better-sqlite3'],
}

const mainConfig = {
  ...commonOptions,
  entryPoints: [resolve('electron/main.ts')],
  outfile: resolve(outDir, 'main.cjs'),
}

const preloadConfig = {
  ...commonOptions,
  entryPoints: [resolve('electron/preload.ts')],
  outfile: resolve(outDir, 'preload.cjs'),
}

async function run() {
  if (isWatch) {
    const mainCtx = await context(mainConfig)
    const preloadCtx = await context(preloadConfig)
    await Promise.all([mainCtx.watch(), preloadCtx.watch()])
    console.log('[electron] watching for changes...')
  } else {
    await Promise.all([build(mainConfig), build(preloadConfig)])
    console.log('[electron] build complete')
  }
}

run().catch((err) => {
  console.error('[electron] build failed:', err)
  process.exit(1)
})
