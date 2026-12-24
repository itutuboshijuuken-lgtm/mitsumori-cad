/* ---------- ② 寸法 ---------- */
let dimErr = [];
function solve(){
  dimErr = [];
  [["R","L","横"],["D","U","縦"]].forEach(([pos, neg, nm]) => {
    const idx = S.edges.map((e, i) => i).filter(i => S.edges[i].d === pos || S.edges[i].d === neg);
    idx.forEach(i => S.edges[i].auto = false);
    const unset = idx.filter(i => !S.edges[i].set);
    let sum = S.edges.reduce((t, e) => t + (e.d === "A" ? (pos === "R" ? +e.dx || 0 : +e.dy || 0) : 0), 0);   /* CAD-783：斜めの辺は、横・縦それぞれに決まった分 */
    if (!unset.length){ idx.forEach(i => sum += (S.edges[i].d === pos ? 1 : -1) * S.edges[i].v); if (Math.abs(sum) > 0.5) dimErr.push(`${nm}の辺の合計が ${fmt(Math.abs(sum))}mm 合いません`); return; }
    const a = unset[unset.length - 1];
    if (!(S.edges[a].b0 > 0)) S.edges[a].b0 = S.edges[a].v;   /* CAD-317: なぞり寸法の土台を控える（上書き前に一度だけ） */
    idx.forEach(i => { if (i !== a) sum += (S.edges[i].d === pos ? 1 : -1) * S.edges[i].v; });
    const need = S.edges[a].d === pos ? -sum : sum;
    /* CAD-317: 吸収すると0以下になる時は、1mmに潰して形を壊さず、吸収役は
       なぞり寸法の土台に戻して警告だけ出す（本人の承認済みの原則3） */
    if (need <= 0){ dimErr.push(`${nm}の寸法が合いません（辺が重なります）`); S.edges[a].v = S.edges[a].b0; S.edges[a].auto = unset.length === 1; return; }
    S.edges[a].v = need; S.edges[a].auto = unset.length === 1;
  });
}
function pts(){ let x = S.po ? +S.po[0] || 0 : 0, y = S.po ? +S.po[1] || 0 : 0; const p = [[x, y]];   /* CAD-477：S.po＝この階の外形の始点（2階の外形を1階とずらして持つ時だけ。無ければ0,0） */ (S.edges || []).forEach(e =>   /* CAD-1197：何も描いていない現場（edges が無い）で止まらない */ { if (e.d === "R") x += e.v; if (e.d === "L") x -= e.v; if (e.d === "D") y += e.v; if (e.d === "U") y -= e.v; if (e.d === "A"){ x += +e.dx || 0; y += +e.dy || 0; } p.push([x, y]); }); p.pop(); return p; }
function bbox(){ const p = pts(), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)}; }
function areaMM(){ const p = pts(); let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a) / 2; }
const isRect = () => S.edges && S.edges.length === 4;
function inside(p, poly){ let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++){ const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
const unknown = () => { if (!S.edges) return 0; let n = 0; [["R","L"],["D","U"]].forEach(ax => { const u = S.edges.filter(e => ax.includes(e.d) && !e.set).length; n += Math.max(0, u - 1); }); return n; };
const DIRNAME = {R:"→", L:"←", D:"↓", U:"↑", A:"斜め"};
function houseSide(){
  if (S.house < 0 || !S.edges[S.house]) return "";
  const p = pts(), b = bbox(), e = S.edges[S.house], a = p[S.house];
  if (e.d === "R" || e.d === "L") return Math.abs(a[1] - b.y0) < 1 ? "U" : Math.abs(a[1] - b.y1) < 1 ? "D" : "";
  return Math.abs(a[0] - b.x0) < 1 ? "L" : Math.abs(a[0] - b.x1) < 1 ? "R" : "";
}
/* CAD-345：通り芯の符号（番付）の正本。実物の木造住宅の図面の慣習
   （令和3年・木造建築士試験の標準解答例ほか、study138-夜の部）：
   X方向の通り（縦の線）にはいろは番付、Y方向の通り（横の線）には数字番付。
   起点はアプリの座標の原点の角（左上）：いろはは左端から右へ、数字は
   上端から下へ増やす。通りの位置はモジュール（910／1000）の並びと
   外形の終端の線。符号は丸に文字で、外形の外側（上＝いろは、左＝数字）。
   表示だけの追加で、見積・保存・操作には触れない。 */
const IROHA345 = "いろはにほへとちりぬるをわかよたれそつねならむうのおくやまけふこえてあさきゆめみしひもせす";
function gridLines345(b){
  const pitch = (typeof S !== "undefined" && S.modul === "1000") ? 1000 : 910;
  const ax = len => { const o = [0]; for (let d = pitch; d < len - 1; d += pitch) o.push(d); if (len > 1 && o[o.length - 1] < len - 1) o.push(len); return o; };
  return {xs: ax(b.w).map(d => b.x0 + d), ys: ax(b.h).map(d => b.y0 + d)};
}
/* CAD-349：番付の丸が隣と重ならない様に収める。centers は軸方向の中心位置（昇順）、
   cap は家側へずらせる上限。戻り値は符号ごとの {rr: 半径, sh: 家側への段違い量}。
   間隔が直径より短い組は、(1) 半径が元の62%以上で済むならその組だけ少し小さくし、
   (2) 足りなければ後の符号を通り芯の延長線上で家側へ段違いにずらし、
   (3) ずらす余地が無い時は (1) に戻す。番付は間引かない（全ての通りに符号が要る）。
   CAD-353：必要間隔に CLR353（線の太さ1.1＋目に見えるすき間2.3＝3.4）を足す。
   349 の物差しは「中心間が直径以上」で合格だったため、直径ぴったりでも線同士が
   約0.6〜0.9単位重なって見えた（Claude の CAD-349 確認 2026-11-18：基礎伏図の
   「6」「7」が段違いでもまだ触れている）。段違いは前の符号のずらし量を引き継いで
   積む（短い間隔が続く場合にも効く様に）。 */
function fitSyms349(centers, r, cap){
  const CLR353 = 3.4;
  const out = centers.map(() => ({ rr: r, sh: 0 }));
  for (let i = 0; i + 1 < centers.length; i++){
    const gap = centers[i + 1] - centers[i];
    if (!(gap > 0)) continue;
    const need = out[i].rr + out[i + 1].rr + CLR353;
    if (gap >= need) continue;
    const rr = Math.max((gap - CLR353) / 2, 1);
    if (rr >= r * 0.62){ out[i].rr = Math.min(out[i].rr, rr); out[i + 1].rr = Math.min(out[i + 1].rr, rr); continue; }
    const sh = out[i].sh + Math.sqrt(Math.max(0, need * need - gap * gap));
    if (sh <= cap) out[i + 1].sh = Math.max(out[i + 1].sh, sh);
    else { out[i].rr = Math.min(out[i].rr, rr); out[i + 1].rr = Math.min(out[i + 1].rr, rr); }
  }
  return out;
}
function gridSym345(P, b, topY, leftX, r){
  try {
    if (!b || !(b.w > 0) || !(b.h > 0)) return "";
    const gl = gridLines345(b);
    const c00 = P([b.x0, b.y0]);
    let g = `<g data-sno="grid345" pointer-events="none">`;
    const xs = gl.xs.map(x => P([x, b.y0])[0]);
    const fx = fitSyms349(xs, r, Math.min(Math.max(0, Math.abs(c00[1] - topY) - r - 1), r * 2.2));
    const dirY = c00[1] >= topY ? 1 : -1;
    gl.xs.forEach((x, i) => { const ch = IROHA345[i]; if (!ch) return; const cx = xs[i], cy = topY + dirY * fx[i].sh, rr = fx[i].rr;
      g += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#fff" stroke="#3E4A57" stroke-width="1.1"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" style="font-size:${(rr * 1.12).toFixed(1)}px;font-weight:700;fill:#3E4A57">${ch}</text>`; });
    const ys = gl.ys.map(y => P([b.x0, y])[1]);
    const fy = fitSyms349(ys, r, Math.min(Math.max(0, Math.abs(c00[0] - leftX) - r - 1), r * 2.2));
    const dirX = c00[0] >= leftX ? 1 : -1;
    gl.ys.forEach((y, j) => { const cy = ys[j], cx = leftX + dirX * fy[j].sh, rr = fy[j].rr, tx = String(j + 1), fs = rr * (tx.length > 1 ? 0.92 : 1.12);
      g += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="#fff" stroke="#3E4A57" stroke-width="1.1"/><text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle" style="font-size:${fs.toFixed(1)}px;font-weight:700;fill:#3E4A57">${tx}</text>`; });
    return g + "</g>";
  } catch(e){ return ""; }
}
function drawPlan(){
  /* ===== 段階1・心臓部一本化：drawPlan（旧連鎖 blk76 → blk73 → blk59 → blk46 → blk32 → blk22 → blk09 → blk02内IIFE → 本体 を畳み込み） =====
     実行順は元の連鎖通り：前段（外側→内側）→ 本体 → 後段（内側→外側の巻き戻し順）。本体の戻り値は元々 undefined で、全ラッパーがそれをそのまま伝播していたため、統合後も戻り値なしで一致する。本体が例外を投げた場合は後段が走らずそのまま伝播する点も元の連鎖と同じ。
     IIFE 局所の相方は HB 経由で呼ぶ：blk73 の前段は HB.__dpPre159、blk59 の後段は HB.__overlay120、blk46 の後段は HB.__upd46、blk76 の後段は HB.__dpPost176 として各ブロックの旧ラッパー位置で登録する（いずれも window ミラーの94種には含めない HB 内部専用の口）。blk22 のクロージャ変数 n0 は HB.__dpN0 へ移し、初期化（null）は元のラッパーと同じく blk22 の評価時に行う。登録がまだ無い段は「まだ無ければ呼ばない／実行しない」形にしてあるため、読み込み途中の呼び出し（このブロック末尾付近の初期呼び出し go(step) → drawPlan で、その時点の連鎖は blk02内IIFE＋本体だけ）でも従来通りになる。blk32 の syncFixtures は window 全局（blk33・blk50 の差し替え込みでその時点の物が解決される）ため typeof ガード付きで直接呼ぶ。blk09 の前段は、対象（#plan の maxHeight と HB.__padEdgeUI）が読み込み途中では未設定で実質無動作のため、元の文面のまま取り込んだ。 */
  /* --- 前段（外側→内側） --- */
  if (HB.__dpPre159) HB.__dpPre159();   /* 旧 blk73（w159）前段：横画面の帯の同期＋lastSig159 の更新＋slotM の再レイアウト強制（実体は blk73 で登録） */
  if (typeof syncFixtures === "function"){ try { syncFixtures(); } catch(e){ console.warn(e); } }   /* 旧 blk32（_dp）前段：浴槽の自動部屋づけ */
  if (HB.__dpN0 !== undefined){ try { const n = (S.lights || []).length; if (ltTool && !sel && HB.__dpN0 != null && n > HB.__dpN0) sel = {t: "lt", i: n - 1}; HB.__dpN0 = n; } catch(e){} }   /* 旧 blk22（dp）前段：照明が増えたら置いた直後の物を自動で選ぶ（前回の個数は HB.__dpN0） */
  if (!HB.__padEdgeUI){ const q = document.getElementById("plan"); if (q && q.style.maxHeight){ q.style.maxHeight = ""; q.style.margin = ""; } }   /* 旧 blk09（dp）前段：数字パッド表示中以外は図の大きさを戻す */
  snap5All();   /* 旧 blk02内IIFE（dp）前段 */
  /* CAD-593（仮）：間仕切りの追加・移動・削除は全て save→drawPlan で確定するため、
     ここでも床の範囲を整える（壁で区切り、同室・同仕上げはまとめる）。囲みの編集中は
     レコードの番号がずれるため触らない。変わった時だけ保存し直す。 */
  try { if (typeof tidyFloors587 === "function" && !(typeof encl !== "undefined" && encl && encl.edit) && tidyFloors587()) save(); } catch(e){ console.warn("CAD-593", e); }
  /* --- 本体（旧 blk02 本体そのまま） --- */
  drawPlanCompass();
  let Ht = 0;
  if (HB.__pageM){ const r = $("slotM").getBoundingClientRect(); if (r.width > 50 && r.height > 50){ const asp128 = r.width > r.height; if (HB.__aspM !== undefined && HB.__aspM !== asp128) HB.__pinH = 0; HB.__aspM = asp128; HB.__landM128 = asp128; if ($("selBar").hidden && !document.body.classList.contains("mSel") && !(($("enclBar") && !$("enclBar").hidden) || document.getElementById("placeActions24")) && (typeof step === "undefined" || step === "M") && r.height > (HB.__pinH || 0)) HB.__pinH = r.height; Ht = 360 * ((HB.__noStable438 && !$("selBar").hidden) ? r.height : (HB.__pinH || r.height)) / r.width; if (asp128){ try{ const bb128 = bbox(); const sW128 = (360 - 32) / Math.max(1, bb128.w); const Hf128 = bb128.h * sW128 + 32; if (isFinite(Hf128) && Ht < Hf128) Ht = Hf128; }catch(e128){} } } }
  const p = pts(), b = bbox(), pad = HB.__pageM ? (HB.__landM128 ? 16 : (document.body.classList.contains("v432") ? 44 : 10)) : 66   /* CAD-438: 大きい寸法2段（view432）の分だけ余白を取る */   /* CAD-426: 縦画面の余白 22→10 */   /* CAD-425: 縦画面の余白を詰めた（36→22） */, W = 360, maxH = Ht || (HB.__pageM ? 470 : 340);
  // CAD-152: 全画面（fsDraw）では道具帯と #planBar が図面の上に浮く。帯の下端より上に
  // 寸法表示が来ない様、帯の高さ（topSvg152）分だけ図面の収まる範囲を下へずらす。
  // 寸法表示は外形の外へ最大630mm出るので、その分も高さの見積りに入れる（寸法と文字は重ねない）。
  let topSvg152 = 0;
  if (HB.__pageM && Ht && document.body.classList.contains("fsDraw")){ try { const rr = $("slotM").getBoundingClientRect(); let tp = 0; [document.querySelector("#stM .mtools"), $("planBar")].forEach(el => { if (el){ const bb = el.getBoundingClientRect(); if (bb.height > 0) tp = Math.max(tp, bb.bottom - rr.top); } }); if (tp > 0 && rr.width > 50) topSvg152 = tp * W / rr.width; } catch(e){} }
  const maxH152 = Math.max(120, maxH - topSvg152);
  /* CAD-400：全画面（置く作業）では、下の選ぶシート（葉＋道具の列）が図面に被る分も
     収まる範囲から引く（シートの上端から画面の下端までを botSvg400 とする）。
     あわせて、置く作業の帯（#putBar261）が図面の上に浮く分も、上の帯の分へ足す
     （topSvg152 は .mtools と #planBar しか見ていないため）。
     シートが閉じている時・通常表示ではどちらも 0 で、従来と完全に同じ計算になる。
     通常表示のシートは #slotM の余白側（末尾ブロック）で合わせる。 */
  let botSvg400 = 0, topSvg400 = 0;
  if (HB.__pageM && Ht && document.body.classList.contains("fsDraw")){
    try {
      const rr400 = $("slotM").getBoundingClientRect();
      let bt400 = 0;
      ["grpSub", "toolCh", "toolCh2", "toolCh3"].forEach(function(id400){
        const el400 = document.getElementById(id400);
        if (el400 && !el400.hidden && el400.getClientRects().length){
          const bb400 = el400.getBoundingClientRect();
          if (bb400.height > 0) bt400 = Math.max(bt400, window.innerHeight - bb400.top);
        }
      });
      if (bt400 > 0 && rr400.width > 50) botSvg400 = bt400 * W / rr400.width;
      const pb400 = document.getElementById("putBar261");
      if (pb400 && !pb400.hidden && pb400.getClientRects().length && rr400.width > 50){
        const bb401 = pb400.getBoundingClientRect();
        if (bb401.height > 0 && bb401.width > 50)
          topSvg400 = Math.max(0, (bb401.bottom - rr400.top) * W / rr400.width - topSvg152 + 8);
      }
    } catch(e){}
  }
  const regH400 = Math.max(120, maxH152 - botSvg400 - topSvg400);
  let s = topSvg152 > 0 ? Math.min((W - pad * 2) / b.w, (regH400 - pad * 2) / b.h, (regH400 - 16) / (b.h + 590)   /* CAD-426: 全長ラベル片側295mm見込み */   /* CAD-425: 630mm→500mm */) : Math.min((W - pad * 2) / b.w, (maxH - pad * 2) / b.h);
  /* CAD-156: 横画面の間取りでは、寸法表示（外形の外へ最大630mm出る）が viewBox の外へ
     はみ出して消えない様、はみ出し込みの収まりでも s を抑える（寸法と文字は欠かさない）。
     横の上限は全画面でも効かせる。縦の上限は通常表示だけ（全画面は上の
     (maxH152 - 16) / (b.h + 1260) が縦のはみ出しを見ている）。
     CAD-213: 横の上限は縦画面でも効かせる。従来は縦画面にこの上限が無く、幅で
     決まる家（例：全長3,868mm では s=0.0745 で 630mm=46.9 単位＞余白36単位）では
     東・西の寸法が viewBox の外へはみ出して消えていた（本人の実機報告
     2026-11-13 22:19「図面の右側が切れている」）。縦の上限は従来通り横画面だけ。 */
  if (HB.__pageM){
    s = Math.min(s, (W - 7) / (b.w + 590));   /* CAD-426: 全長ラベル片側295mm見込み・数字7px */   /* CAD-425: 全長ラベル片側500mm見込み */
    if (HB.__landM128 && !(topSvg152 > 0) && Ht) s = Math.min(s, (Ht - 7) / (b.h + 590));   /* CAD-426 */   /* CAD-425 */
  }
  const H = Ht || b.h * s + pad * 2, ox = (W - b.w * s) / 2 - b.x0 * s, oy = Ht ? topSvg152 + topSvg400 + (regH400 - b.h * s) / 2 - b.y0 * s : pad - b.y0 * s;
  const P = q => [q[0] * s + ox, q[1] * s + oy];
  const sp = p.map(P);
  HB.__planT = {s, ox, oy}; HB.__lbl = []; const lbl316 = [];   /* CAD-316: 寸法の札の材料（反発レイアウト用） */
  let h = `<polygon points="${sp.map(q => q.join(",")).join(" ")}" fill="#EEF4FB" stroke="#2563B0" stroke-width="3" stroke-linejoin="round"/>`;
  h += ((HB.__pageM || HB.__dimShowAll) ? planExtras(P, s) : "") + jointMarks(P);
  /* CAD-646：編集画面では通り芯の符号を最初から描かない。以前は描いてから fs424 が 500ms 間隔で隠していたため、描き直しのたびに下地の符号がチラチラ出ていた（翔伍の指摘）。符号は完成図・図面集の側で従来どおり描く */   /* CAD-345：通り芯の符号（上＝いろは、左＝数字）。壁から50mm外・半径115mm相当で、寸法チェーン（300mm外）との間に20mm空ける */
  S.edges.forEach((e, i) => {
    const a = sp[i], c = sp[(i + 1) % sp.length], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    let nx = (c[1] - a[1]), ny = -(c[0] - a[0]); const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    if (inside([m[0] + nx * 4, m[1] + ny * 4], sp)){ nx = -nx; ny = -ny; }
    if (i === S.house) h += `<line x1="${a[0] + nx * 7}" y1="${a[1] + ny * 7}" x2="${c[0] + nx * 7}" y2="${c[1] + ny * 7}" stroke="#6B5233" stroke-width="10"/><line x1="${a[0] + nx * 7}" y1="${a[1] + ny * 7}" x2="${c[0] + nx * 7}" y2="${c[1] + ny * 7}" stroke="#E9D2A6" stroke-width="10" stroke-dasharray="3 5"/>`;
    if (HB.__pageM) return;
    const act = HB.__edgeSel === i, unk = !e.set && !e.auto;
    const firstUnk = unk && !HB.__nbtut && i === S.edges.findIndex(x => !x.set && !x.auto);
    h += `<line data-edge="${i}" x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="transparent" stroke-width="28" stroke-linecap="round" style="cursor:pointer"/>`;
    if (act) h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#FFC400" stroke-width="9" stroke-linecap="round" opacity=".95" pointer-events="none"/>`;
    if (firstUnk) h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#E8742C" stroke-width="8" stroke-linecap="round" pointer-events="none"><animate attributeName="opacity" values=".15;.7;.15" dur="1.6s" repeatCount="indefinite"/></line>`;
    else if (unk) h += `<line x1="${a[0]}" y1="${a[1]}" x2="${c[0]}" y2="${c[1]}" stroke="#E8742C" stroke-width="5" stroke-linecap="round" opacity=".45" pointer-events="none"/>`;
    /* CAD-316: 札はその場で描かず、材料だけ集める（配置はループの後の反発レイアウトで決める） */
    const shortE = Math.hypot(c[0] - a[0], c[1] - a[1]) < 34;
    const col = e.set ? "#2563B0" : e.auto ? "#8A96A3" : "#E8742C";
    if (shortE){ lbl316.push({i, bx: 1, mx: m[0], my: m[1], ax: m[0] + nx * 12, ay: m[1] + ny * 12, w: 20, h: 20, col}); return; }
    const wb = Math.max(54, dimTxtW319(e.set || e.auto ? fmtD319(e.v) : "？") * 7.5 + 34);   /* CAD-319: 札の数字は単位に連動。幅は全角を2文字分で見積もる */
    lbl316.push({i, bx: 0, mx: m[0], my: m[1], ax: m[0] + nx * (i === S.house ? 30 : 20), ay: m[1] + ny * (i === S.house ? 30 : 20), w: wb + (act ? 16 : 0), h: act ? 28 : 20, wb, col, act, firstUnk, house: i === S.house, txt: e.set ? fmtD319(e.v) : e.auto ? fmtD319(e.v) : "？"});
  });
  /* CAD-316: 札の反発レイアウト。札同士は磁石の反発の様に押し合って離れ、各札は
     自分の辺の中点（ax, ay）へ引き寄せられる。札は辺の数しかないので軽い。
     最後は反発だけの仕上げをして、重なりが残らない様にする。 */
  {
    const PADL316 = 5;
    const sep316 = () => {
      let hit = false;
      for (let p = 0; p < lbl316.length; p++) for (let q = p + 1; q < lbl316.length; q++){
        const A = lbl316[p], B = lbl316[q];
        const dx = B.x - A.x, dy = B.y - A.y;
        const ox = (A.w + B.w) / 2 + PADL316 - Math.abs(dx), oy = (A.h + B.h) / 2 + PADL316 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        hit = true;
        if (ox < oy){ const sg = dx >= 0 ? 1 : -1; A.x -= sg * ox / 2; B.x += sg * ox / 2; }
        else { const sg = dy >= 0 ? 1 : -1; A.y -= sg * oy / 2; B.y += sg * oy / 2; }
      }
      return hit;
    };
    const clamp316 = () => lbl316.forEach(L => {
      L.x = Math.max(L.w / 2 + 2, Math.min(W - L.w / 2 - 2, L.x));
      L.y = Math.max(L.h / 2 + 2, Math.min(H - L.h / 2 - 2, L.y));
    });
    lbl316.forEach(L => { L.x = L.ax; L.y = L.ay; });
    for (let it = 0; it < 60; it++){
      lbl316.forEach(L => { L.x += (L.ax - L.x) * 0.15; L.y += (L.ay - L.y) * 0.15; });
      clamp316();
      let dirty = false;
      for (let k = 0; k < 12 && sep316(); k++) dirty = true;
      clamp316();
      if (!dirty) break;
    }
    for (let k = 0; k < 60 && sep316(); k++) clamp316();
    lbl316.forEach(L => {
      const i = L.i, lx = L.x, ly = L.y;
      (HB.__lbl = HB.__lbl || []).push([lx, ly, L.wb || L.w]);
      h += `<line x1="${L.mx}" y1="${L.my}" x2="${lx}" y2="${ly}" stroke="${L.col}" stroke-width="1.2" stroke-dasharray="3 2" pointer-events="none"/><circle cx="${L.mx}" cy="${L.my}" r="2.6" fill="${L.col}" pointer-events="none"/>`;
      if (L.bx){
        h += `<g data-edge="${i}" style="cursor:pointer"><circle cx="${lx}" cy="${ly}" r="9" fill="${L.col}"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" style="font-size:10px;font-weight:900;fill:#fff">${i + 1}</text></g>`;
        return;
      }
      const wbox = L.w, lx0 = lx - wbox / 2, ph = L.h, fs = L.act ? 17 : 13, cr = L.act ? 11 : 7.5;
      h += `<g data-edge="${i}" style="cursor:pointer"><rect x="${lx0 - 4}" y="${ly - ph / 2 - 5}" width="${wbox + 8}" height="${ph + 10}" fill="transparent"/><rect x="${lx0}" y="${ly - ph / 2}" width="${wbox}" height="${ph}" rx="7" fill="${L.act ? "#FFF3BF" : "#fff"}" stroke="${L.act ? "#FFC400" : L.col}" stroke-width="${L.act ? 3 : 1.6}"/>`
         + `<circle cx="${lx0 + cr + 3}" cy="${ly}" r="${cr}" fill="${L.col}"/><text x="${lx0 + cr + 3}" y="${ly + (L.act ? 5 : 3.6)}" text-anchor="middle" style="font-size:${L.act ? 13 : 10}px;font-weight:900;fill:#fff">${i + 1}</text>`
         + `<text x="${lx0 + 2 * cr + 8 + (wbox - 2 * cr - 12) / 2}" y="${ly + fs * 0.34}" text-anchor="middle" style="font-size:${fs}px;font-weight:900;fill:${L.col}">${L.txt}</text>`
         + (L.house ? `<text x="${lx}" y="${ly - 16}" text-anchor="middle" style="font-size:11px;font-weight:900;fill:#6B5233">母屋側</text>` : "")
         + `</g>`;
      if (L.firstUnk) h += `<circle cx="${lx0 + cr + 3}" cy="${ly}" r="${cr + 5}" fill="none" stroke="#FF7A00" stroke-width="3" pointer-events="none"><animate attributeName="opacity" values="1;.15;1" dur="1s" repeatCount="indefinite"/><animate attributeName="r" values="${cr + 3};${cr + 9};${cr + 3}" dur="1s" repeatCount="indefinite"/></circle>`;
    });
  }
  PV.W = W; PV.H = H; if (PV.cx == null){ PV.cx = W / 2; PV.cy = H / 2; }
  if (HB.__pageM){ const sv = $("plan"); sv.setAttribute("viewBox", `0 0 ${W} ${H}`); if (!sv.style.width) applyPV(); else if (HB.__noStable438 && !$("selBar").hidden){ sv.style.height = ($("slotM").getBoundingClientRect().height * PV.z) + "px"; } else if (HB.__pinH) sv.style.height = (HB.__pinH * PV.z) + "px"; } else applyPV(); $("plan").innerHTML = h + tradeLayer(P, s) + `<g id="planInk" fill="none" stroke="#E8742C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></g>`;
  tidyPlanLabels();
  $("plan").querySelectorAll("[data-edge]").forEach(g => g.addEventListener("click", () => { if (!tool && Date.now() - (HB.__justPlaced || 0) > 600) editEdge(+g.dataset.edge); }));
  const fresh = () => Date.now() - (HB.__justPlaced || 0) < 600;

  drawEdgeList();
  drawToolsUI();
  const u = unknown();
  $("dimStatus").innerHTML = dimErr.length ? `<div class="status ng">${dimErr.join("<br>")}</div>`
    : u ? `<div class="status todo">オレンジの「？」の辺をあと ${u} か所 入れてください。グレーの辺は自動で出ます。</div>`
    : `<div class="status ok">寸法がそろいました。上の「②間取り」を押して、次へ進めます。</div>`;
  const a = areaMM() / 1e6;
  $("areaBox").innerHTML = u || dimErr.length ? "" : `<div><span>床面積</span><b>${fmt(a, 2)}<small>㎡</small></b></div><div><span>坪数</span><b>${fmt(a * 0.3025, 2)}<small>坪</small></b></div><div><span>畳</span><b>${fmt(jo958(a), 1)}<small>畳</small></b></div>`;
  /* CAD-493（決定2・本人の決定 2026-11-21）：階数（平屋／2階建）を④屋根から①描くの後（この画面）の
     床面積・坪数の段のすぐ下へ移した（④の階数は削除。同じ設定を2か所に置かない）。
     外形が決まる（寸法がそろう）までは階数を出さない（床面積・坪数と同じ条件）。
     ボタンは今まで通り data-fls で、押した時の動きも今まで通り：S.floors を書いて保存し、
     drawSec() で屋根画面側（天井高の見出し・2階の天井高）も追随させる。変数・計算は無変更。 */
  const fb493 = $("flBox493");
  if (fb493) fb493.hidden = !!(u || dimErr.length);
  document.querySelectorAll("[data-fls]").forEach(b => { b.setAttribute("aria-pressed", String(+b.dataset.fls === S.floors)); b.onclick = () => { S.floors = +b.dataset.fls; save(); drawSec(); drawPlan(); }; });
  /* --- 後段（内側→外側） --- */
  try { if (HB.__upd46) HB.__upd46(); } catch(e){}   /* 旧 blk46（_dp）後段：案内文・ボタンの説明の更新（実体 upd は blk46 で登録） */
  try { if (HB.__overlay120) HB.__overlay120(); } catch(e){}   /* 旧 blk59（dp0）後段：開放辺・袖壁の線の重ね描き（実体 overlay120 は blk59 で登録） */
  if (HB.__dpPost176) HB.__dpPost176();   /* 旧 blk76（_dp176）後段：選んでいる部屋の輪郭（ピンクの点線。実体は blk76 で登録、try は実体側） */
}
/* CAD-783：斜めの壁を「横に○、縦に○ずれる」で入れる（大工の測り方）。向き（＋−）は今のまま */
function editDiag783(i){
  const e = S.edges[i]; if (!e || e.d !== "A") return;
  const sx = (+e.dx || 0) < 0 ? -1 : 1, sy = (+e.dy || 0) < 0 ? -1 : 1;
  openPad({ title: `${i + 1}　斜めの壁：横のずれ`, sub: "芯々。斜めの壁の両端の、横の差", unit: "mm", value: Math.round(Math.abs(+e.dx || 0)), done: vx => {
    if (vx === null || !(vx > 0)) return;
    setTimeout(() => openPad({ title: `${i + 1}　斜めの壁：縦のずれ`, sub: "芯々。斜めの壁の両端の、縦の差", unit: "mm", value: Math.round(Math.abs(+e.dy || 0)), done: vy => {
      if (vy === null || !(vy > 0)) return;
      pushUndo(); e.dx = sx * vx; e.dy = sy * vy; e.v = Math.round(Math.hypot(vx, vy)); e.set = true; e.usr = true; solve(); save(); drawPlan();
      try { if (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()) ZUMEN.open(); } catch(x){}
      toast(`斜めの壁を 横${fmt(vx)}・縦${fmt(vy)}（長さ ${fmt(e.v)}）にしました`);
    } }), 40);
  } });
}
function editEdge(i){
  const e = S.edges[i];
  HB.__edgeSel = i; drawPlan();
  /* CAD-316: 選んだ辺だけをピンクに点滅させて、どの辺か分かる様にする（次の描き直しで消える一回物） */
  try {
    const pl316 = document.getElementById("plan"), T316 = HB.__planT, pp316 = pts();
    if (pl316 && T316 && pp316[i] && pp316[(i + 1) % pp316.length]){
      const A316 = pp316[i], C316 = pp316[(i + 1) % pp316.length];
      const ln316 = document.createElementNS("http://www.w3.org/2000/svg", "line");
      ln316.setAttribute("id", "edgeBlink316"); ln316.setAttribute("class", "selBlink");
      ln316.setAttribute("x1", A316[0] * T316.s + T316.ox); ln316.setAttribute("y1", A316[1] * T316.s + T316.oy);
      ln316.setAttribute("x2", C316[0] * T316.s + T316.ox); ln316.setAttribute("y2", C316[1] * T316.s + T316.oy);
      ln316.setAttribute("stroke", "#FF00C8"); ln316.setAttribute("stroke-width", "6"); ln316.setAttribute("stroke-linecap", "round"); ln316.setAttribute("pointer-events", "none");
      pl316.appendChild(ln316);
    }
  } catch(e316){}
  HB.__padEdgeUI = true; setTimeout(() => { const pl = document.getElementById("plan"); if (!pl || !HB.__padEdgeUI) return; pl.style.maxHeight = "250px"; pl.style.margin = "0 auto"; const card = pl.parentNode; window.scrollTo(0, window.scrollY + card.getBoundingClientRect().top - 154); }, 60);
  openPad({
    title: `${i + 1}　${wallLabel(i).split(" ")[0]}（${DIRNAME[e.d]}）の長さ`, sub: e.set ? "芯々の寸法を入れてください" : e.auto ? "今は自動で出ています。入れるとこの辺が優先になります。" : `芯々の寸法を入れてください。なぞった長さは、約${fmt(e.v)}mmです`,
    value: e.set ? (e.v || "") : "",
    nav316: {prev: ((i - 1 + S.edges.length) % S.edges.length) + 1, next: ((i + 1) % S.edges.length) + 1, prevI: (i - 1 + S.edges.length) % S.edges.length, nextI: (i + 1) % S.edges.length},   /* CAD-316: 前へ・次へ（行き先の番号） */
    extra: e.d === "A" ? [{label: "横・縦のずれで入れる", fn: () => { closePad(); setTimeout(() => editDiag783(i), 40); }}] : RF() ? [] : [{label: i === S.house ? "母屋側をやめる" : "この辺を母屋側にする", on: i === S.house, fn: () => { pushUndo(); S.house = i === S.house ? -1 : i; save(); drawPlan(); closePad(); }   /* CAD-259 */}],
    done: v => {
      if (v === null){ if (HB.__nbtut) e.set = false; }
      else {
        pushUndo();   /* CAD-259：寸法を変える前に記録（描く／寸法でも戻せるように） */
        if (e.d === "A" && e.v > 0){ const k783 = v / e.v; e.dx = Math.round((+e.dx || 0) * k783 * 10) / 10; e.dy = Math.round((+e.dy || 0) * k783 * 10) / 10; }   /* CAD-783：斜めの壁は向きをそのままに長さだけ */
        e.v = v; e.set = true; e.usr = true;
        /* CAD-317: ここでは帳尻合わせをしない。入れた辺だけを決め、閉合の差は
           solve() が未決定の辺にだけ負わせる。旧仕様は同じ向きの未決定の辺の長さを
           直接書き換え、吸収できない時は usr の辺の set を外して solve() に上書き
           させていたため、対面の数字が勝手に足し引きされて狂い続けた。 */
      }
      solve(); save(); HB.__edgeSel = null; drawPlan();
      if (v !== null && !HB.__padNav316){
        const nx = S.edges.findIndex((x, j) => j !== i && !x.set && !x.auto);
        if (nx >= 0 && HB.__nbtut) setTimeout(() => editEdge(nx), 250);
        else if (!unknown()) toast("寸法がそろいました。上の「②間取り」へ進めます");
      }
    }
  });
  if (HB.__eePost40) HB.__eePost40();
  if (HB.__eePost41) HB.__eePost41(i);
}

/* ---------- ③ 高さ・屋根 ---------- */
const CH = [2200, 2300, 2400, 2500, 2600];
const KS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
function chipRow(el, list, key, unit, after){
  el.innerHTML = list.map(v => `<button data-v="${v}" aria-pressed="${S[key] === v}" type="button">${v}${unit}</button>`).join("") + `<button data-v="other" type="button">${list.includes(S[key]) ? "ほか" : fmt(S[key], 1) + unit}</button>`;
  el.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.v === "other") openPad({title: {k: "勾配（寸）", noki: "軒の出", keraba: "ケラバの出", ch2: "2階の天井高"}[key] || "天井高", unit: key === "k" ? "寸" : "mm", value: S[key], done: v => { if (v !== null){ S[key] = v; save(); after(); } }});
    else { S[key] = +b.dataset.v; save(); after(); }
  }));
}
const SETS = [
  ["dfl", "土台の上から床（FL）まで", "剛床24＋フローリング12なら36（28なら40）"],
  ["fuko", "天井のふところ", "天井から桁の下まで"],
  ["kiso", "基礎の高さ", "GLから土台の下まで"],
  ["keta", "桁のせい", "105×〇〇"],
  ["dosa", "胴差・2階床梁のせい", "2階建の時 105×〇〇"],
  ["hari", "小屋梁のせい", "105×〇〇"],
  ["moya", "母屋・棟木の角", "90角なら90"],
  ["tsuka", "小屋束の角", "90角なら90"],
  ["noki", "軒の出", "桁芯から（水平）"],
  ["keraba", "ケラバの出", "妻側（水平）"],
  ["hariP", "小屋梁の間隔", ""],
  ["moyaP", "母屋の間隔", "水平で"],
  ["taruP", "垂木の間隔", ""]
];
/* CAD-1210（翔伍 12/24「選択できるようにして。手間が増えるからおすすめを標準にして」）：束が立たない母屋の納め方を選ぶ所。
   屋根がゆるくて束の立たない母屋がある家（KOYA985 の need）の時だけ出す。標準＝梁の間に掛ける（何も選ばなければこれ）。立体の小屋組の板（KTO980.koya）と同じ名前・同じ記録 S.moyaOsame */
function osameE1210(v){
  const W = 250, H = 100, yK = 46, tb = x => yK - (x - 30) * 0.07, yB = v === "sage" ? yK + 16 : yK, f1 = n => Math.round(n * 10) / 10;
  let g = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:340px;display:block;margin:8px auto 0" aria-hidden="true">`;
  g += `<polygon points="0,${f1(tb(0) - 7)} ${W},${f1(tb(W) - 7)} ${W},${f1(tb(W))} 0,${f1(tb(0))}" fill="#cdb79a" stroke="#7a5a2a" stroke-width="0.8"/>`;
  g += `<rect x="43" y="${yB}" width="${W - 47}" height="26" fill="#e6c995" stroke="#333" stroke-width="0.9"/><rect x="17" y="${yK}" width="26" height="36" fill="#d9b98a" stroke="#333" stroke-width="0.9"/>`;
  [95, 185].forEach(x => { const t = tb(x), b = t + 20;
    g += `<rect x="${x - 10}" y="${f1(t)}" width="20" height="20" fill="#f4e3c0" stroke="#333" stroke-width="0.9"/>`;
    if (v !== "sage" && b > yB + 0.5) g += `<rect x="${x - 10}" y="${yB}" width="20" height="${f1(b - yB)}" fill="${v === "kaki" ? "#b00020" : "#222"}" opacity="0.85"/>`;
    if (v === "sage" && yB - b > 1.5) g += `<rect x="${x - 5}" y="${f1(b)}" width="10" height="${f1(yB - b)}" fill="#fff" stroke="#333" stroke-width="0.8"/>`; });
  if (v === "sage") g += `<line x1="43" y1="${yK}" x2="${W}" y2="${yK}" stroke="#b00020" stroke-width="0.8" stroke-dasharray="4 3"/><text x="${W - 4}" y="${yK + 11}" text-anchor="end" font-size="9" fill="#b00020">桁の天</text>`;
  g += `<text x="140" y="${yB + 17}" text-anchor="middle" font-size="9.5" fill="#333">${v === "sage" ? "小屋梁（天を下げる）" : "小屋梁"}</text><text x="30" y="${yK + 22}" text-anchor="middle" font-size="9.5" fill="#333">桁</text><text x="95" y="${f1(tb(95) - 11)}" text-anchor="middle" font-size="9" fill="#333">母屋</text><text x="222" y="${f1(tb(222) - 11)}" text-anchor="middle" font-size="9" fill="#7a5a2a">垂木</text>`;
  g += `<text x="${W / 2}" y="${H - 3}" text-anchor="middle" font-size="9.5" fill="${v === "kaki" ? "#b00020" : "#333"}">${v === "sage" ? "母屋は、下げた梁の上にじかに乗る（欠かない）" : v === "kaki" ? "赤い所＝母屋の下を欠く深さ" : "黒い所＝梁の間に掛ける深さ（母屋は欠かない）"}</text>`;
  return g + "</svg>"; }
/* 選ぶ所に出す物（③屋根の詳細設定・新しい屋根の画面 RF805 の両方が使う）：need＝出すか、now＝今の納め方、list＝選ぶ物、pic＝絵、setsu＝ひとこと */
const OSAME_T1210 = "束が立たない母屋の納め方（屋根がゆるい時）";
function osameInfo1210(){
  let K = null; try { K = window.KOYA985 ? KOYA985.calc() : null; } catch(e){ K = null; } if (!K || !K.ok || !K.need || S.mode !== "zo") return null;
  const now = KOYA985.osame(), f = v => fmt(Math.round(v));
  const setsu = now === "sage" ? `小屋梁の天を下げて、母屋を梁の上にじかに乗せます${K.sage > 0 ? `（この家は ${f(K.sage)}mm 下げる）` : ""}。梁が天井に当たる時は、注意が出ます。`
    : now === "kaki" ? "当たる分だけ、母屋の下を欠いて梁に乗せます。深い所（母屋の1/3より深い）は注意が出ます。"
    : "深く当たる母屋は欠かずに、小屋梁の間に掛けます（大入れ蟻掛け）。浅い所は欠いて乗せます。屋根も梁も、高さは変わりません。";
  return {now, setsu, pic: osameE1210(now), list: KOYA985.OSAME.map(([v, n]) => [v, n + (v === "kake" ? "（標準）" : "")])}; }
function osameHtml1210(){
  const I = osameInfo1210(); if (!I) return "";
  return `<div class="sub2">${OSAME_T1210}</div><div class="chips">${I.list.map(([v, n]) => `<button data-mo="${v}" aria-pressed="${I.now === v}" type="button">${n}</button>`).join("")}</div>${I.pic}<p class="hint" style="margin:4px 2px 0">${I.setsu}</p>`; }
function drawSets(){
  $("setList").innerHTML = SETS.map(([k, n, s]) => `<button class="set" data-set="${k}" type="button"><span>${n}${s ? `<small>${s.replace(/〇〇/g, fmt(S[k]))}</small>` : ""}</span><b>${fmt(S[k])}</b></button>`).join("") + `<div class="sub2">母屋・棟木の角（すぐ選ぶ）</div><div class="chips">${[90, 105].map(v => `<button data-mq="moya" data-v="${v}" aria-pressed="${S.moya === v}" type="button">${v}角${v === 105 ? "（標準）" : ""}</button>`).join("")}</div><div class="sub2">小屋束の角（すぐ選ぶ）</div><div class="chips">${[90, 105].map(v => `<button data-mq="tsuka" data-v="${v}" aria-pressed="${S.tsuka === v}" type="button">${v}角${v === 105 ? "（標準）" : ""}</button>`).join("")}</div>` + osameHtml1210();
  $("setList").querySelectorAll("[data-mq]").forEach(b => b.onclick = () => { S[b.dataset.mq] = +b.dataset.v; save(); drawSets(); });
  $("setList").querySelectorAll("[data-mo]").forEach(b => b.onclick = () => { S.moyaOsame = b.dataset.mo; save(); drawSec(); });   /* CAD-1210：drawSec が断面・この一覧を描き直す */
  $("setList").querySelectorAll("[data-set]").forEach(b => b.addEventListener("click", () => {
    const [k, n] = SETS.find(x => x[0] === b.dataset.set);
    openPad({title: n, value: S[k], done: v => { if (v !== null && v >= 0){ S[k] = v; save(); drawSec(); } }});
  }));
}
function roof(){
  const b = bbox(), hs = houseSide();
  let high = S.high === "auto" ? (hs || "U") : S.high;
  let spanY, W, D, nokiA, nokiB, kerA, kerB;
  if (S.roof === "kata"){
    spanY = high === "U" || high === "D";
    const low = {U:"D", D:"U", L:"R", R:"L"}[high];
    nokiA = hs === low ? 0 : S.noki;            // 低い側
    nokiB = hs === high ? 0 : S.noki;           // 高い側
    const sides = spanY ? ["L","R"] : ["U","D"];
    kerA = hs === sides[0] ? 0 : S.keraba; kerB = hs === sides[1] ? 0 : S.keraba;
  } else if (S.roof === "yose"){
    spanY = b.h <= b.w; nokiA = nokiB = kerA = kerB = S.noki;
  } else {
    spanY = S.ridge === "x";
    const eaves = spanY ? ["U","D"] : ["L","R"], sides = spanY ? ["L","R"] : ["U","D"];
    nokiA = hs === eaves[0] ? 0 : S.noki; nokiB = hs === eaves[1] ? 0 : S.noki;
    kerA = hs === sides[0] ? 0 : S.keraba; kerB = hs === sides[1] ? 0 : S.keraba;
  }
  W = spanY ? b.h : b.w; D = spanY ? b.w : b.h;
  const t = S.k / 10, n = Math.sqrt(1 + t * t);
  const mune = S.roof === "mune";
  let mp = W / 2, step = 0;
  if (mune){ mp = (W - S.muneStep / t) / 2; if (mp < W * 0.25) mp = W * 0.25; step = (W - 2 * mp) * t; }
  const two = S.floors === 2 && S.mode !== "rf";
  const Lc = S.dfl + S.ch + S.fuko;              // 1階の柱（土台天〜桁・胴差の下）
  const Lc2 = two ? 40 + S.ch2 + (S.fuko2 != null ? +S.fuko2 : S.fuko) : 0;     // 2階の柱（胴差天〜桁下）。CAD-459：図面の階高から2階の懐（S.fuko2）を別に持てる
  const Hd = two ? Lc + S.dosa : 0;              // 胴差天
  const Hk = two ? Hd + Lc2 + S.keta : Lc + S.keta; // 桁天（土台天から）
  // 母屋の位置
  /* CAD-1209（翔伍 12/24「通り芯にあわせる」）：片流れ・切妻・棟違いの母屋は、通り芯（外形の上・左の端から moyaP ごとの格子）に合わせる。KOYA985 と同じ決まり。
     x＝A の側（片流れは低い側、切妻・棟違いは上・左の側）の軒の桁からの距離。A が下・右の側の時は、格子は反対の端から数えた所になる（確認の家：梁間 7,735 → 455・1,365…）。
     桁に近すぎる所（150 より近い）・棟のすぐ横（200 より近い）には置かない。寄棟は、母屋を同じ高さで四角く回すので今まで通り（軒から moyaP ごと） */
  const ms = [], mP1209 = +S.moyaP > 0 ? +S.moyaP : 910;
  const grid1209 = aAtMax => { let g0 = aAtMax ? ((W % mP1209) + mP1209) % mP1209 : 0; if (g0 < 1 || mP1209 - g0 < 1) g0 = 0; const a = []; for (let x = g0 > 0 ? g0 : mP1209; x < W - 1; x += mP1209) if (x >= 150) a.push(x); return a; };
  if (S.roof === "kata"){
    grid1209(high === "U" || high === "L").forEach(x => { if (W - x > 200) ms.push({x, top: false}); });
    ms.push({x: W, top: true});
  } else if (mune){
    grid1209(false).forEach(x => { if (x < mp - 200) ms.push({x, top: false, side: "A"}); else if (x > mp + 200 && W - x >= 150) ms.push({x, top: false, side: "B"}); });
    ms.push({x: mp, top: true, side: "A"});
    ms.push({x: mp, top: true, side: "B"});
    ms.sort((a, c) => a.x - c.x);
  } else if (S.roof !== "yose"){
    const half = W / 2;
    grid1209(false).forEach(x => { if (Math.abs(x - half) > 200 && W - x >= 150) ms.push({x, top: false}); });
    ms.push({x: half, top: true});
    ms.sort((a, c) => a.x - c.x);
  } else {
    const half = W / 2;
    for (let x = S.moyaP; x < half - 1; x += S.moyaP){ ms.push({x, top: false}); ms.push({x: W - x, top: false}); }
    ms.push({x: half, top: true});
    ms.sort((a, c) => a.x - c.x);
  }
  ms.forEach(m => { const rise = (S.roof === "kata" ? m.x : mune ? (m.side === "A" ? m.x : W - m.x) : Math.min(m.x, W - m.x)) * t; m.rise = rise; m.L = rise - S.moya; });
  const topRise = (S.roof === "kata" ? W : mune ? W - mp : W / 2) * t;
  /* CAD-446：入母屋＝寄棟（S.roof "yose"）＋S.iri446。ia＝壁の線から妻（三角の壁）までの水平距離。下は寄棟、ia より上は切妻 */
  const iri = S.roof === "yose" && !!S.iri446 && W > 1200, ia = iri ? Math.round(Math.max(300, Math.min(W / 2 - 300, W / 2 * (+S.iriR || 0.5)))) : 0;
  return {b, hs, high, spanY, W, D, nokiA, nokiB, kerA, kerB, t, n, Lc, Lc2, Hd, two, Hk, ms, topRise, mune, mp, step, iri, ia};
}
function drawDir(){
  const hs = houseSide();
  if (S.roof === "kata"){
    const cur = S.high === "auto" ? (hs || "U") : S.high;
    const nm = {U:"上", R:"右", D:"下", L:"左"};
    $("dirBox").innerHTML = `<h2>高い側（図面の向き）</h2><div class="seg" id="hiSeg">${["U","R","D","L"].map(d => `<button data-hi="${d}" aria-pressed="${cur === d}" type="button">${nm[d]}${hs === d ? "<br><small>母屋側</small>" : ""}</button>`).join("")}</div>`;
    $("dirBox").querySelectorAll("[data-hi]").forEach(b => b.addEventListener("click", () => { S.high = b.dataset.hi; save(); drawSec(); }));
    $("dirBox").innerHTML += `<h2>三方パラペット</h2><div class="seg"><button data-pp="0" aria-pressed="${!S.parapet}" type="button">なし</button><button data-pp="1" aria-pressed="${!!S.parapet}" type="button">あり（下側だけ開ける）</button></div>${S.parapet ? `<div class="sub2">天端までの高さ（桁の天端から）</div><div class="chips">${[1200, 1350, 1500, 1800].map(v => `<button data-ph="${v}" aria-pressed="${(S.paraH || 1350) === v}" type="button">${v}mm</button>`).join("")}</div><p class="hint">パラペットの分は、屋根の高い所より低くならないよう自動で調整します。拾うのは桁から上だけです。</p>` : ""}`;
    $("dirBox").querySelectorAll("[data-pp]").forEach(b => b.onclick = () => { S.parapet = b.dataset.pp === "1"; save(); drawSec(); });
    $("dirBox").querySelectorAll("[data-ph]").forEach(b => b.onclick = () => { S.paraH = +b.dataset.ph; save(); drawSec(); });
  } else if (S.roof === "mune"){
    const ST = [300, 450, 600, 900, 1200];
    $("dirBox").innerHTML = `<h2>棟の向き（図面の向き）</h2><div class="seg"><button data-rd="x" aria-pressed="${S.ridge === "x"}" type="button">横（←→）</button><button data-rd="y" aria-pressed="${S.ridge === "y"}" type="button">縦（↑↓）</button></div><h2>棟の段差</h2><div class="chips">${ST.map(v => `<button data-ms="${v}" aria-pressed="${S.muneStep === v}" type="button">${v}</button>`).join("")}</div><p class="hint" style="margin-top:0">段差から棟の位置を自動で決めます（${S.ridge === "x" ? "上" : "左"}側が低い屋根）。</p>`
      + (() => { const mw = S.muneWin || {}, MW = muneWin412(), n0 = +mw.n || 0, w0 = +mw.w || 1690;   /* CAD-412：段差の高窓 */
        return `<h2>段差の高窓</h2><div class="chips">${[0, 1, 2, 3, 4].map(v => `<button data-mwn="${v}" aria-pressed="${n0 === v}" type="button">${v ? v + "か所" : "なし"}</button>`).join("")}</div>`
          + (n0 ? `<div class="chips">${[[780, "幅 780"], [1235, "幅 1,235"], [1690, "幅 1,690"]].map(o => `<button data-mww="${o[0]}" aria-pressed="${w0 === o[0]}" type="button">${o[1]}</button>`).join("")}</div>` : "")
          + `<div style="font-size:13px;color:#444;margin:4px 0 8px">実際の段差 ${fmt(Math.round(roof().step))}${Math.round(roof().step) < (S.muneStep || 600) - 1 ? `（勾配${fmt(S.k, 1)}寸では、選んだ段差${fmt(S.muneStep)}まで上がりません。勾配を上げると段差が大きくなります）` : ""}。${n0 ? (MW.tooLow ? "段差が低くて高窓が入りません（段差450以上が目安）。" : `高窓：FIX窓 幅${fmt(MW.w)}×高さ${fmt(MW.h)}×${MW.n}か所（高さは段差から自動）${MW.cut ? `。壁の長さで入るのは${MW.n}か所までです` : ""}。`) : "段差の壁に明かり取りの窓を付けられます。"}</div>`; })();
    $("dirBox").querySelectorAll("[data-rd]").forEach(b => b.addEventListener("click", () => { S.ridge = b.dataset.rd; save(); drawSec(); }));
    $("dirBox").querySelectorAll("[data-ms]").forEach(b => b.addEventListener("click", () => { S.muneStep = +b.dataset.ms; save(); drawSec(); }));
    $("dirBox").querySelectorAll("[data-mwn]").forEach(b => b.addEventListener("click", () => { S.muneWin = Object.assign({w: 1690}, S.muneWin || {}, {n: +b.dataset.mwn}); save(); drawSec(); }));
    $("dirBox").querySelectorAll("[data-mww]").forEach(b => b.addEventListener("click", () => { S.muneWin = Object.assign({n: 1}, S.muneWin || {}, {w: +b.dataset.mww}); save(); drawSec(); }));
  } else if (S.roof === "yose"){
    if (S.iri446){ const rr = +S.iriR || 0.5, Ri = roof();   /* CAD-446：入母屋の妻の大きさ */
      $("dirBox").innerHTML = `<h2>妻（三角の壁）の大きさ</h2><div class="seg">${[[0.67, "小さい"], [0.5, "ふつう"], [0.34, "大きい"]].map(o => `<button data-irr="${o[0]}" aria-pressed="${Math.abs(rr - o[0]) < 0.02}" type="button">${o[1]}</button>`).join("")}</div><p class="hint" style="margin-top:0">下は寄棟、上は切妻。棟は長手方向に自動。妻は壁の線から ${fmt(Ri.ia)} 内側（三角の幅 ${fmt(Ri.W - 2 * Ri.ia)}）。</p>`;
      $("dirBox").querySelectorAll("[data-irr]").forEach(b => b.onclick = () => { S.iriR = +b.dataset.irr; save(); drawSec(); }); }
    else $("dirBox").innerHTML = `<p class="hint">寄棟は、棟を長手方向に自動で配置します。四方とも軒の出になります。</p>`;
  } else {
    $("dirBox").innerHTML = `<h2>棟の向き（図面の向き）</h2><div class="seg"><button data-rd="x" aria-pressed="${S.ridge === "x"}" type="button">横（←→）</button><button data-rd="y" aria-pressed="${S.ridge === "y"}" type="button">縦（↑↓）</button></div>`;
    $("dirBox").querySelectorAll("[data-rd]").forEach(b => b.addEventListener("click", () => { S.ridge = b.dataset.rd; save(); drawSec(); }));
  }
}
function drawSec(){
  document.querySelectorAll("[data-fls]").forEach(b => { b.setAttribute("aria-pressed", String(+b.dataset.fls === S.floors)); b.onclick = () => { S.floors = +b.dataset.fls; save(); drawSec(); }; });
  $("chH").textContent = S.floors === 2 ? "1階の天井高" : (RF() ? "天井の高さ（全体）" : "天井高");
  $("ch2Box").hidden = S.floors !== 2;
  chipRow($("chCh"), CH, "ch", "", drawSec);
  if (S.floors === 2) chipRow($("ch2Ch"), CH, "ch2", "", drawSec);
  chipRow($("kCh"), KS, "k", "寸", drawSec);
  chipRow($("nokiCh"), [0, 300, 450, 600, 750, 900], "noki", "", drawSec);
  $("kerBox").hidden = S.roof === "yose";
  chipRow($("kerCh"), [0, 150, 300, 450, 600], "keraba", "", drawSec);
  document.querySelectorAll("[data-roof]").forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.roof === S.roof && !(S.riku412 && S.roof === "kata") && !(S.iri446 && S.roof === "yose"))); b.onclick = () => { S.roof = b.dataset.roof; S.riku412 = false; S.iri446 = false; save(); drawSec(); }; });
  document.querySelectorAll("[data-iri446]").forEach(b => { b.setAttribute("aria-pressed", String(!!(S.iri446 && S.roof === "yose"))); b.onclick = () => { S.roof = "yose"; S.iri446 = true; S.riku412 = false; save(); drawSec(); }; });   /* CAD-446 */
  /* CAD-412：陸屋根＝片流れの0.5寸（5/100）＋三方パラペット＋金属防水の仕組みで見積・図面を出す（呼び方だけ陸屋根） */
  document.querySelectorAll("[data-rk412]").forEach(b => { b.setAttribute("aria-pressed", String(!!(S.riku412 && S.roof === "kata"))); b.onclick = () => { S.roof = "kata"; S.riku412 = true; S.iri446 = false; S.parapet = true; S.k = 0.5; S.roofW = "light"; save(); drawSec(); }; });
  drawDir(); drawSets(); drawGeya();
  if (RF()){
    $("ch2Box").hidden = true; $("chH").textContent = (typeof RF === "function" && RF()) ? "天井の高さ（全体）" : "天井高";
    if (unknown() || dimErr.length){ $("rfRes").innerHTML = `<div class="warn">先に「描く」で寸法を入れてください。</div>`; return; }
    const a = areaMM() / 1e6, per = S.edges.reduce((x, e) => x + e.v, 0);
    $("rfRes").innerHTML = `<div class="res"><div class="grid"><div><span>床・天井</span><b>${fmt(a, 2)}<small>㎡</small></b></div><div><span>坪数</span><b>${fmt(a * 0.3025, 2)}<small>坪</small></b></div><div><span>壁（窓・ドア込み）</span><b>${fmt(per * S.ch / 1e6, 1)}<small>㎡</small></b></div><div><span>まわりの長さ</span><b>${fmt(per / 1000, 2)}<small>m</small></b></div></div></div>`;
    return;
  }
  $("rfRes").innerHTML = "";
  if (unknown() || dimErr.length){ $("sec").setAttribute("viewBox", "0 0 360 300"); $("sec").innerHTML = `<text x="180" y="150" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#9A4A12">先に②で寸法を入れてください</text>`; $("secRes").innerHTML = ""; return; }
  const R = roof(), {W, t, Lc, Lc2, Hd, two, Hk, ms, topRise, nokiA, nokiB} = R;
  const kata = S.roof === "kata";
  /* CAD-452（2026-11-21・本人の実機指摘「スクロールで見るとこちいさすぎる」）：屋根画面の断面図が
     カード（fs420stage）の中で小さく出る直し。原因は、絵の幅の予算（スパン250＋左ラベル帯95＋右15
     ＝viewBox幅360固定）に対してカードが縦長で、meet フィットの倍率が幅で決まり、絵がカードの
     高さの3〜5割しか使えていなかった事。当て方だけを変えた：左ラベル帯 95→74、桁天・胴差天ラベルの
     柱からの間隔 34→8、viewBox幅は固定360でなく絵の右端＋10に合わせる。形・寸法の値・部材・計算・
     設定の並びは一切変えていない。 */
  const zGL = -105 - S.kiso, zTop = Hk + topRise + 60 * R.n + 40;
  const xL = -nokiA - 150, xR = W + (kata ? nokiB : nokiB) + 150;
  const s = Math.min(248 / (xR - xL), 420 / (zTop - zGL)), mL = 74, mT = 40;
  const X = x => mL + (x - xL) * s, Y = z => mT + (zTop - z) * s;
  const Hpx = mT + (zTop - zGL) * s + 30, Wpx = Math.ceil(X(xR)) + 10;
  const rect = (x0, z0, x1, z1, fill, st = "#A87C4C") => `<rect x="${X(Math.min(x0, x1))}" y="${Y(Math.max(z0, z1))}" width="${Math.abs(x1 - x0) * s}" height="${Math.abs(z1 - z0) * s}" fill="${fill}" stroke="${st}" stroke-width="1"/>`;
  let h = "";
  h += `<defs><pattern id="secWoodH351" width="90" height="26" patternUnits="userSpaceOnUse"><rect width="90" height="26" fill="#D9A862"/><path d="M0 5H90M0 12H90M0 19H90M0 24H90" stroke="#BE8A48" stroke-width="1" opacity=".5"/><path d="M0 8.5H90M0 15.5H90M0 22H90" stroke="#EBCB96" stroke-width="1" opacity=".55"/><ellipse cx="28" cy="12" rx="4.6" ry="2.1" fill="none" stroke="#96692F" stroke-width="1" opacity=".65"/><ellipse cx="28" cy="12" rx="2" ry=".9" fill="none" stroke="#96692F" stroke-width=".8" opacity=".65"/><ellipse cx="66" cy="6" rx="3.4" ry="1.5" fill="none" stroke="#96692F" stroke-width="1" opacity=".5"/></pattern><pattern id="secWoodV351" width="26" height="90" patternUnits="userSpaceOnUse"><rect width="26" height="90" fill="#E0B57A"/><path d="M5 0V90M12 0V90M19 0V90M24 0V90" stroke="#C79A58" stroke-width="1" opacity=".5"/><path d="M8.5 0V90M15.5 0V90M22 0V90" stroke="#F0D3A0" stroke-width="1" opacity=".55"/><ellipse cx="12" cy="30" rx="2.1" ry="4.6" fill="none" stroke="#96692F" stroke-width="1" opacity=".6"/><ellipse cx="7" cy="66" rx="1.5" ry="3.4" fill="none" stroke="#96692F" stroke-width="1" opacity=".5"/></pattern><pattern id="secWoodL351" width="26" height="90" patternUnits="userSpaceOnUse"><rect width="26" height="90" fill="#EAC88F"/><path d="M5 0V90M12 0V90M19 0V90M24 0V90" stroke="#D3AB6C" stroke-width="1" opacity=".5"/><path d="M8.5 0V90M15.5 0V90M22 0V90" stroke="#F6E2B8" stroke-width="1" opacity=".55"/><ellipse cx="12" cy="34" rx="2.1" ry="4.6" fill="none" stroke="#A5763C" stroke-width="1" opacity=".55"/></pattern><pattern id="secWoodHD351" width="90" height="26" patternUnits="userSpaceOnUse"><rect width="90" height="26" fill="#C99047"/><path d="M0 5H90M0 12H90M0 19H90M0 24H90" stroke="#A9763A" stroke-width="1" opacity=".55"/><path d="M0 8.5H90M0 15.5H90M0 22H90" stroke="#E3B878" stroke-width="1" opacity=".5"/><ellipse cx="34" cy="13" rx="4.6" ry="2.1" fill="none" stroke="#7E5525" stroke-width="1" opacity=".65"/><ellipse cx="70" cy="7" rx="3.4" ry="1.5" fill="none" stroke="#7E5525" stroke-width="1" opacity=".5"/></pattern></defs>`;  /* CAD-351：断面図の木目パターン（候補1の見た目が基準） */
  // GL・基礎・土台・柱・桁
  h += `<line x1="0" y1="${Y(zGL)}" x2="${Wpx}" y2="${Y(zGL)}" stroke="#8A96A3" stroke-width="2"/><text x="6" y="${Y(zGL) + 16}" style="font-size:12px;font-weight:700;fill:#5B6673">GL</text>`;
  [0, W].forEach(x => {
    h += rect(x - 75, zGL, x + 75, -105, "#D7DCE2", "#9AA5B1");
    h += rect(x - 52.5, -105, x + 52.5, 0, "url(#secWoodH351)");
    h += rect(x - 52.5, 0, x + 52.5, Lc, "url(#secWoodV351)");
    if (two){ h += rect(x - 52.5, Lc, x + 52.5, Hd, "url(#secWoodH351)"); h += rect(x - 52.5, Hd, x + 52.5, Hd + Lc2, "url(#secWoodV351)"); }
    h += rect(x - 52.5, Hk - S.keta, x + 52.5, Hk, "url(#secWoodH351)");
  });
  if (two){
    h += rect(0, Hd - S.dosa, W, Hd, "url(#secWoodH351)");
    const f2 = Hd + 40, cx2 = X(W / 2);
    h += `<line x1="${X(0)}" y1="${Y(f2)}" x2="${X(W)}" y2="${Y(f2)}" stroke="#2563B0" stroke-width="1.5" stroke-dasharray="6 4"/><line x1="${X(0)}" y1="${Y(f2 + S.ch2)}" x2="${X(W)}" y2="${Y(f2 + S.ch2)}" stroke="#2563B0" stroke-width="1.5" stroke-dasharray="6 4"/>`;
    h += `<line x1="${cx2}" y1="${Y(f2) - 2}" x2="${cx2}" y2="${Y(f2 + S.ch2) + 2}" stroke="#2563B0" stroke-width="1.5"/><path d="M${cx2} ${Y(f2 + S.ch2)} l-4 7 h8z M${cx2} ${Y(f2)} l-4 -7 h8z" fill="#2563B0"/>`;
    h += `<text x="${cx2 + 6}" y="${(Y(f2) + Y(f2 + S.ch2)) / 2 + 5}" class="halo" style="font-size:13px;font-weight:900;fill:#2563B0">2階 天井高 ${fmt(S.ch2)}</text>`;
    const lx2 = X(0) - 10;
    h += `<text x="${lx2}" y="${Y(Hd + Lc2 / 2)}" transform="rotate(-90 ${lx2} ${Y(Hd + Lc2 / 2)})" text-anchor="middle" class="halo" style="font-size:13px;font-weight:900;fill:#18202A">2階柱 ${fmt(Lc2)}</text>`;
    h += `<text x="${X(0) - 8}" y="${Y(Hd) + 4}" text-anchor="end" class="halo" style="font-size:12px;font-weight:900;fill:#18202A">胴差天 ${fmt(Hd)}</text>`;
  }
  h += rect(0, Hk - S.hari, W, Hk, "url(#secWoodH351)");
  // 床・天井
  h += `<line x1="${X(0)}" y1="${Y(S.dfl)}" x2="${X(W)}" y2="${Y(S.dfl)}" stroke="#2563B0" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  h += `<line x1="${X(0)}" y1="${Y(S.dfl + S.ch)}" x2="${X(W)}" y2="${Y(S.dfl + S.ch)}" stroke="#2563B0" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  const cx = X(W / 2);
  h += `<line x1="${cx}" y1="${Y(S.dfl) - 2}" x2="${cx}" y2="${Y(S.dfl + S.ch) + 2}" stroke="#2563B0" stroke-width="1.5"/><path d="M${cx} ${Y(S.dfl + S.ch)} l-4 7 h8z M${cx} ${Y(S.dfl)} l-4 -7 h8z" fill="#2563B0"/>`;
  h += `<text x="${cx + 6}" y="${(Y(S.dfl) + Y(S.dfl + S.ch)) / 2 + 5}" class="halo" style="font-size:14px;font-weight:900;fill:#2563B0">天井高 ${fmt(S.ch)}</text>`;
  // 束・母屋
  ms.forEach(m => {
    if (m.L > 0) h += rect(m.x - S.tsuka / 2, Hk, m.x + S.tsuka / 2, Hk + m.L, "url(#secWoodL351)");
    h += rect(m.x - S.moya / 2, Hk + m.rise - S.moya, m.x + S.moya / 2, Hk + m.rise, m.top ? "url(#secWoodHD351)" : "url(#secWoodH351)");
  });
  // 接合部の金物の点（CAD-351：候補1と同じ小さな青グレーの丸）
  const dot351 = (px, py) => `<circle cx="${px}" cy="${py}" r="1.7" fill="#5C6B78" stroke="#39434D" stroke-width=".6"/>`;
  [0, W].forEach(x => { h += dot351(X(x), Y(Hk - S.keta / 2)); if (two) h += dot351(X(x), Y(Hd - S.dosa / 2)); });
  ms.forEach(m => { if (m.L > 0) h += dot351(X(m.x), Y(Hk) - 3.5); });
  // 垂木
  const th = 60 * R.n;
  const a0 = -nokiA, a1 = W + nokiB;
  const lines = kata ? [[[a0, Hk + a0 * t], [a1, Hk + a1 * t]]] : R.mune ? [[[a0, Hk + a0 * t], [R.mp, Hk + R.mp * t]], [[R.mp, Hk + (W - R.mp) * t], [a1, Hk + (W - a1) * t]]] : [[[a0, Hk + a0 * t], [W / 2, Hk + W / 2 * t], [a1, Hk + (W - a1) * t]]];
  lines.forEach(line => { const up = line.map(([x, zz]) => [X(x), Y(zz + th)]), dn = line.map(([x, zz]) => [X(x), Y(zz)]).reverse(); h += `<polygon points="${up.concat(dn).map(q => q.join(",")).join(" ")}" fill="url(#secWoodH351)" stroke="#A87C4C" stroke-width=".8"/>`; const rp = up.map(q => [q[0], q[1] - 4.6]); h += `<polygon points="${rp.concat(up.slice().reverse()).map(q => q.join(",")).join(" ")}" fill="#32383F"/><polyline points="${rp.map(q => q.join(",")).join(" ")}" fill="none" stroke="#5D6771" stroke-width=".9"/>`; });
  if (R.mune) h += rect(R.mp - 15, Hk + R.mp * t + th, R.mp + 15, Hk + (W - R.mp) * t + th, "#A7B0B9", "#67727C") + `<text x="${X(R.mp) - 8}" y="${Y(Hk + R.mp * t + th + R.step / 2)}" text-anchor="end" class="halo" style="font-size:12px;font-weight:900;fill:#5B6673">段差 ${fmt(R.step)}${muneWin412().n ? `・高窓${muneWin412().n}` : ""}</text>`;
  // ラベル：束の長さ
  const shown = ms;
  /* CAD-360：束の間隔が狭い所（片流れの高側の端など）で数字同士が重なる時は、
     重なる時だけ侵入の小さい軸方向へ半分ずつ離す。重ならない時は従来と完全に
     同じ位置・同じ文字列。数字そのもの・出す束の範囲は変えない。 */
  /* CAD-1210：30 より短い束は立てない（CAD-1209 の決まり。前はここだけ「9」などと出ていた）。納め方「小屋梁を下げる」の時は、下げた梁の上の束の長さ（壁の上＝いちばん高い側はそのまま） */
  let sg1210 = 0; try { const K1210 = (window.KOYA985 && S.mode === "zo") ? KOYA985.calc() : null; sg1210 = (K1210 && K1210.ok && +K1210.sage) || 0; } catch(e){ sg1210 = 0; }
  const sLabs = shown.map(m => {
    const Le1210 = m.top ? m.L : m.L + sg1210, fs2 = m.L > 300 ? 13 : 11, lab = Le1210 >= 30 ? fmt(Le1210) : "束なし";
    let len = 0; for (const ch of lab) len += ch >= "0" && ch <= "9" ? fs2 * 0.58 : ch === "," ? fs2 * 0.3 : fs2;
    return { tx: X(m.x), ty: Y(Hk + Math.max(m.L, 0) / 2), fs: fs2, lab, w: fs2 + 6, h: len + 6 };
  });
  for (let pass = 0; pass < 40; pass++){
    let moved = false;
    for (let i = 0; i < sLabs.length; i++) for (let j = i + 1; j < sLabs.length; j++){
      const A = sLabs[i], B = sLabs[j], dx = B.tx - A.tx, dy = B.ty - A.ty;
      const px = (A.w + B.w) / 2 + 2 - Math.abs(dx), py = (A.h + B.h) / 2 + 2 - Math.abs(dy);
      if (px > 0 && py > 0){
        if (px <= py){ const sh = px / 2 * (dx >= 0 ? 1 : -1); A.tx -= sh; B.tx += sh; }
        else { const sh = py / 2 * (dy >= 0 ? 1 : -1); A.ty -= sh; B.ty += sh; }
        moved = true;
      }
    }
    if (!moved) break;
  }
  sLabs.forEach(o => {
    h += `<text x="${o.tx}" y="${o.ty}" transform="rotate(-90 ${o.tx} ${o.ty})" text-anchor="middle" dy="5" class="halo" style="font-size:${o.fs}px;font-weight:900;fill:#6B5233">${o.lab}</text>`;
  });
  // 柱・桁の高さラベル
  const lx = X(0) - 10;
  h += `<text x="${lx}" y="${Y(Lc / 2)}" transform="rotate(-90 ${lx} ${Y(Lc / 2)})" text-anchor="middle" class="halo" style="font-size:13px;font-weight:900;fill:#18202A">${two ? "1階柱" : "柱"} ${fmt(Lc)}</text>`;
  h += `<text x="${X(0) - 8}" y="${Y(Hk) + 4}" text-anchor="end" class="halo" style="font-size:13px;font-weight:900;fill:#18202A">桁天 ${fmt(Hk)}</text>`;
  if(nokiA>0){
    const left=X(-nokiA),right=X(0),yy=Y(Hk-nokiA*t)+14;
    h+=`<path d="M ${left} ${yy-4}v8m0 -4H${right}m0 -4v8" fill="none" stroke="#245d90"/><text x="${left}" y="${yy+14}" class="halo" style="font-size:10px;fill:#245d90">軒の出 ${fmt(nokiA)} mm</text>`;
  }
  h+=`<text x="${Wpx-6}" y="18" text-anchor="end" class="halo" style="font-size:12px;fill:#245d90">勾配 ${fmt(S.k,1)}寸</text>`;
  const topX = kata ? W : R.mune ? R.mp : W / 2, topZ = Hk + topRise;
  h += `<text x="${Math.min(X(topX) + 30, Wpx - 5)}" y="${Y(topZ + th) - 8}" text-anchor="end" class="halo" style="font-size:13px;font-weight:900;fill:#2F353C">${kata ? "上の母屋天" : "棟木天"} ${fmt(topZ)}</text>`;
  h += `<text x="6" y="18" style="font-size:12px;font-weight:700;fill:#5B6673">断面（高さは土台の上から・mm）</text>`;
  $("sec").setAttribute("viewBox", `0 0 ${Wpx} ${Hpx}`); $("sec").innerHTML = h;
  const tsk = (kata || R.mune ? ms : ms.filter(m => m.x <= W / 2 + 1)).map(m => m.L > 0 ? fmt(m.L) : "なし").join(" ／ ");
  $("secRes").innerHTML = `<div class="res"><div class="grid">
    <div><span>${two ? "1階の柱（土台天〜胴差下）" : "柱の長さ（土台天〜桁下）"}</span><b>${fmt(Lc)}<small>mm</small></b></div>
    ${two ? `<div><span>2階の柱（胴差天〜桁下）</span><b>${fmt(Lc2)}<small>mm</small></b></div><div><span>通し柱（ほぞ別）</span><b>${fmt(Lc + S.dosa + Lc2)}<small>mm</small></b></div>` : ""}
    <div><span>桁の天端（土台天から）</span><b>${fmt(Hk)}<small>mm</small></b></div>
    <div><span>${kata ? "一番高い母屋の天" : "棟木の天"}</span><b>${fmt(Hk + topRise)}<small>mm</small></b></div>
    <div><span>GLから一番高い所</span><b>${fmt(Hk + topRise + th + 105 + S.kiso)}<small>mm</small></b></div>
  </div><p>小屋束の長さ（${kata ? "低い側から" : "軒から棟へ"}）：<b>${tsk}</b>　※ほぞ別</p>
  <p>小屋梁 105×${fmt(S.hari)}・スパン ${fmt(W)}　勾配 ${fmt(S.k, 1)}寸　${(S.riku412 && S.roof === "kata") ? "陸屋根（勾配5/100・パラペット）" : {kata: "片流れ", kiri: "切妻", yose: (S.iri446 ? "入母屋" : "寄棟"), mune: "切妻（棟違い・招き）"}[S.roof]}${R.mune ? `・棟の位置 ${fmt(R.mp)}（段差 ${fmt(R.step)}）` : ""}${geyaInfo(R)}${S.roof === "yose" ? `・隅木 ${fmt((W / 2 + S.noki) * Math.sqrt(2 + t * t))}（√${fmt(2 + t * t, 4)}）` : ""}${R.b && !isRect() ? "　※L字は外まわりの四角で屋根を計算" : ""}</p></div>`;
}


