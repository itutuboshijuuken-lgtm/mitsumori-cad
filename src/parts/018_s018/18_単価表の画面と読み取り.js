/* ---------- 単価表 ---------- */
const CATS = ["木材", "構造用合板", "石膏ボード", "強化石膏ボード", "ラミテン", "ケイカル板", "シージングボード", "ラワン合板", "ラスボード", "Mクロス", "鋼製束", "釘", "その他"];
function itemSpec(it){
  if (it.cat === "木材") return `${normSp(it.sp)}・${it.t}×${it.w}・${fmt(it.len / 1000, 2)}m`;
  if (/合板|ボード/.test(it.cat)) return `${it.t}mm・${it.w}×${it.len}`;
  return it.cat === "釘" && it.qty > 1 ? `1${it.unit}${fmt(it.qty)}本` : it.unit;
}
/* ---------- CAD-873（翔伍 12/2「木材は立米単価も適用させて」「おれのはこれに合わせて」）----------
   ・木材は 立米単価 から1本の値段を出す。材木屋（新宮 山口市場）の見積と同じ計算：
       材積＝長さ×厚×幅（㎥・小数4桁で四捨五入）、1本＝材積×立米単価（円未満四捨五入）。束で買う物は1束の値段のまま。
   ・樹種・等級・太さの区分（小割＝60mm以下、板＝厚20mm未満）ごとに立米単価を1つ持ち（PR.m3）、変えると同じ区分の材が全部変わる。
   ・翔伍の単価（新宮 山口市場 2026/7/9 の見積・iPhoneのメモ・三和の掛率）を1回だけ入れる（PR.my873）。どれも原価。
   ・販売する時は、初期の単価をこの値の2割増しにする（翔伍 12/2「販売時は2割り増しにする。それまでは俺の単価」）。SALE873 を true に。 */
const SALE873 = false;
const SHIN873 = { src: "新宮 山口市場の見積（2026/7/9）", rows: [
  ["メルクシパイン集成 AP 30×500 4.2m（カウンター）", "集成材", "AP", 4200, 30, 500, 143000],
  ["タモ集成 FJL 30×500 4.2m（カウンター）", "集成材", "FJL", 4200, 30, 500, 320000],
  ["檜KD 105角 4m（柱・土台）", "ヒノキ", "KD", 4000, 105, 105, 100000], ["檜KD 105角 3m（柱・土台）", "ヒノキ", "KD", 3000, 105, 105, 100000],
  ["杉KD 105角 4m（柱）", "スギ", "KD", 4000, 105, 105, 85000], ["杉KD 105角 3m（柱）", "スギ", "KD", 3000, 105, 105, 85000],
  ["杉KD 45×105 3m（間柱）", "スギ", "KD", 3000, 45, 105, 85000], ["杉KD 30×105 3m（間柱）", "スギ", "KD", 3000, 30, 105, 85000],
  ["米松KD 45×45 4m", "米松", "KD", 4000, 45, 45, 130000], ["米松KD 45×45 3m", "米松", "KD", 3000, 45, 45, 130000],
  ["米松KD 45×60 4m", "米松", "KD", 4000, 45, 60, 130000], ["米松KD 45×60 3m", "米松", "KD", 3000, 45, 60, 130000],
  ["杉KD 36×45 4m（胴縁・野縁）", "スギ", "KD", 4000, 36, 45, 90000], ["杉KD 30×45 4m（胴縁・野縁）", "スギ", "KD", 4000, 30, 45, 90000],
  ["杉 1等GR 15×105 4m（貫・板）", "スギ", "1等GR", 4000, 15, 105, 60000]
], taba: [["杉 12×75 2m（24枚束）", "スギ", "", 2000, 12, 75, 1700, 24]] };
function zai4_873(it){ return Math.round((+it.len || 0) * (+it.t || 0) * (+it.w || 0) / 100000); }   /* 材積（1万分の1㎥） */
function m3price873(it){ return Math.round(zai4_873(it) * (+it.m3 || 0) / 10000); }
function key873(it){ const t = Math.min(+it.t || 0, +it.w || 0), w = Math.max(+it.t || 0, +it.w || 0), g = it.g || (/KD/i.test(it.name || "") ? "KD" : "");
  return normSp(it.sp) + "|" + g + "|" + (t && t < 20 ? "板" : w && w <= 60 ? "小割" : ""); }
function label873(k){ const a = k.split("|"); return (a[0] || "") + (a[1] ? " " + a[1] : "") + (a[2] ? "（" + a[2] + "）" : ""); }
function woodOk873(it){ return it && (it.cat === "木材" || it.cat === "集成材" || it.sp) && it.unit === "本" && +it.t > 0 && +it.w > 0 && +it.len > 0; }
function m3Group873(k, v){ PR.m3 = PR.m3 || {}; PR.m3[k] = v; let n = 0;
  PR.items.forEach(it => { if (woodOk873(it) && key873(it) === k){ it.m3 = v; it.price = m3price873(it); n++; } }); return n; }   /* CAD-880：自分／仮の札はそのまま（頼んだ事がある材だけ自分） */
