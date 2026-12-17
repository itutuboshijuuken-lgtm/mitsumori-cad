// 配る前に、説明の書き込み（コメント）をはがして、読みにくくする（CAD-918 Opus 12/05）
// 使い方：node tools/protect.mjs <入れる場所> <出す場所>
// ・*.html：中の <script> と <style> を縮める。トップの名前（ほかの script から呼ぶ名前）は変えない＝壊さない
// ・sw.js：縮める
// ・それ以外（png・json・data/）はそのまま写す
// ・作る側の物（src/・tools/・test/・README.md・.github/）は配らない
import fs from "node:fs";
import path from "node:path";
import { minify as minHtml } from "html-minifier-terser";
import { minify as minJs } from "terser";

const [, , SRC, OUT] = process.argv;
const SKIP = new Set(["src", "tools", "test", ".github", ".git", "README.md", "CLAUDE.md", ".gitignore", "node_modules", "package.json", "package-lock.json", "_data", "_site"]);
const TERSER = { compress: { passes: 1 }, mangle: true, format: { comments: false } };

async function walk(rel) {
  const from = path.join(SRC, rel);
  for (const name of fs.readdirSync(from)) {
    if (!rel && SKIP.has(name)) continue;
    const r = path.join(rel, name), a = path.join(SRC, r), b = path.join(OUT, r);
    if (fs.statSync(a).isDirectory()) { fs.mkdirSync(b, { recursive: true }); await walk(r); continue; }
    if (!rel && name.endsWith(".html")) {
      const s = fs.readFileSync(a, "utf8");
      const m = await minHtml(s, { minifyJS: TERSER, minifyCSS: true, removeComments: true, collapseWhitespace: false, keepClosingSlash: true });
      fs.writeFileSync(b, m);
      console.log("html", name, s.length, "→", m.length);
    } else if (!rel && name === "sw.js") {
      const m = await minJs(fs.readFileSync(a, "utf8"), TERSER);
      fs.writeFileSync(b, m.code);
      console.log("js", name);
    } else fs.copyFileSync(a, b);
  }
}
fs.mkdirSync(OUT, { recursive: true });
await walk("");