/* ---------- 下屋 ---------- */
const SIDE_NM = {U: "上", R: "右", D: "下", L: "左"};
function geyaDim(g, R){
  const b = R.b, full = (g.side === "U" || g.side === "D") ? b.w : b.h, L = g.len > 0 ? Math.min(g.len, full) : full;
  const t2 = (g.k || 3) / 10;
  return {g, side: g.side, nm: SIDE_NM[g.side], L, d: g.d, k: g.k || 3, t2, n2: Math.sqrt(1 + t2 * t2), H1: 105 + R.Lc + S.keta, attach: R.Lc + S.keta + g.d * t2};
}
function geyaInfo(R){
  if (!(S.mode === "zo" && R.two && S.geya && S.geya.length)) return "";
  return S.geya.map(g => { const G = geyaDim(g, R), warn = G.attach > R.Hd + 40 + 800 ? "（2階の窓に近い・要確認）" : ""; return `<br>下屋（${G.nm}側）：出幅 ${fmt(G.d)}・長さ ${fmt(G.L)}・${fmt(G.k, 1)}寸、2階壁への取り付き 土台天から ${fmt(G.attach)}${warn}`; }).join("");
}
function drawGeya(){
  const on = S.mode === "zo" && S.floors === 2;
  $("geyaBox").hidden = !on; if (!on) return;
  S.geya = S.geya || [];
  $("geyaList").innerHTML = S.geya.map((g, i) => `<div class="ex"><div class="hd"><span>下屋 ${i + 1}</span><button data-gd="${i}" type="button" aria-label="消す">×</button></div>
    <div class="seg">${["U", "R", "D", "L"].map(sd => `<button data-gs="${i}" data-v="${sd}" aria-pressed="${g.side === sd}" type="button">${SIDE_NM[sd]}側</button>`).join("")}</div>
    <div class="fs"><button data-gf="${i}" data-k="d" type="button">${fmt(g.d)}<small>出幅</small></button><button data-gf="${i}" data-k="len" type="button">${g.len > 0 ? fmt(g.len) : "全長"}<small>長さ</small></button><button data-gf="${i}" data-k="k" type="button">${fmt(g.k, 1)}寸<small>勾配</small></button></div></div>`).join("");
  $("geyaList").querySelectorAll("[data-gd]").forEach(b => b.onclick = () => { S.geya.splice(+b.dataset.gd, 1); save(); drawSec(); });
  $("geyaList").querySelectorAll("[data-gs]").forEach(b => b.onclick = () => { S.geya[+b.dataset.gs].side = b.dataset.v; save(); drawSec(); });
  $("geyaList").querySelectorAll("[data-gf]").forEach(b => b.onclick = () => { const g = S.geya[+b.dataset.gf], k = b.dataset.k; openPad({title: {d: "下屋の出幅", len: "下屋の長さ（空で全長）", k: "下屋の勾配"}[k], unit: k === "k" ? "寸" : "mm", value: k === "len" ? (g.len || "") : g[k], done: v => { if (k === "len") g.len = v || 0; else if (v) g[k] = v; save(); drawSec(); }}); });
}
$("geyaAdd").addEventListener("click", () => { S.geya = S.geya || []; const used = S.geya.map(g => g.side); const sd = ["D", "R", "L", "U"].find(x => !used.includes(x)) || "D"; S.geya.push({side: sd, d: 1820, len: 0, k: 3}); save(); drawSec(); });
