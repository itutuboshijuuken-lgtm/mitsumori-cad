
/* ===== CAD-388：フロア定価（材料）＋付属品の定価 =====
データは study-floor-labor-2026-11-19.md で再確認した分だけ（ノダ公式カタログ
「クオルテ／クオルテ防音45」カタログコード2502＝2025年2月、2026-11-19 再確認）。
床材本体の価格は材料のみ・税抜・円/㎡（クオルテ ¥39,000/坪＝¥11,818/㎡、
クオルテ防音45 ¥38,000/ケース＝¥12,303/㎡。どちらもカタログ表記の㎡単価）。
付属品は円/本。FA12R-21/-22 は再確認で見つけた品番対応の訂正を反映済み
（-21＝2,950×138×80 ¥28,000／-22＝1,950×168×100 ¥19,000）。
Panasonic 幅木（QPE119A02JV ¥7,700）は 2026年10月の価格改定前の値しか
裏が取れていないため入れていない。
掛率と保存キー（gosei-kakeritsu-v1）は CAD-379 の仕組みを共用。 */
const TEIKA388 = [["f-quo", "クオルテ KLTS1（複合フローリング・303×1818×12mm・6枚入1坪）", 11818], ["f-quo45", "クオルテ防音45 KLT45S1（直貼り防音・143×900×11.5mm・24枚入）", 12303]].map(a => ({id: a[0], maker: "ノダ", name: a[1], price: a[2], src: "ノダ公式カタログ「クオルテ／クオルテ防音45」（カタログコード2502・2025年2月）", date: "2026-11-19"}));
function tkEntry388(id){ return TEIKA388.find(t => t.id === id) || null; }
const TEIKA388A = [["a-mikiri", "mikiri", "幅狭成型床見切り［付け框兼用］ FKA-71（フロア厚12mm用）", 4000], ["a-fa20", "kamachi", "上り框 FA12R-20（1,950×138×80）", 17000], ["a-fa22", "kamachi", "上り框 FA12R-22（1,950×168×100）", 19000], ["a-fa21", "kamachi", "上り框 FA12R-21（2,950×138×80）", 28000], ["a-fa23", "kamachi", "上り框 FA12R-23（2,950×168×100）", 30000], ["a-fas10", "kamachi", "上り框 FAS-10（1,950×120×70）", 27000], ["a-fas11", "kamachi", "上り框 FAS-11（2,950×120×70）", 45000], ["a-fas12", "kamachi", "上り框 FAS-12（1,950×150×90）", 30000], ["a-fas13", "kamachi", "上り框 FAS-13（2,950×150×90）", 48000], ["a-fhs10", "kamachi", "付け框 FHS-10（1,950×120×30）", 18000], ["a-fhs11", "kamachi", "付け框 FHS-11（2,950×120×30）", 27000], ["a-fhs12", "kamachi", "付け框 FHS-12（1,950×150×30）", 22000], ["a-fhs13", "kamachi", "付け框 FHS-13（2,950×150×30）", 33000]].map(a => ({id: a[0], kind: a[1], maker: "ノダ", name: a[2], price: a[3], src: "ノダ公式カタログ「クオルテ／クオルテ防音45」（カタログコード2502・2025年2月）", date: "2026-11-19"}));
function tkEntry388A(id){ return TEIKA388A.find(t => t.id === id) || null; }
function tkFloorSel388(cur){
  const e = cur ? tkEntry388(cur) : null;
  let h = `<div class="sub2" style="margin-top:6px">種類（定価から選ぶ）</div><select data-tk388="1" style="width:100%;margin-top:2px"><option value="">指定なし（今の単価）</option>` +
    TEIKA388.map(t => `<option value="${t.id}"${cur === t.id ? " selected" : ""}>${esc(t.maker)} ${esc(t.name)}（定価 ${fmt(t.price)}円/㎡）</option>`).join("") + `</select>`;
  if (e) h += `<p class="hint" style="margin:4px 2px 0">材料の単価＝定価 ${fmt(e.price)}円/㎡ × 掛率${fmt(tkRatePct379(e.maker), 1)}%（${esc(e.maker)}）＝ <b>${fmt(tkUnit379(e))}円/㎡</b>（材料のみ・税抜）。張り手間は別に付きます。<br>出典：${esc(e.src)}／確認日 ${e.date}</p>`;
  else h += `<p class="hint" style="margin:4px 2px 0">選ぶと、材料の単価が「メーカー定価 × 掛率」になります。掛率は単価表の画面で変えられます。</p>`;
  return h;
}
/* 置いた床の範囲のシートに、定価の選択欄を足す（tatSheet の後段。
   対象はフローリングの範囲だけ。オイル・無塗装の範囲は flCompO の行に
   なるため出さない） */