function apply873(){
  if (!PR || PR.my873) return; const up = SALE873 ? 1.2 : 1;
  PR.m3 = PR.m3 || {};
  SHIN873.rows.forEach(r => {
    const nv = { name: r[0], cat: "木材", sp: r[1], g: r[2], t: r[4], w: r[5], len: r[3], unit: "本", qty: 1, m3: Math.round(r[6] * up), my: 1, src: SHIN873.src };
    nv.price = m3price873(nv);
    const ex = PR.items.find(it => woodOk873(it) && normSp(it.sp) === normSp(nv.sp) && secEq(it, nv.t, nv.w) && Math.abs((+it.len || 0) - nv.len) < 50 && (nv.sp !== "集成材" || it.name === nv.name));   /* CAD-880：集成材は同じ寸法でも樹種が違う（メルクシ・タモ）ので名前で見分ける */
    if (ex){ Object.assign(ex, { g: ex.g || nv.g, m3: nv.m3, price: nv.price, my: 1, src: nv.src }); delete ex.kari; } else PR.items.push(nv);
    PR.m3[key873(nv)] = nv.m3;
  });
  SHIN873.taba.forEach(r => { const ex = PR.items.find(it => normSp(it.sp) === "スギ" && secEq(it, r[4], r[5]) && /束/.test(it.unit || ""));
    const nv = { name: r[0], cat: "木材", sp: r[1], t: r[4], w: r[5], len: r[3], unit: "束", qty: r[7], price: Math.round(r[6] * up), my: 1, src: SHIN873.src };
    if (ex){ Object.assign(ex, { price: nv.price, qty: nv.qty, my: 1, src: nv.src }); delete ex.kari; } else PR.items.push(nv); });
  /* 同じ樹種・等級・区分の材は、見積書に無い長さ・太さも同じ立米単価で出す */
  PR.items.forEach(it => { if (woodOk873(it) && !it.m3 && !beam881(+it.t, +it.w) && PR.m3[key873(it)]){ it.m3 = PR.m3[key873(it)]; it.price = m3price873(it); it.kari = true; delete it.my; } });   /* CAD-880：見積書に無い材は予測（仮） */
  /* 手間・外注の原価（iPhoneのメモ） */
  const W = { ninku: 25000, siding: 8000, namakon: 20000, kuuzumi: 5000, cloth: 1400, clothNew: 1400, floorFin: 5000, ashiba: 1300, caulkM: 550 };
  PR.myw = PR.myw || {}; Object.keys(W).forEach(k => { if (WORK.some(x => x[0] === k)){ PR.work[k] = Math.round(W[k] * up); PR.myw[k] = 1; } });
  PR.my873 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){}
}
function live873(){   /* 材料を直す画面：立米単価を入れたら、その場で1本の値段を出す */
  const f = id => document.getElementById(id); if (!f("fM3")) return;
  const up = () => { const it = { t: +f("fT").value || 0, w: +f("fW").value || 0, len: +f("fL").value || 0, m3: +f("fM3").value || 0 }, c = f("m3calc873");
    if (it.m3 > 0 && it.t && it.w && it.len){ const z = zai4_873(it), pr = m3price873(it); c.textContent = "材積 " + (z / 10000).toFixed(4) + "㎥ × " + fmt(it.m3) + "円 ＝ " + fmt(pr) + "円/本"; f("fP").value = pr; f("fP").readOnly = true; }
    else { c.textContent = "木材は「立米単価」を入れると、厚さ×幅×長さから1本の値段を自動で出します（材木屋の見積と同じ計算）。"; f("fP").readOnly = false; } };
  ["fT", "fW", "fL", "fM3"].forEach(k => { if (f(k)) f(k).addEventListener("input", up); }); up();
}
function apply874(){   /* CAD-874（翔伍 12/2「単価追加」）：請求書・内訳書から。エコキュート（日立・4/12 内訳書）、工事費（三和の見積の書き込み）、産廃（勝谷産業 R8/6/30）、残土（浴本興業 4t車18,000円） */
  if (!PR || PR.my874) return; const up = SALE873 ? 1.2 : 1;
  const W = { ecoTank: 147500, ecoHP: 133700, ecoLeg: 9400, ecoRemo: 16000, ecoWork: 58000, gGareki: 13000, gPla: 9000, gBoard: 20000, gomiZan: 7500 };
  PR.myw = PR.myw || {}; Object.keys(W).forEach(k => { if (WORK.some(x => x[0] === k)){ PR.work[k] = Math.round(W[k] * up); PR.myw[k] = 1; } });
  PR.my874 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){}
}
function apply876(){   /* CAD-876（翔伍 12/2「原価です」）：大林産業 プレカット見積（R7.8.6）の加工賃・合板、堀江建装の塗装（3/5）、勝谷産業の産廃単価表 */
  if (!PR || PR.my876) return; const up = SALE873 ? 1.2 : 1;
  const W = { precut: 4200, tosou: 3200, senjo: 150, gWood: 9000, gCon: 9000, gToki: 15000 };
  PR.myw = PR.myw || {}; Object.keys(W).forEach(k => { if (WORK.some(x => x[0] === k)){ PR.work[k] = Math.round(W[k] * up); PR.myw[k] = 1; } });
  [[12, 1400], [24, 2700]].forEach(a => { PR.items.forEach(it => { if (it.cat === "構造用合板" && Math.abs((+it.t || 0) - a[0]) < 0.6 && /3×6/.test(it.name || "")){ it.price = Math.round(a[1] * up); it.my = 1; it.src = "大林産業 プレカット見積（R7.8.6）"; delete it.kari; } }); });
  PR.my876 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){}
}
function apply877(){   /* CAD-877（翔伍 12/2「たすものはたしてください」）：堀江建装の軒天・破風・屋根塗装・養生、大林の羽柄加工、BLOOM のガラスフィルム、エコキュートの10年保証 */
  if (!PR || PR.my877) return; const up = SALE873 ? 1.2 : 1;
  const W = { tNoki: 2000, tFutai: 700, tYane: 2200, tYojo: 25000, precutHagara: 2980, gFilm: 4400, gFilmW: 50000, ecoHosho: 30000 };
  PR.myw = PR.myw || {}; Object.keys(W).forEach(k => { if (WORK.some(x => x[0] === k)){ PR.work[k] = Math.round(W[k] * up); PR.myw[k] = 1; } });
  PR.my877 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){}
}
function apply878(){ if (!PR || PR.my878) return; PR.myw = PR.myw || {}; PR.work.ashiba = Math.round(800 * (SALE873 ? 1.2 : 1)); PR.myw.ashiba = 1; PR.my878 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){} }   /* CAD-878（翔伍 12/2「足場平米800えんにしていいよ」：堀江建装の仮設足場） */
function apply1012(){ if (!PR || PR.my1012) return; PR.myw = PR.myw || {}; PR.work.tConsent = Math.round(8000 * (SALE873 ? 1.2 : 1)); PR.myw.tConsent = 1; if (PR.d1004) delete PR.d1004.tConsent; PR.my1012 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){} }   /* CAD-1012（翔伍 12/08「コンセントは材工8000円原価でやってもらってます」）：コンセント増設（1行にまとめた tConsent）を自分の単価 8,000円に。販売の版は2割増し */
function apply879(){ if (!PR || PR.my879) return; PR.myw = PR.myw || {}; PR.work.umWork = Math.round(12000 * (SALE873 ? 1.2 : 1)); PR.myw.umWork = 1; PR.my879 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){} }   /* CAD-879：内窓の取付手間＝ウベモクの施工費 108,000円÷9か所 */
function apply880(){ if (!PR || PR.my880) return;   /* CAD-880：もう入っている「見積書に無い材」を仮に戻す（値段は立米単価からの予測のまま） */
  PR.items.forEach(it => { if (it.m3 && !it.src && it.my){ it.kari = true; delete it.my; } });
  /* メルクシにタモの値段が上書きされていたのを直し、タモを足す */
  SHIN873.rows.filter(r => r[1] === "集成材").forEach(r => { const nv = { name: r[0], cat: "木材", sp: r[1], g: r[2], t: r[4], w: r[5], len: r[3], unit: "本", qty: 1, m3: Math.round(r[6] * (SALE873 ? 1.2 : 1)), my: 1, src: SHIN873.src }; nv.price = m3price873(nv);
    const ex = PR.items.find(it => it.name === nv.name); if (ex) Object.assign(ex, nv); else PR.items.push(nv); });
  PR.my880 = 1; try { localStorage.setItem("zochiku-price-v1", JSON.stringify(PR)); } catch(e){} try { schedCloud(); } catch(e){} }
