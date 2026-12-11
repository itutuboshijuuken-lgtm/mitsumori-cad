
/* ===== CAD-581：片引き戸に「両側薄壁の戸袋」タイプを追加（翔伍の決定 2026-11-23）。
   仕様の正：hidden_files/harness/katahiki-ryogawa-spec-2026-11-23.md（6. 訂正と追加）。
   ・片側壁（現行）が標準。両側薄壁は、置いた後から「種類・大きさを変える」シートで選んだ時だけ。
   ・両側薄壁では作り方も選べる：現場造作（標準）／メーカーユニット。点検口は付ける場合だけ1か所。
   ・両側薄壁の見積：戸袋区間の表面ボード両面は現行の面積のまま（opW308 は変えない＝戸袋半分は壁として拾う）。
     両端の縦材も現行どおり。増えるのは戸袋の中身だけ＝現場造作は「薄壁下地（面材）」を戸袋幅×高さ×2面、
     ユニットは「戸袋ユニット」1式、点検口は1か所を、建具の行の後ろに足す。
     ※間柱は現行でも戸袋スパン内には入らない（開口として除外され、両端の受けだけ）ため、間柱側の変更は不要。
   ・未設定の保存データ（sa.tob581 が無い）は片側壁として扱い、既存の家の見積は変えない。
   ・2D記号：両側薄壁の時だけ、戸袋の両側の薄壁の内面を2線で描き、中央の破線が戸（drawPlan・pvSashes 側で実施）。
   ・3D（⑤完成図）の戸袋表示は今回やらない（別キュー）。
   ・ChatGPT建具版（chatgpt-rounds/tategu-2026-11-23）との照合（2026-11-23）：向こうは frame に
     "singlewall" を足し "fixed" を両側薄壁と読み替える方式で、未設定の既存の片引きが両側薄壁に
     なってしまう（翔伍の決定「未設定＝片側壁」と合わない）ため、保存の持ち方は取り込まない。
     向こうの見積は両タイプ同額（拾い分けなし）で、仕様メモの拾い分けとは違うため、見積も仕様メモが正。
     取り込んだのは「選ぶ所に両タイプの絵を出す」工夫だけ（上の tobSeg581 の絵プレビュー）。 ===== */
function tob581(sa){
  if (!sa || typeof kata308 !== "function") return null;
  var k = kata308(sa); if (!k || k.out) return null;   /* 対象は kata308 と同じ：室内ドアの片引き（アウトセット以外） */
  return {both: sa.tob581 === "both", unit: sa.tobM581 === "unit", ken: !!sa.tobK581};
}
function tobSeg581(sa){
  var t = tob581(sa); if (!t) return "";
  var h = '<div class="sub2" style="margin-top:8px">戸袋の作り（壁）</div><div class="seg">' +
    [["", "片側壁"], ["both", "両側薄壁（戸袋）"]].map(function(x){ return '<button data-tob581="' + x[0] + '" aria-pressed="' + ((t.both ? "both" : "") === x[0]) + '" type="button">' + x[1] + "</button>"; }).join("") + "</div>";
  /* CAD-581：タイプの絵（ChatGPT建具版のプレビューの工夫を取り込み。左＝開口・右＝戸袋側。選んでいる方に水色の枠） */
  var figS = function(on){ return 'flex:1;margin:0;padding:4px;border:2px solid ' + (on ? '#2f7fc4' : '#d8d3c8') + ';border-radius:6px;background:#fff'; };
  var capS = 'font-size:11px;text-align:center;color:#4a3828;margin-top:2px';
  h += '<div class="tobPrev581" style="display:flex;gap:8px;margin-top:6px">' +
    '<figure style="' + figS(!t.both) + '"><svg viewBox="0 0 120 40" style="width:100%;height:auto;display:block">' +
    '<line x1="2" y1="20" x2="14" y2="20" stroke="#3E4A57" stroke-width="9"/><line x1="14" y1="20" x2="62" y2="20" stroke="#3E4A57" stroke-width="3"/>' +
    '<rect x="62" y="14" width="44" height="12" fill="#3E4A57"/><line x1="62" y1="32" x2="106" y2="32" stroke="#3E4A57" stroke-width="2.5" stroke-dasharray="4 3"/>' +
    '<line x1="106" y1="20" x2="118" y2="20" stroke="#3E4A57" stroke-width="9"/></svg>' +
    '<figcaption style="' + capS + '">片側壁（戸は壁に沿って走る）</figcaption></figure>' +
    '<figure style="' + figS(t.both) + '"><svg viewBox="0 0 120 40" style="width:100%;height:auto;display:block">' +
    '<line x1="2" y1="20" x2="14" y2="20" stroke="#3E4A57" stroke-width="9"/><line x1="14" y1="20" x2="62" y2="20" stroke="#3E4A57" stroke-width="3"/>' +
    '<line x1="62" y1="12" x2="106" y2="12" stroke="#3E4A57" stroke-width="2.5"/><line x1="62" y1="28" x2="106" y2="28" stroke="#3E4A57" stroke-width="2.5"/>' +
    '<line x1="62" y1="20" x2="106" y2="20" stroke="#3E4A57" stroke-width="2.5" stroke-dasharray="4 3"/>' +
    '<line x1="106" y1="20" x2="118" y2="20" stroke="#3E4A57" stroke-width="9"/></svg>' +
    '<figcaption style="' + capS + '">両側薄壁（戸は薄壁の間に入る）</figcaption></figure></div>';
  if (t.both){
    h += '<div class="sub2" style="margin-top:8px">戸袋の作り方</div><div class="seg">' +
      [["", "現場造作"], ["unit", "メーカーユニット"]].map(function(x){ return '<button data-tobm581="' + x[0] + '" aria-pressed="' + ((t.unit ? "unit" : "") === x[0]) + '" type="button">' + x[1] + "</button>"; }).join("") + "</div>";
    h += '<div class="sub2" style="margin-top:8px">点検口（任意）</div><div class="seg">' +
      [["", "付けない"], ["1", "付ける（＋" + fmt(workP("tobKen581").p) + "円）"]].map(function(x){ return '<button data-tobk581="' + x[0] + '" aria-pressed="' + ((t.ken ? "1" : "") === x[0]) + '" type="button">' + x[1] + "</button>"; }).join("") + "</div>";
  }
  return h;
}
function tobRows581(s){
  var t = tob581(s);
  if (!t || !t.both || sState(s) !== "new") return [];
  var out = [], n = s.n || 1;
  if (t.unit){
    var wu = workP("tobUnit581");
    out.push({name: "戸袋ユニット（メーカー製）", spec: "片引き " + s.w + "×" + s.h + "・両側薄壁の戸袋", qty: n + "式", cost: wu.p * n, avg: wu.avg, fix: {kind: "work", key: "tobUnit581"}});
  } else {
    var ws = workP("tobShita581"), area = (s.w / 2) * s.h / 1e6 * 2 * n;   /* 戸袋幅（全体幅の半分）×高さ×両側2面 */
    out.push({name: "戸袋 薄壁下地（面材）", spec: "片引き " + s.w + "×" + s.h + "・戸袋の両側2面（面材24mm）", qty: fmt(area, 2) + "㎡", cost: Math.round(ws.p * area), avg: ws.avg, fix: {kind: "work", key: "tobShita581"}});
  }
  if (t.ken){
    var wk = workP("tobKen581");
    out.push({name: "戸袋 点検口", spec: "片引き " + s.w + "×" + s.h, qty: n + "か所", cost: wk.p * n, avg: wk.avg, fix: {kind: "work", key: "tobKen581"}});
  }
  return out;
}
