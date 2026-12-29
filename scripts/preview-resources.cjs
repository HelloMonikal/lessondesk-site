// Build an offline preview outside the public site. Do not include paid packages.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const dest = path.join(root, "test-results/public-preview");
fs.mkdirSync(path.join(dest, "samples"), { recursive: true });
fs.cpSync(path.join(root, "docs"), dest, { recursive: true });
for (const file of ["index.html", "resources.html"]) {
  const name = path.join(dest, file);
  const html = fs
    .readFileSync(name, "utf8")
    .replace(
      /<!-- Cloudflare Web Analytics -->.*<!-- End Cloudflare Web Analytics -->/g,
      "",
    );
  fs.writeFileSync(name, html);
}
const samples = ["words.bin", "pairs.pdf", "milk-tea.pptx"];
console.log(path.join(dest, "resources.html"));
// file: pages cannot reliably force downloads of other file: URLs in Chrome.
// Supply blob links for this standalone local copy only.
const urls = {};
for (const filename of samples) {
  const type = {
    ".bin": "text/html;charset=utf-8",
    ".pdf": "application/pdf",
    ".pptx":
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  }[path.extname(filename)];
  const b64 = fs.readFileSync(path.join(dest, "samples", filename), "base64");
  urls[filename] = [type, b64];
}
fs.writeFileSync(
  path.join(dest, "offline.js"),
  "const localPreview = new Map();\nconst files=" +
    JSON.stringify(urls) +
    ";\n" +
    `function localUrl(name){
    if(!localPreview.has(name)){
      const [type,bytes]=files[name];
      const blob = new Blob([Uint8Array.from(atob(bytes), c=>c.charCodeAt(0))],{type});
      localPreview.set(name,URL.createObjectURL(blob));
    }
    return localPreview.get(name);
  }`,
);
const sprites = fs
  .readFileSync(path.join(dest, "assets/symbols.svg"), "utf8")
  .replace("<svg ", '<svg style="display:none" ');
for (const file of ["index.html", "resources.html"]) {
  const name = path.join(dest, file);
  const html = fs
    .readFileSync(name, "utf8")
    .replace(
      '<script defer src="./catalog.js?v=2">',
      '<script defer src="./offline.js"></script><script defer src="./catalog.js?v=2">',
    )
    .replace("</body>", sprites + "</body>")
    .replaceAll("./assets/symbols.svg#", "#");
  fs.writeFileSync(name, html);
}
const nav = path.join(dest, "site.js");
fs.writeFileSync(
  nav,
  fs.readFileSync(nav, "utf8").replaceAll("./assets/symbols.svg#", "#"),
);
