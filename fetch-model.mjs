// Ensure the licensed GLB is present before Vite builds the site.
// Netlify builds must not silently publish an app without its 3D asset.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const file = 'public/models/ecorche.meshopt.glb'
const urls = [
  'https://raw.githubusercontent.com/Charleeh/ecorche/main/model/ecorche.meshopt.glb',
  'https://github.com/Charleeh/ecorche/raw/refs/heads/main/model/ecorche.meshopt.glb',
]
const valid = (b) => b.length > 1_000_000 && b.toString('ascii', 0, 4) === 'glTF'

if (existsSync(file) && valid(readFileSync(file))) {
  console.log(`3D model already present (${readFileSync(file).length} bytes).`)
} else {
  let lastError
  for (const url of urls) {
    try {
      console.log(`Downloading 3D model from ${url}`)
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000), redirect: 'follow' })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = Buffer.from(await response.arrayBuffer())
      if (!valid(data)) throw new Error(`Invalid GLB file (${data.length} bytes)`)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, data)
      console.log(`3D model ready (${data.length} bytes).`)
      lastError = null
      break
    } catch (error) {
      lastError = error
      console.warn(`Model source failed: ${error.message}`)
    }
  }
  if (lastError) {
    console.error('\nANATOMIX 3D build stopped because the required model could not be downloaded.')
    console.error('Check that the model repository is public and that Netlify can reach GitHub.')
    console.error(lastError)
    process.exit(1)
  }
}
