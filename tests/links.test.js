// Checks every relative link in the Markdown docs points at a file that exists,
// so the case study never ships with broken links. Run with:  node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const files = ["README.md", ...fs.readdirSync(path.join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => "docs/" + f)];

for (const file of files) {
  test(`relative links resolve in ${file}`, () => {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    const links = [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1])
      .filter((l) => !/^(https?:|mailto:|#)/.test(l));
    for (const link of links) {
      const target = path.join(root, path.dirname(file), link.split("#")[0]);
      assert.ok(fs.existsSync(target), `${file} links to missing ${link}`);
    }
  });
}