const _tatSheet388 = tatSheet;
tatSheet = function(i){
  _tatSheet388(i);
  try {
    const r = (S.tatami || [])[i];
    if (!r || r.za || r.fk !== "flComp") return;
    if (r.det && r.det.mat !== "hikiban" && (r.det.paint || "uv") !== "uv") return;
    const mb = document.getElementById("mbox");
    if (!mb || mb.querySelector("[data-tk388]")) return;
    const row = mb.querySelector(".row");
    if (!row) return;
    const div = document.createElement("div");
    div.innerHTML = tkFloorSel388(r.tk388 || "");
    row.parentNode.insertBefore(div, row);
    div.querySelector("[data-tk388]").onchange = ev => { if (ev.target.value) r.tk388 = ev.target.value; else delete r.tk388; save(); tatSheet(i); };
  } catch(e){}
};
/* 仕様画面「床の範囲」に、全体の床の定価と見切り材の定価の選択欄を足す
   （drawSpec の後段。床の範囲の再描画のたびに付け直す） */
const _drawSpec388 = drawSpec;
drawSpec = function(){
  _drawSpec388();
  try {
    const box = document.getElementById("specFl138");
    if (!box || box.querySelector("#tk388box")) return;
    const cur = S.flType === "flSheet" ? "flComp" : (S.flType || "");
    const div = document.createElement("div");
    div.id = "tk388box";
    let h = "";
    if (window.ZOU935) h += '<div class="pro961">' + ZOU935.specHtml() + '</div>';   /* CAD-961：商品は「この家で使う床」の［商品を選ぶ］へ。造作材は「くわしく」の時だけ */   /* CAD-936：見切りの選択欄（ノダだけ）は、造作材の4行にまとめた */
    div.innerHTML = h;
    box.appendChild(div);
    const sf = div.querySelector("[data-tk388]");
    if (sf) sf.onchange = ev => { if (ev.target.value) S.tk388 = ev.target.value; else delete S.tk388; save(); drawSpec(); };
    if (window.ZOU935) ZOU935.wire(div, () => drawSpec());
  } catch(e){}
};
/* 部分工事の部品で「永大 リフォーム框」を選んだカードに、上り框・付け框の
   定価の選択欄を足す（drawExtras の後段） */
const _drawExtras388 = drawExtras;
drawExtras = function(){
  _drawExtras388();
  try {
    const list = document.getElementById("exList");
    if (!list) return;
    list.querySelectorAll("[data-px]").forEach(sel => {
      const i = +sel.dataset.px, e = S.extras[i];
      if (!e || e.k !== "parts" || e.key !== "pKamachi") return;
      const card = sel.closest(".ex");
      if (!card || card.querySelector("[data-tk388p]")) return;
      const cur = e.tk388 ? tkEntry388A(e.tk388) : null;
      const div = document.createElement("div");
      div.innerHTML = `<div class="sub2" style="margin-top:6px">種類（定価から選ぶ）</div><select data-tk388p="${i}" style="width:100%;margin-top:2px"><option value="">指定なし（今の単価）</option>` +
        TEIKA388A.filter(t => t.kind === "kamachi").map(t => `<option value="${t.id}"${e.tk388 === t.id ? " selected" : ""}>${esc(t.maker)} ${esc(t.name)}（定価 ${fmt(t.price)}円/本）</option>`).join("") + `</select>` +
        (cur ? `<p class="hint" style="margin:4px 2px 0">単価＝定価 ${fmt(cur.price)}円 × 掛率${fmt(tkRatePct379(cur.maker), 1)}%（${esc(cur.maker)}）＝ <b>${fmt(tkUnit379(cur))}円/本</b>（材料のみ・税抜）。<br>出典：${esc(cur.src)}／確認日 ${cur.date}</p>` : `<p class="hint" style="margin:4px 2px 0">選ぶと、この框の単価が「メーカー定価 × 掛率」になります。</p>`);
      card.appendChild(div);
      div.querySelector("[data-tk388p]").onchange = ev => { if (ev.target.value) e.tk388 = ev.target.value; else delete e.tk388; save(); drawExtras(); };
    });
  } catch(e){}
};
