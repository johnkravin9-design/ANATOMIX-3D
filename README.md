ANATOMIX 3D
React + Vite + React Three Fiber anatomy viewer.
Requirements
Node.js 22+
npm
Local development
npm install
npm run dev
Production build
npm run build
npm run preview
The prebuild script downloads the required Écorché GLB model to public/models/ecorche.meshopt.glb, validates the GLB v2 header and file size, and fails the build if the asset cannot be retrieved. Vite then copies it to dist/models/ so the deployed URL is /models/ecorche.meshopt.glb.
The viewer configures MeshoptDecoder explicitly in GLTFLoader. The model must still be tested in the target browser/device after deployment; a successful download and build do not prove every mesh or anatomical label is correct.
Netlify
Connect the Git repository and use:
Base directory: repository root (blank)
Build command: npm run build
Publish directory: dist
Node version: 22
netlify.toml already declares these settings.
Important limitations
This repair establishes a functioning model-loading foundation. It does not claim that the upstream Écorché model is a complete medically validated skeleton, nor that its mesh names are a verified anatomy database. Expert anatomical review, licensing review, device testing, and structured learning content are still required before clinical/educational claims are made.
