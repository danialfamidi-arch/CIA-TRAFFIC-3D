import { cp, copyFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "www");
const copyTargets = [
  "index.html",
  "src",
  "public",
  "manifest.webmanifest",
  "sw.js"
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const target of copyTargets) {
  await cp(path.join(root, target), path.join(out, target), { recursive: true });
}

const vendorDir = path.join(out, "vendor");
await mkdir(vendorDir, { recursive: true });
await copyFile(
  path.join(root, "node_modules/three/build/three.module.js"),
  path.join(vendorDir, "three.module.js")
);

console.log(JSON.stringify({
  status: "prepared",
  webDir: "www",
  assets: [...copyTargets, "vendor/three.module.js"]
}, null, 2));