try { apply873(); apply874(); apply876(); apply877(); apply878(); apply879(); apply880(); apply1012(); } catch(e){ try { console.warn("[CAD-873] 単価", e); } catch(x){} }
function drawPrice(){
  $("priceList").innerHTML = (PR.src ? `<p class="hint">いまの単価：${esc(PR.src)}</p>` : "") + (PR.items.some(it => it.kari) ? `<p class="hint">「仮」の材料は、見積で使っているのに値段が分からない物です。仕入れ先などで確かめた値段を入れると「仮」が消えます。</p>` : "") + CATS.map(cat => {
    const list = PR.items.map((it, i) => [it, i]).filter(([it]) => it.cat === cat);
    if (!list.length) return "";
    return `<div class="pgrp">${cat}</div>` + list.map(([it, i]) => `<button class="prow" data-it="${i}" type="button"><span>${it.kari ? `<span class="kari">仮</span> ` : it.my ? `<span class="my873">自分</span> ` : ""}${esc(it.name)}<small>${esc(itemSpec(it))}${it.m3 ? `・立米 ${fmt(it.m3)}円` : ""}</small></span><b>${fmt(it.price)}円/${esc(it.unit)}<i class="chg873">変える ›</i></b></button>`).join("");
  }).join("");
  $("priceList").querySelectorAll("[data-it]").forEach(b => b.onclick = () => editItem(+b.dataset.it, null, drawPrice));
  try {   /* CAD-873：木材の立米単価（樹種・等級・区分ごと）。1つ変えると同じ区分の材が全部変わる */
    const ks = Object.keys(PR.m3 || {}).filter(k => PR.items.some(it => woodOk873(it) && key873(it) === k));
    if (ks.length){
      const bx = document.createElement("div"); bx.className = "m3box873";
      bx.innerHTML = `<div class="pgrp">木材の立米単価（ここを変えると、同じ区分の材が全部変わります）</div>` + ks.map(k => `<button class="prow" data-m3k="${esc(k)}" type="button"><span><span class="my873">自分</span> ${esc(label873(k))}<small>${PR.items.filter(it => woodOk873(it) && key873(it) === k).length}種類の材に使用</small></span><b>${fmt(PR.m3[k])}円/㎥<i class="chg873">変える ›</i></b></button>`).join("");
      $("priceList").insertBefore(bx, $("priceList").querySelector(".pgrp") || null);
      bx.querySelectorAll("[data-m3k]").forEach(b => b.onclick = () => { const k = b.dataset.m3k; openPad({ title: label873(k) + " の立米単価", sub: "同じ区分の材の1本の値段が、全部この立米単価で計算し直されます", unit: "円/㎥", value: PR.m3[k], done: v => { if (v != null && v > 0){ const n = m3Group873(k, Math.round(v)); saveP(); drawPrice(); toast(n + "種類の材の値段を計算し直しました"); } } }); });
    }
  } catch(e){}
  $("workList").innerHTML = WORK.map(([k, n, u]) => `<button class="set" data-wk="${k}" type="button"><span>${n}<small>${u}</small></span><b>${k === "daikuTsubo" ? fmt(PR.work[k] || WORK.find(x => x[0] === k)[4]) : PR.work[k] ? fmt(PR.work[k]) : `<span class="kari">仮</span> ${fmt(WORK.find(x => x[0] === k)[4])}`}</b></button>`).join("") + `<p class="hint">「仮」は全国の目安です。自分の単価を入れると置き換わります。</p><p class="hint">「大工手間 基本坪単価」には初期値（坪${fmt(WORK.find(x => x[0] === "daikuTsubo")[4])}円・棟上げ込み）が入っています。自分の単価に変えられます（新築・増築の大工手間の基本になります）。階段の取付手間は段あたりの単価です。</p>`;   /* CAD-391 */
  $("workList").querySelectorAll("[data-wk]").forEach(b => b.onclick = () => { const w = WORK.find(x => x[0] === b.dataset.wk); openPad({title: w[1], sub: w[0] === "daikuTsubo" ? (PR.work[w[0]] ? "原価の単価（空のまま決定で初期値に戻ります）" : `初期値 ${fmt(w[4])}円/坪（棟上げ込み）で計算しています。自分の単価に変えられます`) : PR.work[w[0]] ? "原価の単価" : `今は平均 ${fmt(w[4])}（仮）`, unit: w[2], value: PR.work[w[0]] || (w[0] === "daikuTsubo" ? w[4] : ""), done: v => { PR.work[w[0]] = v || 0; saveP(); drawPrice(); }}); });   /* CAD-391：基本坪単価の案内 */
  try { drawStore1079(); } catch(e){ console.warn("CAD-1079", e); }
  if (window.__drawKake379) window.__drawKake379();
}
function editItem(i, preset, after){
  const it = i >= 0 ? PR.items[i] : preset || {name: "", cat: "木材", sp: "スギ", t: 105, w: 105, len: 4000, unit: "本", qty: 1, price: ""};
  $("mbox").innerHTML = `<h3>${i >= 0 ? "材料を直す" : "材料を追加"}</h3>
    <label>名前</label><input id="fName" value="${esc(it.name)}">
    <div class="g2"><div><label>種類</label><select id="fCat">${CATS.map(c => `<option ${c === it.cat ? "selected" : ""}>${c}</option>`).join("")}</select></div>
    <div><label>樹種</label><select id="fSp"><option value="">—</option>${SPECIES.map(s => `<option ${normSp(it.sp) === s && it.sp ? "selected" : ""}>${s}</option>`).join("")}</select></div>
    <div><label>単位</label><input id="fUnit" value="${esc(it.unit || "本")}"></div></div>
    <div class="g2"><div><label>厚さ（mm）</label><input id="fT" inputmode="decimal" value="${it.t || ""}"></div><div><label>幅（mm）</label><input id="fW" inputmode="decimal" value="${it.w || ""}"></div><div><label>長さ（mm）</label><input id="fL" inputmode="decimal" value="${it.len || ""}"></div></div>
    <div class="g2"><div><label>等級</label><input id="fG" value="${esc(it.g || "")}" placeholder="KD・1等GR"></div><div style="grid-column:2/4"><label>立米単価（円/㎥）木材だけ</label><input id="fM3" inputmode="decimal" value="${it.m3 || ""}" placeholder="例：85000"></div></div><p class="hint" id="m3calc873" style="font-size:12px;margin:2px 0 4px"></p><label style="display:flex;gap:6px;align-items:center;font-size:13px;margin:0 0 6px"><input type="checkbox" id="fAll873" checked style="width:auto;margin:0">同じ樹種・等級の材にも、この立米単価を入れる</label>
    <div class="g2"><div style="grid-column:1/3"><label>値段（円・1単位あたり）</label><input id="fP" inputmode="decimal" value="${it.price ?? ""}"></div><div><label>1単位の本数</label><input id="fQ" inputmode="decimal" value="${it.qty || 1}"></div></div>
    <p class="hint" style="font-size:12px">束で買う物は「1単位の本数」に入り数を（例：24枚束→24）。釘は1箱の本数を入れると箱数で出ます。</p>
    <div class="row">${i >= 0 ? `<button class="btn sub" id="fDel" type="button" style="color:var(--ng)">消す</button>` : `<button class="btn sub" id="fCancel" type="button">×</button>`}<button class="btn pri" id="fOk" type="button">保存</button></div>`;
  $("modal").hidden = false;
  try { live873(); } catch(e){}
  const close = () => { $("modal").hidden = true; };
  if ($("fCancel")) $("fCancel").onclick = close;
  if ($("fDel")) $("fDel").onclick = () => askOK("この材料を消しますか？", "消す", () => { PR.items.splice(i, 1); saveP(); close(); after && after(); });
  $("fOk").onclick = () => {
    const nv = {name: $("fName").value.trim() || "名前なし", cat: $("fCat").value, sp: $("fSp").value, t: +$("fT").value || 0, w: +$("fW").value || 0, len: +$("fL").value || 0, unit: $("fUnit").value.trim() || "本", price: evalExpr($("fP").value) || 0, qty: +$("fQ").value || 1};
    nv.g = (($("fG") || {}).value || "").trim(); const m3v = +(($("fM3") || {}).value || 0); nv.my = 1;   /* CAD-873：自分で入れた値段 */
    if (m3v > 0 && woodOk873(nv)){ nv.m3 = Math.round(m3v); nv.price = m3price873(nv); }
    if (i >= 0) PR.items[i] = nv; else PR.items.push(nv);
    let n873 = 0; if (nv.m3 && $("fAll873") && $("fAll873").checked) n873 = m3Group873(key873(nv), nv.m3) - 1;
    saveP(); close(); toast(n873 > 0 ? "保存しました（同じ区分の材 " + n873 + "種類も計算し直しました）" : "保存しました"); after && after();
  };
}
$("modal").addEventListener("click", e => { if (e.target === $("modal")) $("modal").hidden = true; });
$("itemAdd").addEventListener("click", () => editItem(-1, null, drawPrice));

