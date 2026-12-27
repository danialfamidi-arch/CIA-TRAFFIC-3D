import { readFile, writeFile } from "node:fs/promises";

const path = "android/app/src/main/AndroidManifest.xml";
let xml = await readFile(path, "utf8");
const activity = xml.match(/<activity\b[^>]*android:name="\.MainActivity"[^>]*>/s);
if (!activity) {
  throw new Error("Could not find Capacitor MainActivity in AndroidManifest.xml");
}
let tag = activity[0];
if (/android:screenOrientation=/.test(tag)) {
  tag = tag.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"');
} else {
  tag = tag.replace(/\s*>$/, ' android:screenOrientation="landscape">');
}
xml = xml.replace(activity[0], tag);
await writeFile(path, xml, "utf8");
console.log("MainActivity locked to landscape orientation.");
