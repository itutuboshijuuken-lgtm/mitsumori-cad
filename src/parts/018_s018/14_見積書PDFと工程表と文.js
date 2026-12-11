/* ---------- 見積書PDF ---------- */
const PDF_LIBS = ["https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js", "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"];
function pdfLoad(){
  return Promise.all(PDF_LIBS.map(u => new Promise((ok, ng) => { if (document.querySelector(`script[src="${u}"]`)) return ok(); const t = document.createElement("script"); t.src = u; t.onload = ok; t.onerror = () => ng(new Error("load")); document.head.appendChild(t); })));
}
function pdfData(mode){
  const C = calc(), k = C.genka > 0 ? C.mitsu / C.genka : 1, groups = [], betsu = []; let cur = null;
  C.rows.forEach(r => { if (r.hide) return; if (r.betsu1000){ betsu.push(r.name); return; }
    if (r.grp){ cur = {name: String(r.grp).replace(/　?原価.*$/, ""), items: []}; groups.push(cur); return; }
    if (!(r.cost > 0) && !r.mu391) return;   /* CAD-391：基本の未入力行は0円でも見積書に残す */
    if (!cur){ cur = {name: "工事", items: []}; groups.push(cur); }
    cur.items.push({name: r.name, qty: r.qty || "", amt: r.cost * k}); });
  const gs = groups.filter(g => g.items.length), total = Math.round(C.mitsu);
  const flat = gs.flatMap(g => g.items), sum0 = flat.reduce((a, x) => a + Math.round(x.amt), 0);
  if (flat.length) flat[flat.length - 1].amt = Math.round(flat[flat.length - 1].amt) + (total - sum0);
  gs.forEach(g => { g.items.forEach(x => { x.amt = Math.round(x.amt); }); g.sum = g.items.reduce((a, x) => a + x.amt, 0); });
  const kr = C.rows.filter(r => !r.grp && r.name && !r.hide && (r.miss || (r.avg && !r.note)));
  return {C, gs, total, tax: Math.round(C.mitsu * 0.1), avgN: C.rows.filter(r => r.avg && !r.note).length, betsu, kariN: kr.length, kariYen: Math.round(kr.reduce((a, r) => a + (r.cost || 0) * (r.mk || 1), 0))};
}
function pdfPages(D, o){
  /* ===== 段階2・画面9：pdfPages（旧連鎖 blk27 → 本体 を畳み込み） =====
     実行順は元の連鎖通り：blk27 前段（o.note に未含有の注意行があれば、o を Object.assign で差し替える）→ 本体。
     前段は全局 zoNotesText（blk27 のトップレベル関数）だけを使うため原文 verbatim を冒頭へ取り込み、段の在否は blk27 の旧位置に立てる印 HB.__ppSeg27 で判定する（registry の95種には含めない HB 内部専用の印）。o の差し替えは局所変数の再代入として再現する。
     本体は async ではなく、pages の HTML 配列を返す（同期）。前段は本体呼び出しの前にあるため戻り方への影響はない。本体・前段とも this は実質使わない（元の pp.call(this, D, o) の this は本体側で未使用）。本体の文面は無変更。 */
  if (HB.__ppSeg27){
    const z = zoNotesText().filter(x => !String((o && o.note) || "").includes(x));
    if (z.length && o) o = Object.assign({}, o, {note: (o.note || "") + "\n" + z.join("\n")});
  }
  const co = coInfo(), d = new Date(), ds = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`, no = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
  const lines = [];   // {t:"g"|"i", ...}
  D.gs.forEach(g => { if (o.mode === "detail"){ lines.push({t: "g", name: g.name, amt: g.sum}); g.items.forEach(x => lines.push({t: "i", name: x.name, qty: x.qty, amt: x.amt})); } else lines.push({t: "s", name: g.name, amt: g.sum}); });
  if (D.betsu && D.betsu.length){ lines.push({t: "g", name: "別途工事（この見積に含みません）", betsu: 1}); D.betsu.forEach(n => lines.push({t: "i", name: n, qty: "", betsu: 1})); }   /* CAD-1002 */
  const F = "font-family:'Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',Meiryo,sans-serif;color:#222";
  const rowH = x => x.t === "g" ? 'background:#EEF2F7;font-weight:700' : '';
  const row = x => `<tr style="height:30px;${rowH(x)}"><td style="padding:0 8px;border-bottom:1px solid #D5D9DE;${x.t === "i" ? "padding-left:22px;" : ""}white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:430px">${esc(x.name)}${x.qty ? `<span style="color:#666;font-size:12px">　${esc(x.qty)}</span>` : ""}</td><td style="padding:0 8px;border-bottom:1px solid #D5D9DE;text-align:right;white-space:nowrap;width:130px">${x.betsu ? (x.t === "g" ? "" : "別途") : x.t === "g" && o.mode === "detail" ? "" : fmt(x.amt) + "円"}</td></tr>`;
  const head = `<div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="font-size:30px;font-weight:800;letter-spacing:.3em">御見積書</div><div style="margin-top:14px;font-size:20px;border-bottom:2px solid #222;padding:0 4px 2px;display:inline-block;min-width:260px">${esc(o.to || "　　　　")} 様</div></div><div style="text-align:right;font-size:12px;line-height:1.6"><div>見積番号 ${no}</div><div>${ds}</div></div></div>
    <div style="margin-top:16px;font-size:13px;line-height:1.7"><div>件名：${esc(S.genba || "リフォーム工事")}</div>${S.addr ? `<div>現場：${esc(S.addr)}</div>` : ""}<div>有効期限：発行日から${o.days}日</div></div>
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:flex-end;gap:12px"><div style="border:2px solid #1F5FAD;border-radius:6px;padding:10px 16px;flex:1"><div style="font-size:12px;color:#1F5FAD">御見積金額（税込）</div><div style="font-size:30px;font-weight:800">${fmt(D.total + D.tax)}<span style="font-size:16px"> 円</span></div><div style="font-size:12px;color:#555">税抜 ${fmt(D.total)}円　消費税(10%) ${fmt(D.tax)}円</div></div>
    <div style="text-align:right;font-size:13px;line-height:1.6;min-width:230px"><div style="font-size:16px;font-weight:700">${esc(co.name || "（会社名）")}</div>${co.person ? `<div>担当 ${esc(co.person)}</div>` : ""}${co.addr ? `<div>${esc(co.addr)}</div>` : ""}${co.tel ? `<div>TEL ${esc(co.tel)}</div>` : ""}${co.inv ? `<div>登録番号 ${esc(co.inv)}</div>` : ""}</div></div>`;
  const foot = `<div style="margin-top:14px;font-size:12px;line-height:1.7;color:#444;white-space:pre-wrap">${esc(o.note)}</div>`;
  const P1 = 14, PN = 28, pages = []; let i = 0;
  const tbl = rs => `<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:14px"><tr style="height:28px;background:#1F5FAD;color:#fff"><th style="text-align:left;padding:0 8px">${o.mode === "detail" ? "項目" : "工事"}</th><th style="text-align:right;padding:0 8px">金額（税抜）</th></tr>${rs.map(row).join("")}</table>`;
  const n1 = lines.length <= P1 + 3 ? lines.length : P1; pages.push({head, rows: lines.slice(0, n1)}); i = n1;
  while (i < lines.length){ pages.push({head: null, rows: lines.slice(i, i + PN)}); i += PN; }
  const last = pages[pages.length - 1]; last.foot = true;
  return pages.map((pg, k) => `<div style="width:794px;height:1123px;box-sizing:border-box;padding:48px 44px;background:#fff;${F};position:relative">${pg.head || `<div style="font-size:13px;color:#555">御見積書 続き（${esc(o.to || "")} 様）　${no}</div>`}${tbl(pg.rows)}${pg.foot ? `<div style="margin-top:10px;text-align:right;font-size:14px;font-weight:700">合計（税込）${fmt(D.total + D.tax)}円</div>${foot}` : ""}<div style="position:absolute;bottom:22px;right:44px;font-size:11px;color:#888">${k + 1} / ${pages.length}</div></div>`);
}
async function pdfMake(o){
  const D = pdfData(o.mode); await pdfLoad();
  const holder = document.createElement("div"); holder.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.appendChild(holder);
  const imgs = [];
  try {
    for (const h of pdfPages(D, o)){ holder.innerHTML = h; const cv = await window.html2canvas(holder.firstChild, {scale: 2, backgroundColor: "#fff"}); imgs.push(cv.toDataURL("image/jpeg", 0.92)); }
  } finally { holder.remove(); }
  const J = window.jspdf.jsPDF, doc = new J({unit: "mm", format: "a4"});
  imgs.forEach((u, k) => { if (k) doc.addPage(); doc.addImage(u, "JPEG", 0, 0, 210, 297); });
  return {blob: doc.output("blob"), imgs, D};
}
function pdfSheet(force){
  const pf = S.pdf = Object.assign({to: "", mode: "sum", days: 30, note: "※本見積は現地調査前の概算です。現地調査後、内容・金額が変わる場合は、あらためてご連絡します。\n※地中埋設物・追加工事等が生じた場合は別途ご相談します。"}, S.pdf || {});
  const D = pdfData("sum"), warn = D.avgN ? `<div class="warn" style="margin:6px 0"><b>単価が「仮」の行が${D.avgN}か所あります。</b>このまま出すと、金額が実際とずれることがあります。</div>` : "";
  if (force !== true && D.kariN){   /* CAD-1002（翔伍 12/08）：仮が残っていたら止める */
    $("mbox").innerHTML = `<h3>仮が${D.kariN}件・${fmt(D.kariYen)}円 残っています</h3><p style="font-size:14px;line-height:1.6">このまま出すと、金額が実際とずれることがあります。</p><div class="row"><button class="btn pri" id="pdKari" type="button">仮を埋める</button><button class="btn" id="pdAny" type="button">このまま作る</button></div><div class="row"><button class="btn sub" id="pdNo" type="button">やめる</button></div>`;
    $("modal").hidden = false;
    $("pdNo").onclick = () => { $("modal").hidden = true; };
    $("pdAny").onclick = () => pdfSheet(true);
    $("pdKari").onclick = () => { $("modal").hidden = true; try { if (window.EST721){ if (!EST721.isOpen()) EST721.open(); EST721.fill(); } else go("P"); } catch(e){} };
    return;
  }
  $("mbox").innerHTML = `<h3>見積書をPDFにする</h3>${warn}
    <div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><input id="pdTo" placeholder="お客様のお名前（宛名）" value="${esc(pf.to)}">
    <div class="seg"><button data-pm="sum" aria-pressed="${pf.mode === "sum"}" type="button">まとめ（工事ごと）</button><button data-pm="detail" aria-pressed="${pf.mode === "detail"}" type="button">くわしく（全項目）</button></div>
    <div class="chips">${[14, 30, 60].map(v => `<button data-pd="${v}" aria-pressed="${pf.days === v}" type="button">有効${v}日</button>`).join("")}</div>
    <textarea id="pdNote" style="width:100%;height:96px;font:inherit;font-size:13px;border:2px solid var(--line);border-radius:10px;padding:8px">${esc(pf.note)}</textarea></div>
    <div id="pdOut"></div>
    <div class="row" style="margin-top:10px"><button class="btn sub" id="pdClose" type="button">閉じる</button><button class="btn pri" id="pdGo" type="button">PDFを作る</button></div>`;
  $("modal").hidden = false;
  $("pdClose").onclick = () => { $("modal").hidden = true; };
  $("mbox").querySelectorAll("[data-pm]").forEach(b => b.onclick = () => { pf.mode = b.dataset.pm; $("mbox").querySelectorAll("[data-pm]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $("mbox").querySelectorAll("[data-pd]").forEach(b => b.onclick = () => { pf.days = +b.dataset.pd; $("mbox").querySelectorAll("[data-pd]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $("pdGo").onclick = async () => {
    pf.to = $("pdTo").value.trim(); pf.note = $("pdNote").value; save();
    $("pdGo").disabled = true; $("pdGo").textContent = "作っています…";
    try {
      const R = await pdfMake(pf), nm = `見積書_${(pf.to || S.genba || "お客様").replace(/[\\\/:*?"<>|\s]/g, "")}_${new Date().getMonth() + 1}月${new Date().getDate()}日.pdf`, file = new File([R.blob], nm, {type: "application/pdf"});
      $("pdOut").innerHTML = `<img src="${R.imgs[0]}" style="width:100%;border:1px solid var(--line);border-radius:6px;margin-top:8px"><div class="hint">${R.imgs.length}ページ。内容を見て、よければ下のボタンで送る・保存します。</div>`;
      $("pdGo").disabled = false; $("pdGo").textContent = "送る・保存する";
      $("pdGo").onclick = async () => {
        if (navigator.canShare && navigator.canShare({files: [file]})){ try { await navigator.share({files: [file], title: nm}); return; } catch(er){ if (er && er.name === "AbortError") return; } }
        let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch(er){}
        if (dl){ try { await dl.save({filename: nm, data: file}); toast("PDFを保存しました"); return; } catch(er){} }
        const u = URL.createObjectURL(R.blob); $("pdOut").insertAdjacentHTML("beforeend", `<a class="btn pri" href="${u}" download="${esc(nm)}" target="_blank" style="display:block;text-align:center;margin-top:8px;text-decoration:none">PDFを開く（長押しで保存）</a>`);
      };
    } catch(er){ $("pdGo").disabled = false; $("pdGo").textContent = "PDFを作る"; toast("PDFを作れませんでした"); }
  };
}
$("pdfBtn").addEventListener("click", pdfSheet);
/* ---------- 職人さんに図面を送る（金額なしPDF） ---------- */
function planToPng(){ return elToPng($("plan"), 1200); }
function elToPng(sv, W){
  const src = [sv, ...sv.querySelectorAll("*")], c = sv.cloneNode(true), dst = [c, ...c.querySelectorAll("*")];
  const PR = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "font-size", "font-family", "font-weight", "text-anchor", "dominant-baseline", "paint-order", "visibility"];
  src.forEach((a, i) => { const cs = getComputedStyle(a), b = dst[i]; PR.forEach(k => { const v = cs.getPropertyValue(k); if (v) b.style.setProperty(k, v); }); if (i) b.style.setProperty("display", cs.getPropertyValue("display")); b.style.animation = "none"; });
  const vb = (sv.getAttribute("viewBox") || "0 0 360 300").split(/\s+/).map(Number), H = Math.round(W * vb[3] / vb[2]);
  c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", W); c.setAttribute("height", H); c.removeAttribute("style");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], {type: "image/svg+xml;charset=utf-8"}));
  return new Promise((ok, ng) => { const im = new Image(); im.onload = () => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H); URL.revokeObjectURL(url); ok({u: cv.toDataURL("image/png"), r: H / W}); }; im.onerror = () => ng(new Error("svg")); im.src = url; });
}
async function tradeCapture(tr, withElev){
  const k0 = {t: HB.__trade, m: HB.__pageM, s: sel, rp: S.roomPt, ef: elevFaces}, undo = [];
  { const hid = []; for (let a = $("plan"); a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).display === "none") hid.push(a);   // 画面に出ていなくても、文字の位置を整えるため、いったん画面の外に出して描く
    hid.forEach((a, i) => { undo.push([a, a.getAttribute("style")]); a.style.setProperty("display", "block", "important"); if (i === hid.length - 1){ a.style.setProperty("position", "fixed"); a.style.setProperty("left", "-9999px"); a.style.setProperty("top", "0"); a.style.setProperty("width", "393px"); } }); }
  try {
    HB.__trade = tr === "plain" ? "" : tr; HB.__pageM = true; sel = null; drawPlan();
    const img = await planToPng();
    let lines = [];
    if (tr !== "plain"){ drawTradeBox(); lines = [...$("tradeBox").querySelectorAll("div")].filter(d => !d.querySelector("div") && /^・/.test(d.textContent.trim())).map(d => d.textContent.trim().replace(/^・/, "")); }
    const rooms = [];
    if (withElev){   // 部屋ごとに、4方向の壁（展開図）も絵にする
      const R = roomsCalc(), hold = document.createElement("div"); hold.style.cssText = "position:fixed;left:-9999px;top:0;width:400px"; document.body.appendChild(hold);
      try {
        for (const r of R.rooms){
          const k = r.cells[0], i = k % R.NX, j = (k - i) / R.NX; S.roomPt = [R.b.x0 + (i + 0.5) * R.st, R.b.y0 + (j + 0.5) * R.st];
          const sr = selRoom(); if (!sr || sr !== r && sr.label !== r.label) continue;
          const faces = roomFaces(), fs = [];
          for (let fi = 0; fi < faces.length; fi++){ const F = faces[fi]; hold.innerHTML = faceSvg(F, fi); const im = await elToPng(hold.firstChild, 900); fs.push({title: `${F.name}　幅${fmt(F.len)}${F.pieces.length ? "" : "・壁なし"}`, img: im}); }
          if (fs.length) rooms.push({name: roomLbl(r), faces: fs});
        }
      } finally { hold.remove(); }
    }
    return {img, lines, rooms};
  } finally { S.roomPt = k0.rp; elevFaces = k0.ef; undo.forEach(([a, st]) => { if (st == null) a.removeAttribute("style"); else a.setAttribute("style", st); }); HB.__trade = k0.t; HB.__pageM = k0.m; sel = k0.s; drawPlan(); drawTradeBox(); tradeUI(); }
}
function tradePages(o, cap){
  const co = coInfo(), d = new Date(), ds = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`, T = TRADES[o.tr], F = "font-family:'Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic',Meiryo,sans-serif;color:#222";
  const head = `<div style="display:flex;justify-content:space-between;align-items:flex-start"><div><div style="font-size:26px;font-weight:800">${T ? T.i + " " + T.n + "工事" : "工事"}のご依頼（図面）</div>${o.to ? `<div style="margin-top:10px;font-size:18px;border-bottom:2px solid #222;display:inline-block;padding:0 4px 2px;min-width:200px">${esc(o.to)} 様</div>` : ""}</div><div style="text-align:right;font-size:12px;line-height:1.6">${ds}</div></div>
    <div style="margin-top:12px;font-size:13px;line-height:1.7"><div>現場：${esc(S.genba || "（現場名）")}</div>${S.addr ? `<div>住所：${esc(S.addr)}</div>` : ""}<div>依頼元：${esc(co.name || "（会社名）")}${co.person ? "　担当 " + esc(co.person) : ""}${co.tel ? "　TEL " + esc(co.tel) : ""}</div></div>`;
  const imgH = Math.min(520, Math.round(706 * cap.img.r));
  const fig = `<div style="margin-top:12px;border:1px solid #CCD;height:${imgH}px;display:flex;align-items:center;justify-content:center;overflow:hidden"><img src="${cap.img.u}" style="max-width:100%;max-height:100%"></div>${T ? `<div style="margin-top:6px;font-size:12px;color:#555">黄色（点線）の所が、${T.n}の工事の場所です。</div>` : ""}`;
  const list = cap.lines.length ? `<div style="margin-top:12px"><div style="font-size:14px;font-weight:700;border-bottom:2px solid #1F5FAD;padding-bottom:3px">工事の内容</div>${cap.lines.map(l => `<div style="font-size:14px;line-height:1.7;padding-left:6px">・${esc(l)}</div>`).join("")}</div>` : "";
  const memo = o.memo ? `<div style="margin-top:12px;font-size:13px;white-space:pre-wrap;border:1px solid #CCD;padding:8px 10px;border-radius:6px">${esc(o.memo)}</div>` : "";
  const note = `<div style="margin-top:10px;font-size:11px;color:#666">※この図面は工事の目安です。寸法・位置は、現場で確認してください。金額は入っていません。</div>`;
  const wrap = h => `<div style="width:794px;height:1123px;box-sizing:border-box;padding:44px;background:#fff;${F}">${h}</div>`;
  const base = cap.lines.length > 9 ? [wrap(head + fig + note), wrap(`<div style="font-size:13px;color:#555">${esc(S.genba || "")}　${T ? T.n + "工事" : ""}</div>` + list + memo)] : [wrap(head + fig + list + memo + note)];
  const ev = (cap.rooms || []).map(rm => wrap(`<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:20px;font-weight:800">${esc(rm.name)}　全方向の壁（展開図）</div><div style="font-size:12px;color:#555">${esc(S.genba || "")}${T ? "　" + T.i + T.n : ""}</div></div>
    <div style="margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:12px">${rm.faces.map(f => `<div style="border:1px solid #CCD;border-radius:6px;padding:6px"><div style="font-size:13px;font-weight:700;margin-bottom:4px">${esc(f.title)}</div><img src="${f.img.u}" style="width:100%;display:block"></div>`).join("")}</div>
    <div style="margin-top:10px;font-size:12px;color:#555">コ＝コンセント　SW＝スイッチ${T ? "　黄色（点線）が、" + T.n + "の工事の場所です。" : ""}</div>`));
  return base.concat(ev);
}
async function pagesToPdf(htmls){
  await pdfLoad(); const holder = document.createElement("div"); holder.style.cssText = "position:fixed;left:-9999px;top:0"; document.body.appendChild(holder); const imgs = [];
  try { for (const h of htmls){ holder.innerHTML = h; const cv = await window.html2canvas(holder.firstChild, {scale: 2, backgroundColor: "#fff"}); imgs.push(cv.toDataURL("image/jpeg", 0.92)); } } finally { holder.remove(); }
  const doc = new window.jspdf.jsPDF({unit: "mm", format: "a4"}); imgs.forEach((u, k) => { if (k) doc.addPage(); doc.addImage(u, "JPEG", 0, 0, 210, 297); });
  return {blob: doc.output("blob"), imgs};
}
function trSendSheet(){
  const o = S.trSend = Object.assign({tr: HB.__trade || "elec", to: "", memo: "", elev: false}, S.trSend || {}); if (!o.tr) o.tr = "elec";
  const chip = (v, n) => `<button data-tt="${v}" aria-pressed="${o.tr === v}" type="button">${n}</button>`;
  $("mbox").innerHTML = `<h3>職人さんに図面を送る</h3><p class="hint" style="margin:0 0 6px">図面と工事の内容を、1つのPDFにします。金額は入りません。</p>
    <div class="chips">${chip("elec", "⚡電気")}${chip("cross", "🧱クロス")}${chip("plain", "図面だけ")}</div>
    <div class="chips"><button data-te="1" aria-pressed="${!!o.elev}" type="button">全方向の壁（展開図）もつける</button></div>
    <div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><input id="tsTo" placeholder="相手のお名前・会社名（なくてもOK）" value="${esc(o.to)}"><textarea id="tsMemo" placeholder="ひとこと（例：来週月曜までに現場を見てください）" style="width:100%;height:70px;font:inherit;font-size:14px;border:2px solid var(--line);border-radius:10px;padding:8px">${esc(o.memo)}</textarea></div>
    <div id="tsOut"></div><div class="row" style="margin-top:10px"><button class="btn sub" id="tsClose" type="button">閉じる</button><button class="btn pri" id="tsGo" type="button">PDFを作る</button></div>`;
  $("modal").hidden = false; $("tsClose").onclick = () => { $("modal").hidden = true; };
  $("mbox").querySelectorAll("[data-te]").forEach(b => b.onclick = () => { o.elev = !o.elev; b.setAttribute("aria-pressed", o.elev); });
  $("mbox").querySelectorAll("[data-tt]").forEach(b => b.onclick = () => { o.tr = b.dataset.tt; $("mbox").querySelectorAll("[data-tt]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $("tsGo").onclick = async () => {
    o.to = $("tsTo").value.trim(); o.memo = $("tsMemo").value; save(); $("tsGo").disabled = true; $("tsGo").textContent = "作っています…";
    try {
      const cap = await tradeCapture(o.tr, o.elev), R = await pagesToPdf(tradePages(o, cap)), nm = `${o.tr === "plain" ? "図面" : TRADES[o.tr].n + "工事"}_${(S.genba || "現場").replace(/[\\\/:*?"<>|\s]/g, "")}_${new Date().getMonth() + 1}月${new Date().getDate()}日.pdf`, file = new File([R.blob], nm, {type: "application/pdf"});
      $("tsOut").innerHTML = `<img src="${R.imgs[0]}" style="width:100%;border:1px solid var(--line);border-radius:6px;margin-top:8px"><div class="hint">${R.imgs.length}ページ。よければ下のボタンで、LINEなどに送ります。</div>`;
      $("tsGo").disabled = false; $("tsGo").textContent = "送る・保存する";
      $("tsGo").onclick = async () => {
        if (navigator.canShare && navigator.canShare({files: [file]})){ try { await navigator.share({files: [file], title: nm}); return; } catch(er){ if (er && er.name === "AbortError") return; } }
        let dl = null; try { dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch(er){}
        if (dl){ try { await dl.save({filename: nm, data: file}); toast("PDFを保存しました"); return; } catch(er){} }
        const u = URL.createObjectURL(R.blob); $("tsOut").insertAdjacentHTML("beforeend", `<a class="btn pri" href="${u}" download="${esc(nm)}" target="_blank" style="display:block;text-align:center;margin-top:8px;text-decoration:none">PDFを開く（長押しで保存）</a>`);
      };
    } catch(er){ console.error(er); $("tsGo").disabled = false; $("tsGo").textContent = "PDFを作る"; toast("PDFを作れませんでした"); }
  };
}
$("trSendBtn").addEventListener("click", trSendSheet);


$("shareBtn").addEventListener("click", () => sendSheet("お客様向け 概算見積", custText));


/* ---------- 補助金のヒント ---------- */
function drawHojo(C){
  const ks = new Set(C.rows.map(r => r.fix && r.fix.key).filter(Boolean)), ex = new Set((S.extras || []).map(e => e.k));
  const tips = [];
  if (ex.has("uchimado") || ["danF", "danW", "danC", "uDan", "ecoTank"].some(k => ks.has(k))) tips.push("<b>省エネリフォームの補助金</b>（内窓・断熱・高効率給湯器など）が使えるかもしれません。国・県・市の制度は年度ごとに変わるので、最新の内容と申請時期を確認してください。");
  if (["tTesuri", "shikiiTear"].some(k => ks.has(k)) || ex.has("wayo")) tips.push("<b>介護保険の住宅改修</b>（手すり・段差の解消など）：要介護・要支援の認定がある方は、上限20万円までの工事が対象になることがあります。工事の前にケアマネジャーへの相談・申請が必要です。");
  if (S.mode !== "pt" && (S.mode === "rf" || S.mode === "zo")) tips.push("<b>お住まいの自治体のリフォーム補助</b>：市内業者の利用などを条件にした補助が出る年があります。募集中かどうかを確認してください。");
  $("hojo").innerHTML = tips.length ? `<div class="card" style="margin-top:10px;font-size:13px;background:#F1F8EC;border-color:#CFE5C0"><b style="color:var(--ok)">💡 補助金が使えるかも</b>${tips.map(t => `<div style="margin-top:6px">${t}</div>`).join("")}</div>` : "";
}
/* ---------- 工程表 ---------- */
const PH = [
  ["ashiba1", "足場組立"], ["kaitai", "解体・撤去"], ["kiso", "基礎・土間（養生込み）"], ["daiku", "大工工事"], ["setsubi", "設備（トイレ・キッチン・浴室など）"],
  ["denki", "電気工事"], ["naiso", "内装（クロス・床・左官）"], ["gaibu", "外部（外壁・屋根・塗装・樋）"], ["ashiba2", "足場解体"], ["seisou", "完了清掃"]
];
const PH_RATE = {
  kaitai: ["kaitai", 25], kaitaiG: ["kaitai", 30], kaitaiR: ["kaitai", 40], hatsuri: ["kaitai", 10], kussaku: ["kaitai", 2], ubKaitai: ["kaitai", 1], kTear: ["kaitai", 2], tTear: ["kaitai", 3], hTear: ["kaitai", 3], toiKaitai: ["kaitai", 40], ecoTear: ["kaitai", 3], tatamiTear: ["kaitai", 20], shikiiTear: ["kaitai", 4],
  kisoBase: ["kiso", 0.1], domaCon: ["kiso", 0.5], namakon: ["kiso", 0.5], cement: ["kiso", 6],
  tWork: ["setsubi", 2], kWork: ["setsubi", 0.7], uKumi: ["setsubi", 0.5], ecoWork: ["setsubi", 1], sWork: ["setsubi", 2], tearaiWork: ["setsubi", 1], umWork: ["setsubi", 6],
  eKae: ["denki", 30], tConsent: ["denki", 6], eIsetsu: ["denki", 6], eLight: ["denki", 10], ePanel: ["denki", 1], eEco: ["denki", 2], kIH: ["denki", 3], uDenki: ["denki", 2], kDuct: ["denki", 2],
  cloth: ["naiso", 40], clothNew: ["naiso", 40], wallPaint: ["naiso", 50], wallDiato: ["naiso", 12], wallShikkui: ["naiso", 12], wallJuraku: ["naiso", 12], wallShitaji: ["naiso", 12], ceilPaint: ["naiso", 45], cfShiki: ["naiso", 2], floorFin: ["naiso", 25], flSheet: ["naiso", 20], flComp: ["naiso", 20], flHerring: ["naiso", 20], flCarpet: ["naiso", 10], flMuku: ["naiso", 12], flMuku30: ["naiso", 12], flCF: ["naiso", 30], sDown: ["naiso", 20], sUp: ["naiso", 20],
  siding: ["gaibu", 15], yakisugi: ["gaibu", 12], nuri: ["gaibu", 10], roofFin: ["gaibu", 30], roofKawara: ["gaibu", 40], nokiten: ["gaibu", 10], toi: ["gaibu", 20], tosou: ["gaibu", 25], tYane: ["gaibu", 50], hAluWork: ["gaibu", 2], hBankin: ["gaibu", 3], bTop: ["gaibu", 15], bFrp: ["gaibu", 8], deckW: ["gaibu", 8], fenceW: ["gaibu", 10]
};
function drawKoutei(C){
  const d = {}; PH.forEach(([k]) => d[k] = 0);
  C.rows.forEach(r => {
    const k = r.fix && r.fix.key, q = r.q;
    if (r.nin391 != null){ d.daiku += r.nin391; return; }   /* CAD-391：基本の行は換算人工 */
    if (/^大工手間/.test(r.name)){ const m = String(r.spec).match(/([\d.]+)人工/); if (m) d.daiku += +m[1]; return; }
    if (k && PH_RATE[k] && q > 0){ const [ph, per] = PH_RATE[k]; d[ph] += q / per; }
    if (k === "ashiba" || k === "ashibaW"){ d.ashiba1 = d.ashiba2 = 1; try { const x = window.ASH230D && window.ASH230D(); if (x){ d.ashiba1 = x.a; d.ashiba2 = x.b; } } catch(e){} }
  });
  if (C.ouen && C.ouen.H > 0) d.daiku = Math.max(d.daiku - C.ouen.H, d.daiku / 2);
  Object.keys(d).forEach(k => { if (d[k] > 0) d[k] = Math.max(1, Math.ceil(d[k] * 2) / 2); });
  if (d.kiso > 0) d.kiso = Math.max(d.kiso, 3);
  try { if (window.KS1042) KS1042.learn(d); } catch(e){}   /* CAD-1041：3現場以上の実績があれば、日数を実績に寄せる */
  // 並べる：外部は解体の後から大工と並行
  const seq = [], start = {};
  let t = 0;
  ["ashiba1", "kaitai", "kiso", "daiku", "setsubi", "denki", "naiso"].forEach(k => { if (!d[k]) return; if (k === "denki"){ start[k] = start.setsubi ?? t; t = Math.max(t, start[k] + d[k]); return; } start[k] = t; t += d[k]; });
  if (d.gaibu){ const s0 = (start.kaitai ?? start.ashiba1 ?? 0) + (d.kaitai || d.ashiba1 || 0); start.gaibu = s0; t = Math.max(t, s0 + d.gaibu); }
  if (d.ashiba2){ start.ashiba2 = t; t += 1; }
  if (C.rows.some(r => r.fix && ["bisou", "hcFloor", "hcKitchen", "hcBath"].includes(r.fix.key))){ d.seisou = 1; start.seisou = t; t += 1; }
  S.kou = S.kou || {};
  PH.forEach(([k]) => { if (!d[k]) return; const o = S.kou[k]; if (!o) return; if (o.w != null) d[k] = Math.max(0.5, o.w); start[k] = Math.max(0, (start[k] || 0) + (o.sh || 0)); });
  t = Math.max(t, ...PH.filter(([k]) => d[k]).map(([k]) => (start[k] || 0) + d[k]));
  const total = Math.ceil(t);
  if (!total){ $("koutei").innerHTML = `<p class="hint">工事を入れると、ここに工程の目安が出ます。</p>`; return; }
  const sd = S.startD ? new Date(S.startD + "T00:00") : null;
  const workDay = n => { if (!sd) return null; const x = new Date(sd); let c = 0; while (true){ if (x.getDay() !== 0){ if (c >= n) return x; c++; } x.setDate(x.getDate() + 1); } };
  const md = x => x ? `${x.getMonth() + 1}/${x.getDate()}` : "";
  const W = 220;
  const ctl = (k, a, lab) => `<button class="btn" data-kc="${k}:${a}" type="button" style="min-height:36px;min-width:40px;padding:0 10px;font-size:15px">${lab}</button>`;
  const anyOv = PH.some(([k]) => d[k] && S.kou[k]);
  $("koutei").innerHTML = `<div class="card" style="font-size:13px"><b>工期の目安：約${total}日（実働）${sd ? `　${md(workDay(0))}〜${md(workDay(total - 1))}` : ""}</b>${anyOv ? ' <b style="color:#E8742C">手動調整あり</b>' : ""}` +
    PH.filter(([k]) => d[k]).map(([k, nm]) => { const s0 = start[k] || 0, w = d[k], ov = S.kou[k]; return `<div style="margin-top:10px"><div style="display:grid;grid-template-columns:1fr ${W}px;gap:6px;align-items:center"><span>${nm}${ov ? ' <b style="color:#E8742C">手動</b>' : ""}<small style="display:block;color:var(--sub)">${fmt(w, 1)}日${sd ? `・${md(workDay(Math.floor(s0)))}〜${md(workDay(Math.ceil(s0 + w) - 1))}` : ""}</small></span><svg viewBox="0 0 ${W} 14" style="width:${W}px;height:14px"><rect x="0" y="5" width="${W}" height="4" rx="2" fill="#EEF2F6"/><rect x="${s0 / total * W}" y="1" width="${Math.max(4, w / total * W)}" height="12" rx="3" fill="${k === "gaibu" ? "#E8742C" : "#2563B0"}"/></svg></div><div style="display:flex;gap:6px;align-items:center;margin-top:4px;font-size:12px;color:var(--sub)">開始 ${ctl(k, "s-", "◀")}${ctl(k, "s+", "▶")}　日数 ${ctl(k, "w-", "－")}${ctl(k, "w+", "＋")}</div></div>`; }).join("") +
    (anyOv ? `<button class="btn" id="kouReset" type="button" style="width:100%;margin-top:10px">自動の工程に戻す</button>` : "") +
    `<p class="hint" style="margin:8px 0 0">◀▶で開始を1日ずつ、－＋で日数を半日ずつ変えられます。職人1人ずつで数えた目安です。材料の納期・天気・乾燥待ちは入っていません。</p></div>`;
  $("koutei").querySelectorAll("[data-kc]").forEach(b => b.onclick = () => {
    const [k, a] = b.dataset.kc.split(":"), o = S.kou[k] = S.kou[k] || {};
    if (a === "s-" || a === "s+"){ const cur = o.sh || 0, base = (start[k] || 0) - cur; o.sh = Math.max(-base, cur + (a === "s+" ? 1 : -1)); }
    else o.w = Math.max(0.5, d[k] + (a === "w+" ? 0.5 : -0.5));
    save(); drawEst();
  });
  if ($("kouReset")) $("kouReset").onclick = () => { S.kou = {}; save(); drawEst(); };
  try { if (window.KS1042) KS1042.after($("koutei"), d); } catch(e){}   /* CAD-1041：実際の日数・住みながら工事の表 */
  C.total = total;
  HB.__kouteiDays = total;
}
$("startD").addEventListener("change", () => { S.startD = $("startD").value; save(); drawEst(); });
/* ---------- 見積書アプリへ送る ---------- */
function toShoruiText(C){
  const lines = [];
  const MAT = ["木材", "合板・ボード・金物", "断熱材", "材料"];
  let grp = "", acc = null;
  const flush = () => { if (acc && acc.cost > 0) lines.push({name: `${acc.grp} 一式`, spec: acc.names.join("・")   /* CAD-271 C10: 先頭3つ＋ほか ではなく、全材料と数量を出す（金額は不変） */, qty: "1", unit: "式", price: String(Math.round(acc.price)), tax: "10"}); acc = null; };
  C.rows.forEach(r => {
    if (r.grp){ flush(); grp = r.grp; if (MAT.includes(grp) || /^下屋/.test(grp)) acc = {grp, cost: 0, names: []}; return; }
    if (!r.cost) return;
    if (acc){ acc.cost += r.cost; acc.price = (acc.price || 0) + r.cost * (r.mk || 1); acc.names.push(r.name.replace(/ (ヒノキ|スギ|米松|米ツガ)$/, "") + (r.qty ? " " + r.qty : "")); return; }   /* CAD-271 C10: 本数・枚数も見積書側で見えるように */
    const clean = String(r.spec || "").replace(/（[^）]*(円|人工|仮|計算)[^）]*）/g, "").replace(/\s*×\s*[\d,.]+円(\/\S+)?/g, "").replace(/[\d,.]+人工\s*/g, "").replace(/\s+/g, " ").trim();
    lines.push({name: r.name.replace(/^大工手間/, "大工工事"), spec: clean.slice(0, 40), qty: "1", unit: "式", price: String(Math.round(r.cost * (r.mk || 1))), tax: "10"});
  });
  flush();
  const days = HB.__kouteiDays;
  return "GOSEI-EST1" + JSON.stringify({cadId: PJ.cur, title: S.genba || "工事", client: (S.genba || "").replace(/(様邸|様).*$/, ""), lines: lines.slice(0, 100), note: `概算のため、現地調査後に正式なお見積りをお出しします。${days ? `工期の目安：約${days}日` : ""}${dodaiNote()}`});
}
$("toShorui").addEventListener("click", () => {
  const d = HB.__goseiEst();
  if (!d || !d.lines.length){ toast("見積に入る項目がまだありません"); return; }
  openShorui(w => w.__goseiImport(d));
});

/* ---------- ついでのご提案 ---------- */
function drawTeian(C){
  const ex = new Set((S.extras || []).map(e => e.k)), sug = [];
  if (S.mode === "rf" || ex.has("wayo")){ sug.push(["tg", "建具の調整", "扉が傾いて閉まりにくい所はありませんか？"]); sug.push(["na", "床鳴り補修", "歩くと鳴る所がないか、工事の時に見ておけます。"]); }
  if (S.mode === "rf" || ex.has("toilet") || ex.has("senmen") || ex.has("ub")) sug.push(["ck", "水まわりのコーキング", "キッチン・洗面・浴室のコーキングの黒ずみ・切れ。"]);
  if (S.mode !== "zo") { sug.push(["am", "網戸の張り替え", "破れ・たるみがあれば一緒に。"]); sug.push(["fl", "フローリングの傷補修", "目立つ傷・へこみを部分的に直せます。"]); }
  if (ex.has("wayo") || S.mode === "rf") sug.push(["sh", "障子・襖の張り替え", "和室が残る場合に。"]);
  const rp = (S.extras || []).find(e => e.k === "repair");
  const list = sug.filter(([f]) => !(rp && rp[f] > 0)).slice(0, 4);
  $("teian").innerHTML = list.length ? `<div class="card" style="margin-top:10px;font-size:13px"><b>🔧 ついでにご提案（リペア）</b><div class="hint" style="margin:2px 0 6px">お客様に「ついでに直せますよ」と聞いてみる候補です。押すと見積に1か所足します。</div>${list.map(([f, n, d]) => `<div class="sprow"><div>${n}<small>${d}</small></div><button class="btn" data-tei="${f}" type="button" style="min-height:40px;padding:0 12px;font-size:14px">＋追加</button></div>`).join("")}</div>` : "";
  $("teian").querySelectorAll("[data-tei]").forEach(b => b.onclick = () => {
    let e = (S.extras || []).find(x => x.k === "repair");
    if (!e){ e = normEx({k: "repair"}); S.extras.push(e); }
    e[b.dataset.tei] = (e[b.dataset.tei] || 0) + 1; save(); drawEst(); toast("見積に足しました");
  });
}
/* ---------- 近隣挨拶の文 ---------- */
function aisatsuText(){
  const days = HB.__kouteiDays || 0;
  const sd = S.startD ? new Date(S.startD + "T00:00") : null;
  let range = "";
  if (sd){ const x = new Date(sd); let c = 0; while (c < Math.max(days, 1) - 1){ x.setDate(x.getDate() + 1); if (x.getDay() !== 0) c++; } const f = d => `${d.getMonth() + 1}月${d.getDate()}日（${"日月火水木金土"[d.getDay()]}）`; range = `${f(sd)}〜${f(x)}（予定）`; }
  const what = S.mode === "zo" ? "増築工事" : S.mode === "rf" ? "内装リフォーム工事" : ((S.extras || []).map(e => e.k === "free" ? (e.name || "") : (EXT[e.k] ? EXT[e.k].n.replace(/（.*）/, "") : "")).filter(Boolean).slice(0, 3).join("・") || "改修工事");
  const site = (S.genba || "").replace(/邸.*$/, "邸") || "〇〇様邸";
  return `工事のお知らせとご挨拶

近隣の皆様へ

日頃より大変お世話になっております。
このたび、${site}にて${what}を行うこととなりました。

■工事期間　${range || "〇月〇日（〇）〜〇月〇日（〇）（予定）"}
■作業時間　8:30〜17:30（日曜は休み）
■工事内容　${what}

工事中は、車両の出入りや作業の音などで、ご迷惑をおかけすることがあるかと存じます。
安全には十分に気をつけて作業いたしますので、ご理解とご協力をお願い申し上げます。
何かお気づきの点がございましたら、お気軽に下記までご連絡ください。

（会社名）　担当 （お名前）
TEL （電話番号）`;
}
$("aisatsuBtn").addEventListener("click", () => { sendSheet("近隣挨拶の文（印刷・LINE用）", aisatsuText()); });
