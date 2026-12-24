// 見回りの土台：置き場・データ・ブラウザ・隠れたエラーの記録（設計 §6 網1・§11）
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const TEST = path.join(ROOT, "test");
export const OUT = path.join(TEST, "out");
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return d; } };
export const readT = (f, d = "") => { try { return fs.readFileSync(f, "utf8"); } catch (e) { return d; } };
export const git = (...a) => { try { return execFileSync("git", a, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 28 }).trim(); } catch (e) { return ""; } };

/* playwright：置き場の node_modules → 作業場の /opt/npm-tools の順に探す（版は 1.63.0 にそろえる） */
export function loadPlaywright() {
  for (const base of [ROOT + "/", "/opt/npm-tools/node_modules/"]) {
    try { return createRequire(base)("playwright"); } catch (e) {}
  }
  throw new Error("playwright が見つかりません（npm i --no-save playwright@1.63.0）");
}
/* 手元と GitHub で字をそろえる（test/fonts.conf） */
export const FONT_ENV = Object.assign({}, process.env, { FONTCONFIG_FILE: path.join(TEST, "fonts.conf") });
export function chromePath() {
  for (const p of [process.env.MIMAWARI_CHROME, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"]) if (p && fs.existsSync(p)) return p;
  return undefined;   // playwright の chromium
}

/* data 枝のカタログ・絵。GitHub では _data/data、手元では origin/data から test/out/_data に取り出して使い回す */
export function dataDir() {
  if (process.env.MIMAWARI_DATA && fs.existsSync(process.env.MIMAWARI_DATA)) return process.env.MIMAWARI_DATA;
  const ci = path.join(ROOT, "_data", "data");
  if (fs.existsSync(ci)) return ci;
  const dst = path.join(OUT, "_data"), shaF = path.join(dst, "sha.txt");
  git("fetch", "-q", "--depth=1", "origin", "+data:refs/remotes/origin/data");   /* 頭の + が要る（浅い取り方では早送りにならず、+ が無いと黙って断られて、古いカタログのまま見回っていた。CAD-1214） */
  const sha = git("rev-parse", "origin/data");
  if (sha && readT(shaF).trim() !== sha) {
    fs.rmSync(dst, { recursive: true, force: true }); fs.mkdirSync(dst, { recursive: true });
    const tar = execFileSync("git", ["archive", sha, "data"], { cwd: ROOT, maxBuffer: 1 << 30 });
    execFileSync("tar", ["-x", "-C", dst], { input: tar, maxBuffer: 1 << 30 });
    fs.writeFileSync(shaF, sha);
  }
  return path.join(dst, "data");
}
export function dataSha() {
  const d = dataDir(), f = path.join(path.dirname(d), "sha.txt");
  return (readT(f).trim() || process.env.MIMAWARI_DATA_SHA || git("rev-parse", "origin/data") || "").slice(0, 7);
}

/* 置き場をそのまま配る小さいサーバー。/data/… は data 枝の中身 */
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript", ".json": "application/json; charset=utf-8", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };
export function startServer(siteDir = ROOT) {
  const dd = dataDir();
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = p.startsWith("/data/") ? path.join(dd, p.slice(6)) : path.join(siteDir, p === "/" ? "index.html" : p);
    if (!f.startsWith(siteDir) && !f.startsWith(dd)) { res.writeHead(403); return res.end(); }
    fs.readFile(f, (e, b) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": MIME[path.extname(f).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" }); res.end(b);
    });
  });
  return new Promise(r => srv.listen(0, "127.0.0.1", () => r({ srv, base: `http://127.0.0.1:${srv.address().port}/`, close: () => new Promise(z => srv.close(z)) })));
}

/* index.html の何行目がどの部材か（隠れたエラーの場所を部材の名前で言う） */
export function scriptMap(html) {
  const L = [], re = /<script\b[^>]*\bid="([^"]+)"[^>]*>/g; let m;
  const lineAt = (() => { const nl = []; for (let i = 0; i < html.length; i++) if (html.charCodeAt(i) === 10) nl.push(i); return pos => { let lo = 0, hi = nl.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (nl[mid] < pos) lo = mid + 1; else hi = mid; } return lo; }; })();
  while ((m = re.exec(html))) L.push([lineAt(m.index), m[1]]);
  return line => { let id = "(頭)"; for (const [l, n] of L) { if (l <= line) id = n; else break; } return id; };
}