/* ---------- 写真から読み取る ---------- */
let sampleFn = null, sampleLim = null;
$("ocrBtn").hidden = true;
(async () => {
  try {
    if (!window.claude || !claude.use) throw 0;
    const s = await claude.use("sample"); if (!s) throw 0;
    const lim = await s.limits().catch(() => null);
    if (!lim || !lim.images) throw 0;
    sampleFn = s; sampleLim = lim; $("ocrBtn").hidden = false; $("custBtn").hidden = false;
    if (lim.images.mediaTypes) $("ocrFile").accept = lim.images.mediaTypes.join(",");
  } catch(e){ $("ocrOut").innerHTML = `<p class="hint" style="margin:0">写真の読み取りは、claude.ai で開いた時に使えます。ここでは「＋ 材料を手で追加」で入れてください。</p>`; }
})();
$("ocrBtn").addEventListener("click", () => $("ocrFile").click());
function shrink(file){
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const m = 1800, r = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(), "image/jpeg", 0.85); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(); }; img.src = url;
  });
}
let ocrItems = [];
$("ocrFile").addEventListener("change", async () => {
  const f = $("ocrFile").files[0]; $("ocrFile").value = ""; if (!f || !sampleFn) return;
  $("ocrBtn").disabled = true; $("ocrOut").innerHTML = `<p class="hint">読み取り中…（30秒〜1分ほどかかります）</p>`;
  try {
    const blob = await shrink(f);
    const prompt = `この画像は日本の材木店・建材店の見積書または価格表です。載っている商品をすべて読み取り、JSONの配列だけを返してください。説明文は不要です。
各要素の形：{"name":"表の品名をそのまま","cat":"木材|構造用合板|石膏ボード|強化石膏ボード|鋼製束|釘|その他","sp":"ヒノキ|スギ|米松|米ツガ|ホワイトウッド|レッドウッド|集成材|その他|空文字","t":厚さmm,"w":幅mm,"len":長さmm,"unit":"本|枚|束|箱|ケース|個|坪|m|㎡","qty":1単位あたりの本数・枚数,"price":1単位の税抜単価（円の数値）}
ルール：檜=ヒノキ、杉=スギ、米松・ベイマツ=米松。105角は t=105,w=105。「3m」は len=3000、「3.65m」は 3650、「4.2m」は 4200。合板やボードの「3×6」は w=910,len=1820、「3×8」は 910×2420、「3×9」は 910×2730、「3×10」は 910×3030。「24枚入」「束(24枚)」は qty=24 で price は束の値段。数量・金額（合計）ではなく単価を price に。読めない数値は 0。`;
    const data = await sampleFn.json(prompt, {images: [blob], modelTier: "default"});
    const arr = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : []);
    ocrItems = arr.filter(x => x && x.name && +x.price > 0).map(x => ({name: String(x.name), cat: CATS.includes(x.cat) ? x.cat : "その他", sp: x.sp ? normSp(x.sp) : "", t: +x.t || 0, w: +x.w || 0, len: +x.len || 0, unit: x.unit || "本", qty: +x.qty || 1, price: +x.price || 0}));
    if (!ocrItems.length){ $("ocrOut").innerHTML = `<p class="hint">読み取れませんでした。表がまっすぐ・明るく写るように撮り直してください。</p>`; return; }
    $("ocrOut").innerHTML = `<p class="hint"><b>${ocrItems.length}件</b>読み取りました。値段が合っているか確かめて、使う物にチェックを入れてください。</p>` +
      ocrItems.map((it, i) => `<label class="ocrrow"><input type="checkbox" data-oc="${i}" checked><span>${esc(it.name)}<small>${esc(it.cat)}・${esc(itemSpec(it))}</small></span><b style="margin-left:auto;white-space:nowrap">${fmt(it.price)}円/${esc(it.unit)}</b></label>`).join("") +
      `<input class="name" id="ocrSrc" placeholder="仕入れ先の名前（例：〇〇材木店 10月）" style="margin-top:8px">
       <div class="row"><button class="btn" id="ocrAdd" type="button">今の表に足す</button><button class="btn pri" id="ocrRep" type="button">この表に入れ替える</button></div>`;
    const apply = rep => {
      const pick = ocrItems.filter((_, i) => $("ocrOut").querySelector(`[data-oc="${i}"]`).checked);
      if (rep && !apply.ok){ askOK("今の単価表を、読み取った表に入れ替えますか？", "入れ替える", () => { apply.ok = true; apply(rep); apply.ok = false; }); return; }
      if (rep) PR.items = pick; else PR.items = PR.items.concat(pick);
      const src = $("ocrSrc").value.trim(); if (src) PR.src = rep ? src : (PR.src ? PR.src + "＋" + src : src);
      saveP(); ocrItems = []; $("ocrOut").innerHTML = ""; toast(`${pick.length}件 入れました`); drawPrice();
    };
    $("ocrAdd").onclick = () => apply(false); $("ocrRep").onclick = () => apply(true);
  } catch(e){
    const c = e && e.code;
    $("ocrOut").innerHTML = `<p class="hint">${c === "not_granted" ? "読み取りが許可されませんでした。" : c === "rate_limited" ? "混み合っています。少し待ってからもう一度。" : "読み取れませんでした。撮り直してもう一度試してください。"}</p>`;
  } finally { $("ocrBtn").disabled = false; }
});


