// @block hj1041
/* ===== CAD-1040（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-8 補助金の印）=====
   見積の画面（リフォーム）に［💴 使えそうな補助金（要確認）］。見積の行から、使えそうな制度ごとに行を集めて出す。
   制度・金額は毎年変わるので、2026/12/09 に国の資料で調べた内容だけを書き、細かい金額は「要確認」（窓の補助は大きさ・性能で定額、など）。
   ・先進的窓リノベ2026（環境省）：内窓・外窓交換・ガラス交換。性能の基準（熱貫流率 Uw1.9以下等）を満たす窓、1戸 最大100万円、合計5万円以上で申請。2025/11/28以降に着手し2026/12/31までに完了。申請は予算がなくなり次第終わり（遅くとも2026年12月末）
   ・みらいエコ住宅2026（国交省・環境省）リフォーム：断熱改修・節水型トイレ・高断熱浴槽などのエコ住宅設備。2016年以前に新築された家。最大100万円（家の建った年・工事で上限が変わる）
   ・給湯省エネ2026（経産省）：高効率給湯器（エコキュート等）
   ・介護保険の住宅改修：手すり・段差の解消・床材の変更・引き戸等への扉の取替え・洋式便器への取替え（と付帯工事）。1人 20万円まで、その9割（負担1割の時 18万円）。工事の前に市町村へ申請（ケアマネジャーに相談）
   見積の計算は使うだけで変えない */
