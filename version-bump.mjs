import { readFileSync, writeFileSync, existsSync } from "fs";

const targetVersion = process.env.npm_package_version;

// manifest.json - bump to target version
let manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const { minAppVersion } = manifest;
manifest.version = targetVersion;
writeFileSync("manifest.json", JSON.stringify(manifest, null, "\t"));

// versions.json - record the minimum app version for this release.
// Obsidian reads it to pick an older release for users on an older app version.
// See https://docs.obsidian.md/Reference/Versions
let versions = {};
if (existsSync("versions.json")) {
	versions = JSON.parse(readFileSync("versions.json", "utf8"));
}
if (!(targetVersion in versions)) {
	versions[targetVersion] = minAppVersion;
}
writeFileSync("versions.json", JSON.stringify(versions, null, "\t"));

