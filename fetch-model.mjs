import { createWriteStream } from "node:fs";
import { mkdir, stat, rename, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const target = resolve("public/models/ecorche.meshopt.glb");
const sources = [
  "https://raw.githubusercontent.com/Charleeh/ecorche/main/model/ecorche.meshopt.glb"
];

async function validGlb(path) {
  try {
    const s = await stat(path);
    if (s.size < 1_000_000) return false;
    const { open } = await import("node:fs/promises");
    const f = await open(path, "r");
    try {
      const header = Buffer.alloc(12);
      const { bytesRead } = await f.read(header, 0, 12, 0);
      return bytesRead === 12 &&
        header.toString("ascii", 0, 4) === "glTF" &&
        header.readUInt32LE(4) === 2 &&
        header.readUInt32LE(8) <= s.size;
    } finally { await f.close(); }
  } catch { return false; }
}

if (await validGlb(target)) {
  console.log(`Verified existing GLB: ${target}`);
  process.exit(0);
}

await mkdir(dirname(target), { recursive: true });
let lastError;
for (const [index, url] of sources.entries()) {
  const temp = `${target}.download`;
  try {
    console.log(`Downloading required anatomy model (source ${index + 1}/${sources.length})`);
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(180_000),
      headers: { "user-agent": "ANATOMIX-3D-build/1.0" }
    });
    if (!response.ok) throw new Error(`Model server returned HTTP ${response.status}`);
    const type = response.headers.get("content-type") || "";
    if (type.includes("text/html")) throw new Error("Model URL returned HTML instead of a GLB file");
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
    if (!(await validGlb(temp))) throw new Error("Downloaded file failed GLB v2 header/size validation");
    await rename(temp, target);
    const s = await stat(target);
    console.log(`3D model downloaded and validated (${s.size} bytes).`);
    process.exit(0);
  } catch (error) {
    lastError = error;
    await rm(temp, { force: true });
    console.error(`Model download attempt failed: ${error.message}`);
  }
}
console.error("BUILD BLOCKED: the required 3D model is unavailable or invalid.");
console.error("Do not publish a broken app. Verify the upstream model URL and license.");
console.error(lastError);
process.exit(1);