(function(){
"use strict";
if (window.HJ1041) return;
var AT = "2026/12/09";
var P = [
  {k: "mado", n: "先進的窓リノベ2026（環境省）", test: function(x){ return (x.cat === "サッシ・窓" || /内窓|インプラス|ガラス交換|外窓/.test(x.name)) && !/窓枠|額縁|撤去|処分|ふさぎ/.test(x.name); },
   note: "内窓・外窓交換・ガラス交換が対象。性能の基準（熱貫流率 Uw1.9以下など、登録された窓）を満たす物だけ。1戸 最大100万円、窓の大きさ・性能で決まった額。合計5万円以上で申請。2025年11月28日以降に着手し、2026年12月31日までに完了する工事。申請は予算がなくなり次第終わり（遅くとも2026年12月末）。", url: "https://window-renovation2026.env.go.jp/"},
  {k: "mirai", n: "みらいエコ住宅2026（国交省・環境省）リフォーム", test: function(x){ return /断熱|トイレ|便器|ユニットバス|浴槽|浴室|節湯|水栓|宅配ボックス/.test(x.name) && !/撤去|解体|処分/.test(x.name); },
   note: "断熱改修や、節水型トイレ・高断熱浴槽などの省エネの設備が対象。2016年以前に新築された家。家の建った年と工事の内容で上限が変わる（最大100万円）。2025年11月28日以降に着手した工事。", url: "https://mirai-eco2026.mlit.go.jp/reform/"},
  {k: "kyuto", n: "給湯省エネ2026（経産省）", test: function(x){ return /給湯器|エコキュート|エコジョーズ|ハイブリッド給湯/.test(x.name) && !/撤去|処分/.test(x.name); },
   note: "高効率給湯器（エコキュートなど）が対象。機種・性能で補助額が決まる。", url: ""},
  {k: "kaigo", n: "介護保険の住宅改修", test: function(x){ return /手すり|段差|スロープ|洋式便器|引[き]?戸への|滑り/.test(x.name); },
   note: "手すり・段差の解消・滑りにくい床への変更・引き戸などへの扉の取替え・洋式便器への取替え（とその付帯工事）。1人 20万円までの工事が対象で、その9割（1割負担の時 最大18万円）が戻る。要支援・要介護の認定がある人。工事の前に市町村へ申請が必要（ケアマネジャーに相談）。", url: ""}
];
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function fm(n){ try { return fmt(Math.round(n)); } catch(e){ return String(Math.round(n)); } }
function match(){
  var out = {}; if (S.mode === "zo") return out;
  var full = []; try { full = (window.EST721 && EST721._rows ? EST721._rows() : []).map(function(r){ return {cat: r[0], name: r[1], c: r[2], place: r[3]}; }); } catch(e){}   /* c＝見積の金額（税抜・利益込み） */
  full.forEach(function(x){ P.forEach(function(p){ if (p.test(x)) (out[p.k] = out[p.k] || []).push(x); }); });
  return out;
}
var box = null;
function close(){ if (box){ box.remove(); box = null; } }
function open(){
  var M = match(), keys = P.filter(function(p){ return M[p.k] && M[p.k].length; });
  close(); box = document.createElement("div"); box.id = "hj1041box"; document.body.appendChild(box);
  var h = '<div class="in"><div class="hd"><b>💴 使えそうな補助金</b><button type="button" data-x>✕</button></div><div class="sub">見積の行から、使えそうな国の制度を集めました（' + AT + ' に国の資料で調べた内容）。<b>使えるかどうか・金額は、制度の窓口で必ず確かめてください。</b></div><div class="ls">';
  if (!keys.length) h += '<div class="hint">この見積には、当てはまりそうな行がありません（窓・断熱・トイレ・浴室・給湯器・手すり・段差など）</div>';
  keys.forEach(function(p){ var L = M[p.k], sum = L.reduce(function(a, x){ return a + (x.c || 0); }, 0);
    h += '<div class="pg"><div class="pn">' + esc(p.n) + '<span class="b">補</span></div><div class="nt">' + esc(p.note) + "</div>";
    if (p.k === "kaigo"){ var base = Math.min(200000, sum * 1.1); h += '<div class="es41">対象になりそうな工事 ' + fm(sum * 1.1) + "円（税込）→ 戻る額の目安 最大 " + fm(base * 0.9) + "円（1割負担の時。2割・3割負担は少なくなる）</div>"; }
    else h += '<div class="es41">対象になりそうな行の合計 ' + fm(sum * 1.1) + "円（税込）。補助額は要確認</div>";
    h += L.slice(0, 12).map(function(x){ return '<div class="it">・' + esc((x.place ? x.place + " " : "") + x.name) + "</div>"; }).join("") + (L.length > 12 ? '<div class="it">ほか ' + (L.length - 12) + "行</div>" : "");
    if (p.url) h += '<button type="button" class="lk" data-u="' + esc(p.url) + '">制度のページを開く</button>';
    h += "</div>"; });
  h += '</div><div class="ft">' + (keys.length ? '<button type="button" data-cp class="pri">お客さんに送る文をコピー</button>' : "") + "</div></div>";
  box.innerHTML = h;
  box.onclick = function(e){ var b = e.target.closest("button"); if (!b){ if (e.target === box) close(); return; }
    if (b.hasAttribute("data-x")) close();
    else if (b.dataset.u){ try { window.open(b.dataset.u, "_blank", "noopener"); } catch(x){ location.href = b.dataset.u; } }
    else if (b.hasAttribute("data-cp")){ var t = "【使えそうな補助金（ご参考）】\n" + keys.map(function(p){ return "\n■ " + p.n + "\n" + p.note; }).join("\n") + "\n\n※" + AT + " 時点の国の資料による目安です。使えるかどうか・金額は申請の前に確かめます。";
      var ok = function(){ try { toast("補助金の文をコピーしました"); } catch(x){} }; try { navigator.clipboard.writeText(t).then(ok, function(){ prompt("コピーしてください", t); }); } catch(x){ prompt("コピーしてください", t); } }
  };
}
(function(){ if (document.getElementById("hj1041css")) return; var c = document.createElement("style"); c.id = "hj1041css";
  c.textContent = "#hj1041box{position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}#hj1041box .in{background:#fff;width:100%;max-width:560px;max-height:92vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;padding:12px 14px calc(12px + env(safe-area-inset-bottom))}"
    + "#hj1041box .hd{display:flex;align-items:center;font-size:17px}#hj1041box .hd b{flex:1}#hj1041box .hd button{border:0;background:#f1f5f9;border-radius:10px;width:40px;height:40px;font-size:18px}#hj1041box .sub{font-size:12px;color:#6b7280;margin:4px 0 8px;line-height:1.5}#hj1041box .sub b{color:#b45309}"
    + "#hj1041box .ls{overflow:auto;flex:1}#hj1041box .pg{border:1px solid #e3e8ef;border-radius:12px;padding:10px;margin-bottom:8px}#hj1041box .pn{font-size:15px;font-weight:900;display:flex;align-items:center;gap:6px}#hj1041box .b{font-size:11px;background:#047857;color:#fff;border-radius:5px;padding:1px 5px}#hj1041box .nt{font-size:12px;color:#374151;margin-top:4px;line-height:1.6}#hj1041box .es41{font-size:13px;font-weight:800;margin:6px 0 4px;color:#1f2937}#hj1041box .it{font-size:12px;color:#4b5563}#hj1041box .lk{margin-top:6px;border:1.5px solid #1F6FB5;background:#fff;color:#1F6FB5;border-radius:8px;font:inherit;font-size:13px;font-weight:800;padding:5px 12px}#hj1041box .hint{font-size:12.5px;color:#6b7280;padding:10px 2px}"
    + "#hj1041box .ft{display:flex;margin-top:8px}#hj1041box .ft button{flex:1;min-height:46px;border-radius:11px;border:1.5px solid #1f2937;background:#1f2937;color:#fff;font:inherit;font-weight:800;font-size:14px}";
  document.head.appendChild(c); })();
window.HJ1041 = {open: open, match: match};
})();
