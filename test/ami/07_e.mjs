// 目：前後の絵のアルバム（設計 §6 K7・R6）。毎晩、確認の家の図面集の全部の紙と立体を絵にして、前の晩と変わった絵だけ「前｜後」を並べる。合否にはしない
import fs from "node:fs";
import path from "node:path";
import { OUT, openIe, boot, sleep } from "../lib/kiso.mjs";

export const E = path.join(OUT, "e"), MAE = path.join(OUT, "e_mae"), KAWARI = path.join(OUT, "e", "kawari");
const safe = s => String(s).replace(/[^\w.-]+/g, "_").slice(0, 60);
export async function toru(browser, base, rec) {
  fs.mkdirSync(E, { recursive: true });
  const h = await openIe(browser, base, rec, { kakureta: false, vp: { width: 1200, height: 900 }, seed: 777 });
  const names = [];
  try {
    await boot(h, base);
    const n = await h.page.evaluate(() => MIMAWARI.kami({ keep: true }).length);
    await h.page.addStyleTag({ content: "#dz411 > *:not(.dzSheet){display:none!important}" });   /* 紙の上に被る帯（ぜんぶ／お客さん用…）を隠して撮る */
    const sh = await h.page.$$("#dz411 .dzSheet"), lab = await h.page.$$eval("#dz411 .dzActName", L => L.map(x => x.textContent.split(" ")[0]));
    for (let i = 0; i < sh.length && i < n; i++) { const f = `kami-${safe(lab[i] || i)}.jpg`; await sh[i].screenshot({ path: path.join(E, f), type: "jpeg", quality: 60 }); names.push(f); }
    await h.page.evaluate(() => MIMAWARI.kamiClose());
    const ok = await h.page.evaluate(async () => { const r = await RITTAI.open({}); for (let i = 0; i < 80 && !RITTAI.ptGet(); i++) await new Promise(z => setTimeout(z, 250)); return !!(r && r.ok); });
    if (ok) {
      const rooms = await h.page.evaluate(() => { try { RITTAI.floor && RITTAI.floor(0); } catch (e) {} return RITTAI.rooms().slice(0, 4).map(r => [r.id, r.name]); });
      for (const [ri, [id]] of rooms.entries()) { await h.page.evaluate(i => RITTAI.stand(i), id); await sleep(700); const f = `rittai-heya${ri + 1}.jpg`; await h.page.screenshot({ path: path.join(E, f), type: "jpeg", quality: 60 }); names.push(f); }
      await h.page.evaluate(() => RITTAI.out({})); await sleep(1200); await h.page.screenshot({ path: path.join(E, "rittai-soto.jpg"), type: "jpeg", quality: 60 }); names.push("rittai-soto.jpg");
    }
  } finally { await h.close(); }
  return names;
}
/* 前の晩と比べる（色の差が大きい点が25点以上あれば「変わった」。小さい字が1つ動いても分かる）。変わった絵は「前｜後」を並べた1枚にする */
export async function kuraberu(browser, names) {
  if (!fs.existsSync(MAE)) return [];
  fs.rmSync(KAWARI, { recursive: true, force: true }); fs.mkdirSync(KAWARI, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 800, height: 600 } }), p = await ctx.newPage(), out = [];
  const url = f => "data:image/jpeg;base64," + fs.readFileSync(f).toString("base64");
  for (const f of names) {
    const a = path.join(MAE, f), b = path.join(E, f); if (!fs.existsSync(a) || !fs.existsSync(b)) continue;
    const r = await p.evaluate(async ([ua, ub, min]) => {
      const load = u => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = u; });
      const A = await load(ua), B = await load(ub), W = Math.min(900, A.width), H = Math.round(W * A.height / A.width);
      const px = I => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.drawImage(I, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
      const da = px(A), db = px(B); let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 60) n++;
      const ratio = n / (W * H); if (n < min) return { ratio };   /* 紙は25点（小さい字1つ分）、立体は400点より少なければ同じ（立体は光の揺れがある） */
      const w = 600, h = Math.round(w * A.height / A.width), c = document.createElement("canvas"); c.width = w * 2 + 12; c.height = h + 28; const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(A, 0, 28, w, h); g.drawImage(B, w + 12, 28, w, h);
      g.fillStyle = "#111"; g.font = "18px sans-serif"; g.fillText("前の晩", 8, 20); g.fillText("今", w + 20, 20);
      return { ratio, jpg: c.toDataURL("image/jpeg", 0.7) };
    }, [url(a), url(b), /^rittai/.test(f) ? 400 : 25]);
    if (r.jpg) { fs.writeFileSync(path.join(KAWARI, f), Buffer.from(r.jpg.split(",")[1], "base64")); out.push({ f, pct: Math.round(r.ratio * 10000) / 100 }); }
  }
  await ctx.close();
  return out;
}