/* 1軒を開く。kiroku＝現場1つ分の記録（null なら記録なしで開く＝初めての人） */
export async function openIe(browser, base, kiroku, opt = {}) {
  const vp = opt.vp || { width: 430, height: 932 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: opt.dpr || 1, hasTouch: true, isMobile: true, serviceWorkers: "block", locale: "ja-JP", timezoneId: "Asia/Tokyo" });
  await ctx.addInitScript(([k, seed]) => {
    /* 乱数に種（同じ結果が出るように） */
    let s = seed >>> 0 || 1; Math.random = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    window.print = () => {}; try { navigator.share = undefined; } catch (e) {} window.open = () => null;
    if (sessionStorage.getItem("mimawari-seed")) return;
    sessionStorage.setItem("mimawari-seed", "1"); localStorage.clear();
    if (k) {
      localStorage.setItem("zochiku-p-mimawari", JSON.stringify(k));
      localStorage.setItem("zochiku-projects-v1", JSON.stringify({ cur: "mimawari", list: [{ id: "mimawari", name: "見回り", mode: k.mode || "zo", upd: 1 }] }));
    }
  }, [kiroku, opt.seed || 12345]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const h = { ctx, page, perr: [], cerr: [], soto: new Set(), kakureta: new Map(), phase: "hiraku", nKakureta: 0, dlg: [] };
  h.inflight = 0; h.lastNet = Date.now();
  page.on("request", () => { h.inflight++; h.lastNet = Date.now(); });
  const done = () => { h.inflight = Math.max(0, h.inflight - 1); h.lastNet = Date.now(); };
  page.on("requestfinished", done); page.on("requestfailed", done);
  page.on("dialog", d => { h.dlg.push(d.message().slice(0, 80)); d.dismiss().catch(() => {}); });
  page.on("pageerror", e => h.perr.push({ phase: h.phase, m: String(e.message || e).split("\n")[0].slice(0, 200) }));
  page.on("console", m => { if (m.type() === "error") { const t = m.text(); if (!/Failed to load resource|net::ERR_/.test(t)) h.cerr.push({ phase: h.phase, m: t.slice(0, 200) }); } });
  const dd = dataDir();
  await page.route("**/*", async r => {
    const u = r.request().url();
    if (u.startsWith(base)) return r.continue();
    const m = u.match(/^https:\/\/raw\.githubusercontent\.com\/itutuboshijuuken-lgtm\/mitsumori-cad\/data\/data\/([^?#]+)/);
    if (m) { h.soto.add("raw.githubusercontent.com"); /* CAD-1212：置き場から直に読んでいる印（置き場を非公開にすると読めなくなる）。中身は手元から返す */ const f = path.join(dd, decodeURIComponent(m[1])); if (fs.existsSync(f)) return r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MIME[path.extname(f).toLowerCase()] || "application/octet-stream" }); return r.fulfill({ status: 404, body: "" }); }
    let host = ""; try { host = new URL(u).host; } catch (e) {}
    if (!u.startsWith("data:") && !u.startsWith("blob:")) h.soto.add(host);
    return r.abort();
  });
  if (opt.kakureta !== false) {
    const map = opt.map, cdp = await ctx.newCDPSession(page), SC = new Map();
    cdp.on("Debugger.scriptParsed", ev => SC.set(ev.scriptId, ev.url || ""));
    cdp.on("Debugger.paused", async ev => {
      try {
        if (ev.reason === "exception" || ev.reason === "promiseRejection") {
          const f = ev.callFrames[0] || {}, url = f.url || (f.location ? SC.get(f.location.scriptId) || "" : "");
          const d = String((ev.data && (ev.data.description || ev.data.value || ev.data.className)) || "").split("\n")[0];
          let where;
          if (!url) where = "(見回り)";
          else if (url.startsWith(base) && /index\.html$|\/$/.test(url.split("?")[0])) where = map ? map((f.location ? f.location.lineNumber : 0) + 1) : "index";
          else where = url.split("?")[0].split("/").pop() || url.slice(0, 40);
          if (where !== "(見回り)" && where !== "mimawari") {
            /* 保存がいっぱい（QuotaExceededError）は、どの部材が先に当たるかが毎回変わるので1つの鍵にまとめる */
            const key = /QuotaExceeded/.test(d) ? "（保存の入れ物）｜（どこか）｜QuotaExceededError：端末の保存がいっぱいで書けない" : where + "｜" + (f.functionName || "(名無し)") + "｜" + d.replace(/\d+(\.\d+)?/g, "#").replace(/\s+/g, " ").slice(0, 110);
            const o = h.kakureta.get(key) || { n: 0, phases: new Set() }; o.n++; o.phases.add(h.phase); h.kakureta.set(key, o); h.nKakureta++;
          }
        }
      } catch (e) {}
      try { await cdp.send("Debugger.resume"); } catch (e) {}
    });
    await cdp.send("Debugger.enable");
    await cdp.send("Debugger.setPauseOnExceptions", { state: "all" });
    h.cdp = cdp;
  }
  h.close = () => ctx.close().catch(() => {});
  return h;
}

/* 通信が quiet ミリ秒止まるまで待つ（カタログ・絵が届くまで） */
export async function waitIdle(h, quiet = 1500, max = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) { if (h.inflight === 0 && Date.now() - h.lastNet >= quiet) return true; await sleep(150); }
  return false;
}
/* アプリが開いて落ち着くまで */
export async function boot(h, base, file = "index.html") {
  const t0 = Date.now();
  await h.page.goto(base + file, { waitUntil: "load", timeout: 120000 });
  await h.page.waitForFunction(() => window.MIMAWARI && typeof calc === "function" && typeof S === "object", null, { timeout: 60000 });
  await jumbi(h);
  return Date.now() - t0;
}
/* 後から読む物（造作材 1.5秒・床 1.5秒・置き床 4秒…の時計）が全部動いて、通信が止まるまで */
export async function jumbi(h) {
  await h.page.waitForFunction(() => performance.now() > 5500, null, { timeout: 60000, polling: 250 }).catch(() => {});
  await waitIdle(h, 1500, 30000);
  await h.page.waitForFunction(() => MIMAWARI.ready0 ? MIMAWARI.ready0() : true, null, { timeout: 15000, polling: 250 }).catch(() => {});
  await waitIdle(h, 800, 15000);
}