/* ---------- お客さんの資料から読み取る ---------- */
let custImgs = [];
const SIDE2D = {"右": "R", "下": "D", "左": "L", "上": "U"};
function custSheet(){
  const max = sampleLim && sampleLim.images ? sampleLim.images.maxCount : 5;
  $("mbox").innerHTML = `<h3>お客様の資料から読み取り</h3>
    <p class="hint" style="margin-top:0">LINEで届いた<b>手書きの図・寸法</b>、<b>現場写真</b>（${max}枚まで）、<b>ご依頼の内容</b>を入れてください。読み取り結果は、反映する前に確認できます。</p>
    <input type="file" id="custFile" accept="image/*" multiple hidden>
    <button class="btn" id="custPick" type="button" style="width:100%">🖼 図・写真を選択（${custImgs.length}/${max}枚）</button>
    <div id="custThumbs" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${custImgs.map((b, i) => `<div style="position:relative"><img src="${URL.createObjectURL(b)}" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--line)"><button data-ci="${i}" type="button" style="position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;border:0;background:#C62828;color:#fff;font-size:14px;line-height:1">×</button></div>`).join("")}</div>
    <label>ご依頼の内容（LINEの文章をそのまま貼り付けできます）</label>
    <textarea id="custTx" style="width:100%;height:110px;font:inherit;font-size:15px;border:2px solid var(--line);border-radius:10px;padding:8px;color:var(--ink);background:#fff" placeholder="例：6畳の和室を洋室にしたい。畳をやめてフローリング、壁と天井のクロスも張り替え。押入れはクローゼットに。">${esc(S.custTx || "")}</textarea>
    <div id="custOut"></div>
    <div class="row"><button class="btn sub" id="custClose" type="button">閉じる</button><button class="btn pri" id="custGo" type="button">読み取る</button></div>`;
  $("modal").hidden = false;
  $("custClose").onclick = () => { $("modal").hidden = true; };
  $("custTx").oninput = () => { S.custTx = $("custTx").value; save(); };
  $("custPick").onclick = () => $("custFile").click();
  $("custFile").onchange = async () => {
    const fs = [...$("custFile").files].slice(0, Math.max(0, max - custImgs.length));
    for (const f of fs){ try { custImgs.push(await shrink(f)); } catch(e){} }
    custSheet();
  };
  $("mbox").querySelectorAll("[data-ci]").forEach(b => b.onclick = () => { custImgs.splice(+b.dataset.ci, 1); custSheet(); });
  $("custGo").onclick = custRead;
}
$("custBtn").addEventListener("click", custSheet);
async function custRead(){
  const tx = $("custTx").value.trim();
  if (!custImgs.length && !tx){ toast("図・写真か依頼文を入れてください"); return; }
  $("custGo").disabled = true; $("custOut").innerHTML = `<p class="hint">読み取り中…（1分ほどかかることがあります）</p>`;
  const prompt = `あなたは日本の大工・工務店の見積担当です。お客さんから届いた手書きの図・寸法・現場写真・依頼文を読んで、見積アプリに入れる内容をJSONだけで返してください。説明文は不要です。

依頼文：「${tx || "（なし）"}」

