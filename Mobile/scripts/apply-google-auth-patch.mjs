import { copyFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'patches', 'GoogleAuth.java')
const dest = join(
  root,
  'node_modules',
  '@codetrix-studio',
  'capacitor-google-auth',
  'android',
  'src',
  'main',
  'java',
  'com',
  'codetrixstudio',
  'capacitor',
  'GoogleAuth',
  'GoogleAuth.java',
)

if (!existsSync(src)) {
  console.warn('patches/GoogleAuth.java missing; skip')
  process.exit(0)
}
if (!existsSync(dest)) {
  console.warn('Google Auth plugin not installed; skip patch')
  process.exit(0)
}

copyFileSync(src, dest)
console.log('Applied GoogleAuth.java patch')
