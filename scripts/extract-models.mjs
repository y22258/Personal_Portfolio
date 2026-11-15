// Pulls the four skin-patched character GLBs out of the prototype's character.js
// (where they are base64-inlined) and writes them as plain .glb files.
// The skin-colour UV fix (DESIGN.md 5.1) is already baked into these copies,
// so the site loads them as-is — no runtime patching.
//
//   node scripts/extract-models.mjs
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const src = path.join(root, 'reference/bookstreet-handoff/prototype/character.js')
const outDir = path.join(root, 'public/models')

const text = fs.readFileSync(src, 'utf8')
const start = text.indexOf('{', text.indexOf('KENNEY_GLB'))
const end = text.lastIndexOf('}')
const models = JSON.parse(text.slice(start, end + 1))

fs.mkdirSync(path.join(outDir, 'Textures'), { recursive: true })
for (const [key, b64] of Object.entries(models)) {
  const file = path.join(outDir, `${key}.glb`)
  fs.writeFileSync(file, Buffer.from(b64, 'base64'))
  console.log(`${key}.glb  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`)
}
fs.copyFileSync(
  path.join(root, 'reference/bookstreet-handoff/prototype/Textures/colormap.png'),
  path.join(outDir, 'Textures/colormap.png'),
)
fs.copyFileSync(
  path.join(root, 'reference/bookstreet-handoff/assets/kenney-mini-characters/License.txt'),
  path.join(outDir, 'LICENSE-kenney.txt'),
)
