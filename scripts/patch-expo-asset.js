const fs = require("node:fs");
const path = require("node:path");

const target = path.join(
  __dirname,
  "..",
  "node_modules",
  "expo-asset",
  "build",
  "AssetUris.js",
);

const before = `export function getManifestBaseUrl(manifestUrl) {
    const urlObject = new URL(manifestUrl);
    // Change the scheme to http(s) if it is exp(s)
    if (urlObject.protocol === 'exp:') {
        urlObject.protocol = 'http:';
    }
    else if (urlObject.protocol === 'exps:') {
        urlObject.protocol = 'https:';
    }
    // Trim filename, query parameters, and fragment, if any
    const directory = urlObject.pathname.substring(0, urlObject.pathname.lastIndexOf('/') + 1);
    return \`\${urlObject.protocol}//\${urlObject.host}\${directory}\`;
}`;

const after = `export function getManifestBaseUrl(manifestUrl) {
    const urlObject = new URL(manifestUrl);
    let nextProtocol = urlObject.protocol;
    // Change the scheme to http(s) if it is exp(s)
    if (nextProtocol === 'exp:') {
        nextProtocol = 'http:';
    }
    else if (nextProtocol === 'exps:') {
        nextProtocol = 'https:';
    }
    // Trim filename, query parameters, and fragment, if any
    const directory = urlObject.pathname.substring(0, urlObject.pathname.lastIndexOf('/') + 1);
    return \`\${nextProtocol}//\${urlObject.host}\${directory}\`;
}`;

if (!fs.existsSync(target)) {
  throw new Error(`expo-asset patch target not found: ${target}`);
}

const source = fs.readFileSync(target, "utf8");

if (source.includes(after)) {
  process.exit(0);
}

if (!source.includes(before)) {
  throw new Error("expo-asset patch failed: expected source block not found");
}

fs.writeFileSync(target, source.replace(before, after));
