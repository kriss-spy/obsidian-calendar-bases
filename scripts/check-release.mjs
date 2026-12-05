import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const [pkg, manifest, versions] = await Promise.all([
  readJson("package.json"),
  readJson("manifest.json"),
  readJson("versions.json"),
]);
assert.equal(manifest.id, "calendar-bases");
assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
assert.equal(
  pkg.version,
  manifest.version,
  "Package and manifest versions differ",
);
assert.equal(
  versions[manifest.version],
  manifest.minAppVersion,
  "Missing release compatibility entry",
);
if (process.env.GITHUB_REF_TYPE === "tag") {
  assert.equal(
    process.env.GITHUB_REF_NAME,
    manifest.version,
    "Tag must match the manifest version without a v prefix",
  );
}
for (const path of ["main.js", "manifest.json", "styles.css"]) {
  assert.ok((await stat(path)).size > 0, `Missing release artifact: ${path}`);
}
console.log(`Release ${manifest.version} artifacts and metadata are valid`);