返すJSONの形：
{
 "genba": "現場名（お客さんの名前が分かれば「〇〇様 △△」、分からなければ工事の内容）",
 "mode": "zo（増築）| rf（部屋の中のリフォーム）| pt（外まわりなど部分工事だけ）",
 "shape": [{"dir":"右|下|左|上","len":mm}, ...] ← 部屋または増築部分の外形。左上の角から時計回り（右→下→左→上…）に、縦横の辺をすべて。四角なら4本。部分工事だけなら空配列,
 "ch": 天井高mm（分からなければ2400）,
 "floors": 1か2,
 "roof": "kata|kiri|yose|mune"（増築の時だけ。mune は切妻の棟違い）, "k": 勾配（寸）,
 "rfFloor": "none|fin|base|frame|oki"（部屋の中の床：さわらない／上張り／合板12＋仕上げ／床組からやり直し／置き床。畳をフローリングにするなら frame か oki）,
 "rfWall": "none|cloth|board", "rfCeil": "none|cloth|board|frame",
 "flType": "flComp|floorFin|flCF|flMuku|flMuku30"（フローリング／フロアタイル／クッションフロア／無垢板15mm／無垢板30mm。指定がなければ flComp）,
 "danF": true/false, "danW": true/false, "danC": true/false（断熱を入れるか。言われていなければ開ける所は true）,
 "sashes": [{"cat":"掃き出し|腰窓|小窓|FIX|玄関|勝手口|室内ドア|クローゼット","w":mm,"h":mm,"n":数,"side":"上|右|下|左"}]（交換・新設する窓やドアだけ。side は図の上でどの辺の壁か）,
 "extras": [ 部分工事。使えるのは次の形だけ：
   {"k":"gaiheki","w":m,"h":m,"minus":㎡,"type":"siding|yakisugi|nuri"},
   {"k":"tosou","w":m,"h":m,"minus":㎡},
   {"k":"yane","a":㎡,"H":軒の高さm},
   {"k":"nokiten","len":m,"d":出幅m,"H":m},
   {"k":"toi","len":m,"tn":竪樋本数,"th":竪樋の長さm},
   {"k":"dodai","len":m,"method":"anchor|mashi"},
   {"k":"hashira","n":本数},
   {"k":"caulk","len":m,"H":m},
   {"k":"wayo","a":床㎡,"tt":畳の枚数,"os":押入の数,"sk":敷居の数}（和室を洋室に）,
   {"k":"toilet","n":台数}, {"k":"kitchen","w":間口mm}, {"k":"ub","size":"1216|1616|1620","from":"ub|zairai"}, {"k":"senmen","n":台数},
   {"k":"uchimado","s":小,"m":腰窓,"l":掃き出し}, {"k":"bousui","a":㎡,"type":"top|frp"}, {"k":"deck","a":㎡}, {"k":"fence","len":m,"h":m},
   {"k":"shikkui","a":㎡}, {"k":"denki","kae":取替か所,"zou":増設,"iso":移設,"light":照明}, {"k":"eco","n":1}, {"k":"furo","L":m,"W":m,"type":"tile|ub"}, {"k":"hisashi","w":m,"d":m},
   {"k":"free","name":"項目名","q":数量,"unit":"式|か所|m|㎡","p":0} ],
 "notes": ["読み取れなかった所・推測した所・現地で確認が必要な所を短い日本語で"]
}
ルール：寸法は図に書いてある数字を優先。「6畳」は江戸間なら 3510×2610 くらい、「4.5畳」は 2610×2610 くらいで推測し、推測したことを notes に書く。cm・m・尺・間で書かれていたら mm に直す（1間=1820、半間=910）。写真で見えない床下・壁の中のことは決めつけず notes に「現地確認」と書く。`;
  try {
    const data = await sampleFn.json(prompt, custImgs.length ? {images: custImgs, modelTier: "default"} : {modelTier: "default"});
    custShow(data || {});
  } catch(e){
    const c = e && e.code;
    $("custOut").innerHTML = `<p class="hint">${c === "not_granted" ? "読み取りが許可されませんでした。" : c === "rate_limited" ? "混み合っています。少し待ってからもう一度。" : c === "too_large" ? "写真が多すぎるか大きすぎます。枚数を減らしてください。" : "読み取れませんでした。もう一度試してください。"}</p>`;
  } finally { if ($("custGo")) $("custGo").disabled = false; }
}
function custShow(d){
  const MN = {zo: "増築", rf: "内装リフォーム", pt: "部分工事"};
  const sh = Array.isArray(d.shape) ? d.shape.filter(x => SIDE2D[x.dir] && +x.len > 0) : [];
  const FL = {none: "工事なし", fin: "重ね張り", base: "下地合板＋仕上げ", frame: "床組から改修", oki: "置き床"}, WL = {none: "工事なし", cloth: "クロス張替え", board: "ボード張替え"}, CL = {none: "工事なし", cloth: "クロス張替え", board: "ボード張替え", frame: "下地から改修"};
  const lines = [
    `現場名：${esc(d.genba || "—")}`,
    `工事区分：${MN[d.mode] || "—"}`,
    sh.length ? `形：${sh.map(x => `${x.dir}${fmt(+x.len)}`).join("→")}` : "",
    d.mode !== "pt" && d.ch ? `天井高：${fmt(+d.ch)}` : "",
    d.mode === "rf" ? `床：${FL[d.rfFloor] || "—"}／壁：${WL[d.rfWall] || "—"}／天井：${CL[d.rfCeil] || "—"}` : "",
    Array.isArray(d.sashes) && d.sashes.length ? `窓・ドア：${d.sashes.map(x => `${esc(x.cat)} ${x.w}×${x.h}（${esc(x.side || "")}）×${x.n || 1}`).join("、")}` : "",
    Array.isArray(d.extras) && d.extras.length ? `部分工事：${d.extras.filter(x => EXT[x.k]).map(x => x.k === "free" ? esc(x.name || "自由項目") : EXT[x.k].n.replace(/（.*）/, "")).join("・")}` : ""
  ].filter(Boolean);
  const notes = Array.isArray(d.notes) ? d.notes : [];
  $("custOut").innerHTML = `<div class="card" style="margin-top:10px;font-size:14px"><b>読み取った内容</b><div style="margin-top:4px">${lines.map(l => `<div>・${l}</div>`).join("")}</div>
    ${notes.length ? `<div class="warn" style="margin-top:8px"><b>確認が必要な所</b>${notes.map(n => `<div>・${esc(n)}</div>`).join("")}</div>` : ""}</div>
    <div class="row"><button class="btn pri" id="custApply" type="button" style="background:#06C755;border-color:#06C755">この内容で反映する</button></div>`;
  $("custApply").onclick = () => custApply(d, sh);
}
function custApply(d, sh){
  const keep = {sp: S.sp, margin: S.margin, gbW: S.gbW, gbC: S.gbC, gbC1: S.gbC1, tr: S.tr, precut: S.precut, flType: S.flType};
  S = Object.assign({}, DEF, keep, {sashes: [], extras: [], geya: [], parts2D: [], wallLines: []});
  if (["zo", "rf", "pt"].includes(d.mode)) S.mode = d.mode;
  if (d.genba) S.genba = String(d.genba);
  if (+d.ch > 1500 && +d.ch < 4000) S.ch = +d.ch;
  if (d.floors === 2) S.floors = 2;
  if (["kata", "kiri", "yose", "mune"].includes(d.roof)) S.roof = d.roof;
  if (+d.k > 0 && +d.k <= 10) S.k = +d.k;
  ["rfFloor", "rfWall", "rfCeil", "flType"].forEach(k => { if (d[k]) S[k] = d[k]; });
    if (S.flType === "flSheet") S.flType = "flComp";
  ["danF", "danW", "danC"].forEach(k => { if (typeof d[k] === "boolean") S[k] = d[k]; });
  if (S.mode !== "pt" && sh.length >= 4){
    S.edges = sh.map(x => ({d: SIDE2D[x.dir], v: Math.round(+x.len), set: true}));
    // 閉じるように、各向きの最後の辺を自動に
    [["R","L"],["D","U"]].forEach(ax => { const idx = S.edges.map((e, i) => i).filter(i => ax.includes(S.edges[i].d)); if (idx.length) S.edges[idx[idx.length - 1]].set = false; });
    solve();
  } else S.edges = null;
  if (Array.isArray(d.sashes) && S.edges){
    const sideOf = {"上": "U", "下": "D", "左": "L", "右": "R"};
    d.sashes.forEach(x => {
      const w = Math.round(+x.w) || 1690, h = Math.round(+x.h) || 1170, cat = SASH.some(q => q.cat === x.cat) ? x.cat : "腰窓";
      const near = SASH.filter(q => q.cat === cat).reduce((m, q) => Math.abs(q.w - w) + Math.abs(q.h - h) < Math.abs(m.w - w) + Math.abs(m.h - h) ? q : m);
      let wall = 0; const want = sideOf[x.side];
      if (want){ const p = pts(), b = bbox(); const j = S.edges.findIndex((e, i) => { const a = p[i]; return (want === "U" && (e.d === "R" || e.d === "L") && Math.abs(a[1] - b.y0) < 1) || (want === "D" && (e.d === "R" || e.d === "L") && Math.abs(a[1] - b.y1) < 1) || (want === "L" && (e.d === "U" || e.d === "D") && Math.abs(a[0] - b.x0) < 1) || (want === "R" && (e.d === "U" || e.d === "D") && Math.abs(a[0] - b.x1) < 1); }); if (j >= 0) wall = j; }
      S.sashes.push({cat, name: near.name, w: near.w, h: near.h, wall, n: Math.max(1, Math.round(+x.n || 1)), price: 0});
    });
  }
  if (Array.isArray(d.extras)) d.extras.forEach(x => { if (!EXT[x.k]) return; const e = normEx({k: x.k}); Object.keys(x).forEach(k => { if (k !== "k" && x[k] != null && x[k] !== "") e[k] = typeof e[k] === "number" ? (+x[k] || e[k]) : x[k]; }); S.extras.push(e); });
  S.custTx = "";
  save(); custImgs = []; $("modal").hidden = true; toast("反映しました。寸法と内容をご確認ください");
  go(S.mode === "pt" ? 4 : S.edges ? 2 : 1);
}

/* ===== CAD-1079（翔伍 12/5「建材屋と店頭＋運ぶ手間をくらべて提案するまで。見積の値段は［切り替える］を押した時だけ変わる」・12/12「やれることやって」）=====
   単価表のいちばん上に「ホームセンターの値段とくらべる」。じゅうちゃんが集めた店の値段（枝 data の data/store/、税抜）を［店の値段を読む］で読み、
   単価表の板（厚さ・幅・長さが同じ物）ごとに、店の値段＋取りに行く手間（往復の時間×大工1人工÷8時間 ÷ 1回に積む枚数）と今の値段をくらべる。
   店の方が安い時だけ［切り替える］を出し、押した時だけ単価表の値段が変わる（「自分」の値段になる）。片道の分数・1回に積む枚数は押して変えられる（初めは 10分・25枚）。
   店の行がアプリのどの材料と同じかは、行の app（じゅうちゃんに頼んだ印）を使い、無い間は下の表で決める（確かな物だけ）。 */
const STORE_MAP1079 = { "gb95-36": ["石膏ボード", 9.5, 910, 1820], "gb125-36": ["石膏ボード", 12.5, 910, 1820], "gb95-38": ["石膏ボード", 9.5, 910, 2420], "gb125-38": ["石膏ボード", 12.5, 910, 2420],
  "kc5-36": ["ケイカル板", 5, 910, 1820], "kc6-36": ["ケイカル板", 6, 910, 1820], "kg9": ["構造用合板", 9, 910, 1820], "sh9": ["構造用合板", 9, 910, 1820], "kg12": ["構造用合板", 12, 910, 1820], "sh12": ["構造用合板", 12, 910, 1820], "kg24": ["構造用合板", 24, 910, 1820] };
let store1079 = null, storeBusy1079 = false, storeErr1079 = "";
function storeBase1079(){ let b = ""; try { b = window.CAT705 && CAT705.base ? CAT705.base() : ""; } catch(e){} return String(b || window.CAT705_BASE || "data/catalog/").replace(/catalog\/?$/, "store/"); }
function storeSet1079(){ PR.store1079 = Object.assign({ min: 10, n: 25 }, PR.store1079 || {}); return PR.store1079; }
function carry1079(){ const s = storeSet1079(), day = +(PR.work && PR.work.ninku) || 25000; return Math.round(day / 8 * (s.min * 2 / 60) / Math.max(1, s.n)); }
function specOf1079(r){ if (r && r.app && r.app.cat) return [r.app.cat, +r.app.t || 0, +r.app.w || 0, +r.app.len || 0]; return STORE_MAP1079[r && r.id] || null; }
function loadStore1079(){
  const B = storeBase1079(), get = u => fetch(u, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  return get(B + "index.json").then(ix => Promise.all((Array.isArray(ix) ? ix : []).map(c => get(B + c.file).then(d => ({ name: d.chainName || c.chainName || c.chain, checked: c.checked || "", rows: Array.isArray(d.rows) ? d.rows : [] })).catch(() => null)))).then(a => { store1079 = a.filter(Boolean); return store1079; });
}
function storeRows1079(){
  const carry = carry1079(), out = [];
  PR.items.forEach((it, i) => {
    if (!it || !(it.t > 0) || !(it.w > 0) || !(it.len > 0)) return;
    const by = {};
    (store1079 || []).forEach(c => c.rows.forEach(r => {
      const sp = specOf1079(r), p = +(r && r.price);
      if (!sp || sp[0] !== it.cat || Math.abs(sp[1] - it.t) > .6 || Math.abs(sp[2] - it.w) > 15 || Math.abs(sp[3] - it.len) > 15 || !(p > 0) || (r.qty && +r.qty !== 1)) return;
      const o = { chain: c.name, p: p, total: p + carry, checked: r.checked || c.checked || "" };
      if (!by[c.name] || by[c.name].total > o.total) by[c.name] = o;   /* 同じ店に同じ物が2つある時は安い方 */
    }));
    const list = Object.values(by).sort((a, b) => a.total - b.total);
    if (list.length) out.push({ i: i, it: it, now: Math.round((+it.price || 0) / (+it.qty || 1)), list: list });
  });
  return out;
}
let storeQ1212 = "";
function storeList1212(){   /* CAD-1212：店の値段の一覧（入れた言葉が全部入っている物。安い順） */
  const L = $("st1212L"); if (!L) return;
  const nz = t => String(t || "").normalize("NFKC").toLowerCase(), W = nz(storeQ1212).split(/\s+/).filter(Boolean);
  if (!W.length){ L.innerHTML = `<p class="hint" style="margin:2px 0">名前を入れると、4つの店の値段が安い順に出ます（ビス・木材・ボード・障子紙・襖紙・網戸のネットなど）</p>`; return; }
  const R = []; (store1079 || []).forEach(c => c.rows.forEach(r => { const p = +(r && r.price); if (!(p > 0)) return; const t = nz(r.name + " " + ((r.app && r.app.cat) || "") + " " + c.name); if (W.every(w => t.includes(w))) R.push({r: r, c: c, p: p}); }));
  R.sort((a, b) => a.p - b.p);
  L.innerHTML = R.length ? `<p class="hint" style="margin:2px 0">${R.length}品${R.length > 40 ? "（安い順に40品まで。言葉を足すと絞れます）" : ""}</p>` + R.slice(0, 40).map(x => `<div style="border-top:1px solid var(--line,#E3E8EE);padding:8px 0;display:flex;gap:10px;align-items:baseline"><div style="flex:1">${esc(x.r.name)}<br><span class="hint" style="font-size:12px">${esc(x.c.name)}・${esc(x.r.checked || x.c.checked || "")} 調べ${/^https:/.test(x.r.url || "") ? `・<a href="${esc(x.r.url)}" target="_blank" rel="noopener">店のページ ›</a>` : ""}</span></div><div style="text-align:right;white-space:nowrap"><b>${fmt(x.p)}円</b><br><span class="hint" style="font-size:12px">税込 ${fmt(x.r.priceTax || Math.round(x.p * 1.1))}円</span></div></div>`).join("")
    : `<p class="hint" style="margin:2px 0">見つかりません。短い言葉で探してみてください</p>`;
}
function drawStore1079(){
  const pl = $("priceList"); if (!pl) return;
  const bx = document.createElement("div"); bx.id = "store1079";   /* 立米単価の箱（m3box873）とは別の印にする（CAD-1005 がその箱を探すため） */
  bx.style.cssText = "border:1px solid var(--line,#D7DEE6);border-radius:12px;padding:10px 12px;margin:0 0 12px;background:var(--card,#fff)";
  pl.insertBefore(bx, pl.firstChild);
  const s = storeSet1079(), carry = carry1079();
  let h = `<div style="font-weight:700;font-size:15px">ホームセンターの値段とくらべる</div><p class="hint" style="font-size:12px;margin:4px 0">店の値段（税抜）に、取りに行く手間を足してくらべます。見積の値段は［切り替える］を押した時だけ変わります。</p>
    <div class="row" style="gap:6px;margin:4px 0"><button class="btn sub" id="st1079min" type="button">片道 ${s.min}分</button><button class="btn sub" id="st1079n" type="button">1回に ${s.n}枚</button></div>
    <p class="hint" style="font-size:12px;margin:2px 0 6px">運ぶ手間：1枚 ${fmt(carry)}円（往復${s.min * 2}分 × 大工1人工 ${fmt(+(PR.work && PR.work.ninku) || 25000)}円 ÷ 8時間 ÷ ${s.n}枚）</p>`;
  if (!store1079) h += `<button class="btn pri" id="st1079go" type="button" style="width:100%">${storeBusy1079 ? "読んでいます…" : "店の値段を読む"}</button>` + (storeErr1079 ? `<p class="hint" style="color:var(--ng)">${esc(storeErr1079)}</p>` : "");
  else {
    const rows = storeRows1079();
    h += rows.length ? rows.map(r => { const b = r.list[0], cheap = b.total < r.now;
      return `<div style="border-top:1px solid var(--line,#E3E8EE);padding:8px 0 4px"><div>${esc(r.it.name)}</div>
        <div style="font-size:13px;margin-top:2px">今 <b>${fmt(r.now)}円</b> ／ ${esc(b.chain)} ${fmt(b.p)}＋運ぶ${fmt(carry)}＝<b>${fmt(b.total)}円</b>${cheap ? `（1枚 ${fmt(r.now - b.total)}円 安い）` : "（今の方が安い）"}</div>
        ${r.list.length > 1 ? `<div class="hint" style="font-size:12px">ほか：${r.list.slice(1).map(o => esc(o.chain) + " " + fmt(o.p)).join("・")}</div>` : ""}
        ${cheap ? `<button class="btn pri" data-sw1079="${r.i}" type="button" style="margin-top:4px">${esc(b.chain)}に切り替える</button>` : ""}</div>`; }).join("")
      : `<p class="hint">単価表の板に、くらべられる店の値段がまだありません。</p>`;
    /* CAD-1212：集めた店の値段を全部見る（ビス・木材・障子紙・襖紙・網戸のネットなど。板とくらべる物だけでなく、現場で「いくらだっけ」を探せる様に） */
    const nAll = store1079.reduce((a, c) => a + c.rows.length, 0);
    h += `<div style="border-top:1px solid var(--line,#E3E8EE);margin-top:10px;padding-top:10px"><div style="font-weight:700">店の値段を探す（${nAll}品）</div>
      <input type="search" id="st1212q" value="${esc(storeQ1212)}" placeholder="例：障子紙、網戸、ビス、合板" autocomplete="off" style="width:100%;box-sizing:border-box;min-height:46px;font-size:16px;padding:8px 12px;margin:6px 0;border:1px solid var(--line,#CBD3DC);border-radius:10px"><div id="st1212L"></div></div>`;
  }
  bx.innerHTML = h;
  if ($("st1212q")){ $("st1212q").oninput = () => { storeQ1212 = $("st1212q").value; storeList1212(); }; storeList1212(); }
  const re = () => drawPrice();
  if ($("st1079go")) $("st1079go").onclick = () => { if (storeBusy1079) return; storeBusy1079 = true; storeErr1079 = ""; re(); loadStore1079().catch(() => { storeErr1079 = "店の値段を読めませんでした。電波のある所でもう一度押してください"; }).then(() => { storeBusy1079 = false; re(); }); };
  $("st1079min").onclick = () => openPad({ title: "店まで片道の時間", sub: "現場（または家）から店までの片道", unit: "分", value: s.min, done: v => { if (v != null && v > 0){ PR.store1079.min = Math.round(v); saveP(); } re(); } });
  $("st1079n").onclick = () => openPad({ title: "1回に積める枚数", sub: "ボード・合板を1回で何枚運べるか", unit: "枚", value: s.n, done: v => { if (v != null && v >= 1){ PR.store1079.n = Math.round(v); saveP(); } re(); } });
  bx.querySelectorAll("[data-sw1079]").forEach(b => b.onclick = () => {
    const r = storeRows1079().find(x => x.i === +b.dataset.sw1079); if (!r) return; const o = r.list[0], it = PR.items[r.i];
    askOK(`${it.name} を ${o.chain} の値段にしますか？（1枚 ${fmt(o.p)}円＋運ぶ手間 ${fmt(carry)}円＝${fmt(o.total)}円）`, "切り替える", () => {
      it.price = o.total * (+it.qty || 1); it.kari = false; it.my = 1; it.src1079 = `${o.chain} ${o.checked}（店の値段${fmt(o.p)}円＋運ぶ手間${fmt(carry)}円）`;
      saveP(); toast("切り替えました"); re();
    });
  });
}
