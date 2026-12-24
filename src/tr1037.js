// @block tr1037
/* ===== CAD-1036（翔伍 12/09「リフォームの便利な機能」・引き継ぎ 2-6）：職種ごとの拾い出し（職人さんに送る・金額なし）=====
   見積の画面の［👷 職人さんに送る］→ 職種を選ぶ（大工・解体・クロス・内装／電気／設備／建具・サッシ／左官／塗装／屋根／外壁／基礎／外構／そのほか）
   → その職種の行だけ、部屋ごとに「何を・どれだけ」（金額・単価は消す）→［LINEで送る文をコピー］［印刷・PDF］
   分け方は見積の工事の分け方（EST721 の CATS）から。内装仕上げの中は名前で分ける（フローリング・框・巾木＝大工、クロス・CF・フロアタイル＝クロス・内装、漆喰・珪藻土＝左官、塗装＝塗装）
   見積の計算は使うだけで、何も変えない */
(function(){
"use strict";
if (window.TR1037) return;
var TR = [
  ["daiku", "大工", ["構造材・金物", "合板・ボード", "大工手間", "断熱", "造作・階段"]],
  ["kaitai", "解体", ["解体・撤去・処分"]],
  ["cross", "クロス・内装", []],
  ["denki", "電気", ["電気", "空調・換気"]],
  ["setsubi", "設備", ["キッチン", "浴室・洗面", "トイレ", "給排水・給湯"]],
  ["tategu", "建具・サッシ", ["サッシ・窓", "玄関・外部ドア", "室内建具"]],
  ["sakan", "左官", []],
  ["toso", "塗装", []],
  ["yane", "屋根・板金", ["屋根・板金・雨樋"]],
  ["gaiheki", "外壁", ["外壁"]],
  ["kiso", "基礎", ["基礎工事"]],
  ["gaiko", "外構", ["外構"]],
  ["hoka", "そのほか", ["仮設工事", "清掃・そのほか"]]
];
function tradeOf(x){
  if (x.cat === "内装仕上げ"){ var n = x.name;
    if (x.wcg) return x.wcg === "塗り壁" ? "sakan" : /羽目板|腰壁パネル|天井材/.test(x.wcg) ? "daiku" : "cross";   /* CAD-1212：カタログの壁・天井は種類で（羽目板・腰壁・天井材＝大工、クロス・タイル・エコカラット＝クロス・内装） */
    if (/フローリング|無垢|ヘリンボーン|框|巾木|幅木|見切|畳寄せ|床 下地|根太|合板/.test(n)) return "daiku";   /* CAD-1139：「幅木」の字でも大工へ（前は「巾木」の字だけで、幅木の行がクロス・内装に入っていた） */
    if (/漆喰|珪藻土|聚楽|繊維壁|左官|モルタル/.test(n)) return "sakan";
    if (/塗装|塗り/.test(n)) return "toso";
    return "cross"; }
  if (x.cat === "諸経費・申請") return "";
  for (var i = 0; i < TR.length; i++) if (TR[i][2].indexOf(x.cat) >= 0) return TR[i][0];
  return "hoka";
}
function clean(s){   /* 金額・単価を消す（職人さんに見せる物） */
  return String(s || "").replace(/\s*[×x]\s*[\d,.]+\s*円(\s*\/\s*[^\s）)・]+)?/g, "").replace(/[（(]?定価[^）)・]*[）)]?/g, "").replace(/[\d,.]+\s*円(\/[^\s）)・]+)?/g, "").replace(/\s*[×x]\s*$/g, "").replace(/・\s*・/g, "・").replace(/^[・\s]+|[・\s]+$/g, "").trim();
}
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function rows(){ var R = window.EST721 && EST721._rowsFull ? EST721._rowsFull() : null; return Array.isArray(R) ? R : []; }
function group(){ var G = {}; rows().forEach(function(x){ var t = tradeOf(x); if (!t) return; (G[t] = G[t] || []).push(x); }); return G; }
function lineOf(x){ var q = clean(x.qty), sp = clean(x.spec); return x.name + (q ? "　" + q : "") + (sp && sp !== q ? "（" + sp + "）" : ""); }
function textOf(t, L){
  var nm = (TR.filter(function(z){ return z[0] === t; })[0] || [0, ""])[1], g = "";
  try { g = S.genba || ""; } catch(e){}
  var out = "【" + (g ? g + " " : "") + nm + "さんへ　拾い出し】\n", by = {}, ord = [];
  L.forEach(function(x){ var p = x.place || "家ぜんぶ"; if (!by[p]){ by[p] = []; ord.push(p); } by[p].push(x); });
  ord.forEach(function(p){ out += "\n■ " + p + "\n"; by[p].forEach(function(x){ out += "・" + lineOf(x) + "\n"; }); });
  return out + "\n※数量は図面からの拾い出しです。現場で確かめてください。";
}
var cur = "", box = null;
function close(){ if (box){ box.remove(); box = null; } }
function open(t){
  var G = group(), keys = TR.filter(function(z){ return G[z[0]] && G[z[0]].length; });
  if (!keys.length){ try { toast("見積の行がまだありません"); } catch(e){} return; }
  if (!t || !G[t]) t = cur && G[cur] ? cur : keys[0][0]; cur = t;
  close(); box = document.createElement("div"); box.id = "tr1037box";
  var L = G[t], by = {}, ord = []; L.forEach(function(x){ var p = x.place || "家ぜんぶ"; if (!by[p]){ by[p] = []; ord.push(p); } by[p].push(x); });
  box.innerHTML = '<div class="in"><div class="hd"><b>職人さんに送る</b><button type="button" data-x>✕</button></div>'
    + '<div class="sub">職種を選ぶと、その工事だけを部屋ごとに出します（金額・単価は入りません）</div>'
    + '<div class="tb">' + keys.map(function(z){ return '<button type="button" data-t="' + z[0] + '"' + (z[0] === t ? ' class="on"' : "") + ">" + z[1] + "<small>" + G[z[0]].length + "</small></button>"; }).join("") + "</div>"
    + '<div class="ls">' + ord.map(function(p){ return '<div class="pl">' + esc(p) + "</div>" + by[p].map(function(x){ var q = clean(x.qty), sp = clean(x.spec); return '<div class="it"><div class="n">' + esc(x.name) + (q ? '<span class="q">' + esc(q) + "</span>" : "") + "</div>" + (sp && sp !== q ? '<div class="s">' + esc(sp) + "</div>" : "") + "</div>"; }).join(""); }).join("") + "</div>"
    + '<div class="ft"><button type="button" data-cp class="pri">LINEで送る文をコピー</button><button type="button" data-pr>印刷・PDF</button></div></div>';
  document.body.appendChild(box);
  box.addEventListener("click", function(e){
    var b = e.target.closest("button"); if (!b) { if (e.target === box) close(); return; }
    if (b.hasAttribute("data-x")) close();
    else if (b.dataset.t) open(b.dataset.t);
    else if (b.hasAttribute("data-cp")){ var tx = textOf(t, L), ok = function(){ try { toast("コピーしました。LINEに貼ってください"); } catch(x){} }; try { navigator.clipboard.writeText(tx).then(ok, function(){ prompt("コピーしてください", tx); }); } catch(x){ prompt("コピーしてください", tx); } }
    else if (b.hasAttribute("data-pr")){ var w = null; try { w = window.open("", "_blank"); } catch(x){} var tx2 = textOf(t, L);
      if (!w){ try { navigator.clipboard.writeText(tx2); toast("印刷の画面を開けなかったので、文をコピーしました"); } catch(x){} return; }
      w.document.write('<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>拾い出し</title><style>body{font-family:system-ui,sans-serif;font-size:12pt;margin:18mm 15mm;line-height:1.6}h1{font-size:15pt;margin:0 0 8px}pre{white-space:pre-wrap;font:inherit}</style></head><body><pre>' + esc(tx2) + "</pre><script>setTimeout(function(){window.print()},300)<\/script></body></html>"); w.document.close(); }
  });
}
(function(){ if (document.getElementById("tr1037css")) return; var c = document.createElement("style"); c.id = "tr1037css";
  c.textContent = "#tr1037box{position:fixed;inset:0;z-index:2147483400;background:rgba(15,23,42,.45);display:flex;align-items:flex-end;justify-content:center}#tr1037box .in{background:#fff;width:100%;max-width:560px;max-height:92vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;padding:12px 14px calc(12px + env(safe-area-inset-bottom))}"
    + "#tr1037box .hd{display:flex;align-items:center;font-size:17px}#tr1037box .hd b{flex:1}#tr1037box .hd button{border:0;background:#f1f5f9;border-radius:10px;width:40px;height:40px;font-size:18px}#tr1037box .sub{font-size:12px;color:#6b7280;margin:4px 0 8px}"
    + "#tr1037box .tb{display:flex;flex-wrap:wrap;gap:6px}#tr1037box .tb button{border:1.5px solid #d5dde8;background:#fff;border-radius:10px;padding:6px 10px;font:inherit;font-size:13.5px;font-weight:800;color:#18202a}#tr1037box .tb button small{margin-left:4px;font-size:11px;color:#6b7280}#tr1037box .tb button.on{background:#1f2937;border-color:#1f2937;color:#fff}#tr1037box .tb button.on small{color:#cbd5e1}"
    + "#tr1037box .ls{overflow:auto;margin-top:8px;flex:1;border-top:1px solid #eef1f5}#tr1037box .pl{font-size:13px;font-weight:900;color:#1f2937;background:#f3f6fb;padding:5px 8px;margin-top:8px;border-radius:6px}#tr1037box .it{padding:6px 4px;border-bottom:1px solid #f1f5f9}#tr1037box .it .n{font-size:14px;font-weight:700;display:flex;gap:8px}#tr1037box .it .q{margin-left:auto;white-space:nowrap;color:#1f2937}#tr1037box .it .s{font-size:11.5px;color:#6b7280;margin-top:1px}"
    + "#tr1037box .ft{display:flex;gap:8px;margin-top:10px}#tr1037box .ft button{flex:1;min-height:48px;border-radius:11px;border:1.5px solid #d5dde8;background:#fff;font:inherit;font-weight:800;font-size:14px}#tr1037box .ft button.pri{background:#1f2937;border-color:#1f2937;color:#fff}";
  document.head.appendChild(c); })();
window.TR1037 = {open: open, close: close, group: group, textOf: textOf, clean: clean, tradeOf: tradeOf};   /* CAD-1139：tradeOf＝工事台帳の費目分け（KD1139）でも同じ職種の分け方を使う */
})();
