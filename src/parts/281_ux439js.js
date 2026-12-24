
/* ===== CAD-439（Opus）：A 実際の原価と比べて自分の基準を作る ／ B 図面の写真をAIに読ませて家を作る。翔伍「お願いします」（2026-11-20）。
   A：見積（⑤）に「⚖ 実際の原価と比べる」。工事の種類（見積の見出しごと）に アプリ／実際／差。合わせると、その種類の倍率を「あなたの基準」(PR.adj437) として単価と一緒に保存し、次の見積からその倍率をかける。
      比べた記録 (PR.cal437) を残し、2軒以上あれば種類ごとの平均のずれも出す。「基準を元に戻す」で倍率を消せる。
   B：①描くに「🤖 図面の写真から作る」。AIに渡す頼み方をコピー → AIの答え（JSON）を貼る → 中身を確かめて（おかしい所・AIが自信のない所を出す）→ 入れる（戻すで元に戻る）。
      アプリにAIは入っていない（お客さんの好きなAIでよい）。 */
(function(){
  "use strict";
  var css = document.createElement("style");
  css.textContent = ".ov439{position:fixed;inset:0;z-index:2147483640;background:#fff;display:flex;flex-direction:column;font-size:14px}"
    + ".ov439 .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #d5dbe3}.ov439 .hd b{flex:1;font-size:17px}"
    + ".ov439 .bd{flex:1;overflow:auto;padding:10px 12px}.ov439 .ft{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #d5dbe3;flex-wrap:wrap}"
    + ".ov439 button{min-height:44px;border-radius:10px;border:1.5px solid #1a73e8;background:#fff;color:#1a73e8;font-weight:900;font-size:14px;padding:0 12px}.ov439 button.pri{background:#1a73e8;color:#fff}"
    + ".ov439 table{width:100%;border-collapse:collapse}.ov439 td,.ov439 th{border-bottom:1px solid #e3e8ef;padding:6px 4px;text-align:right}.ov439 td:first-child,.ov439 th:first-child{text-align:left}"
    + ".ov439 input[type=text],.ov439 input[type=number]{width:100%;min-height:40px;font-size:16px;border:1px solid #c7cfd9;border-radius:8px;padding:0 8px;box-sizing:border-box;text-align:right}"
    + ".ov439 textarea,.ov439 input{font-size:16px!important}.ov439 textarea{width:100%;min-height:200px;font-size:16px;border:1px solid #c7cfd9;border-radius:8px;padding:8px;box-sizing:border-box}"
    + ".ov439 .note{color:#546e7a;font-size:12.5px;line-height:1.6}.ov439 .bad{color:#C62828;font-weight:800}.ov439 .ok{color:#2e7d32;font-weight:800}"
    + "#cal439btn,#imp439btn{width:100%;min-height:48px;border-radius:12px;border:2px solid #1a73e8;background:#fff;color:#1a73e8;font-size:15px;font-weight:900;margin:8px 0}";
  document.head.appendChild(css);
  function ov(title){ var d = document.createElement("div"); d.className = "ov439"; d.innerHTML = '<div class="hd"><b>' + title + '</b><button type="button" class="x">閉じる</button></div><div class="bd"></div><div class="ft"></div>'; document.body.appendChild(d); d.querySelector(".x").onclick = function(){ d.remove(); }; return d; }
  var yen = function(v){ return fmt(Math.round(v)) + "円"; };
  /* ---------- A：あなたの基準（倍率）を見積にかける ---------- */
  function secOf(rows){ var cur = "その他", out = []; rows.forEach(function(r){ if (r.grp){ cur = String(typeof r.grp === "string" ? r.grp : (r.name || "その他")).replace(/^[■◆●\s]+/, "").slice(0, 24); return; } out.push([cur, r]); }); return out; }
  if (typeof calc === "function" && !calc.__a439){
    var c0 = calc;
    calc = function(){
      var C = c0.apply(this, arguments);
      try {
        var A = PR.adj437; if (!C || !C.rows || !A) return C;
        var keys = Object.keys(A).filter(function(k){ return A[k] && Math.abs(A[k] - 1) > 0.001; }); if (!keys.length) return C;
        var before = 0, after = 0;
        secOf(C.rows).forEach(function(e){ var f = A[e[0]], r = e[1]; if (!f || !(r.cost > 0) || r.gyo1000) return; before += r.cost; r.cost = r.cost * f; after += r.cost; r.adj437 = f; });
        var d = after - before; if (d && C.genka > 0){ var k = (C.genka + d) / C.genka; C.genka += d; if (C.genkaReal) C.genkaReal += d; if (C.mitsu) C.mitsu *= k; }
      } catch(e){}
      return C;
    };
    calc.__a439 = true;
  }
  function calOpen(){
    var C = calc(), S2 = {}, order = [];
    secOf(C.rows).forEach(function(e){ var r = e[1]; if (!(r.cost > 0) || r.note) return; if (!S2[e[0]]){ S2[e[0]] = {app: 0, rows: []}; order.push(e[0]); } S2[e[0]].app += r.cost; S2[e[0]].rows.push(r); });
    var d = ov("⚖ 実際の原価と比べる"), bd = d.querySelector(".bd"), ft = d.querySelector(".ft"), A = PR.adj437 || {};
    var h = '<p class="note" style="margin:0 0 8px">この家で実際にかかった原価を入れてください。合計だけでも、分かる種類だけでもかまいません。差の大きい種類を押すと、中の行が見られます。</p>'
      + '<label class="note">実際の原価（合計）</label><input type="number" inputmode="numeric" id="act439" placeholder="例：4800000">'
      + '<table style="margin-top:10px"><tr><th>工事の種類</th><th>アプリ</th><th style="width:34%">実際</th><th>差</th></tr>';
    order.forEach(function(k, i){ var s = S2[k]; h += '<tr><td><a href="#" data-s="' + i + '" style="color:#1a73e8;font-weight:800">' + k + '</a>' + (A[k] && Math.abs(A[k] - 1) > 0.001 ? '<br><small class="note">基準 ×' + A[k].toFixed(2) + '</small>' : '') + '</td><td>' + fmt(Math.round(s.app)) + '</td><td><input type="number" inputmode="numeric" data-i="' + i + '" placeholder="—"></td><td data-df="' + i + '">—</td></tr>'; });
    h += '<tr><th>合計</th><th>' + fmt(Math.round(C.genka)) + '</th><th></th><th id="dft439">—</th></tr></table><div id="rows439" style="margin-top:10px"></div>';
    var hist = PR.cal437 || []; if (hist.length >= 2){ var avg = {}; hist.forEach(function(x){ Object.keys(x.secs || {}).forEach(function(k){ var v = x.secs[k]; if (v[0] > 0 && v[1] > 0){ avg[k] = avg[k] || []; avg[k].push(v[1] / v[0]); } }); });
      h += '<h4 style="margin:14px 0 4px">これまで ' + hist.length + '軒の平均のずれ</h4><div class="note">' + Object.keys(avg).map(function(k){ var a = avg[k].reduce(function(p, q){ return p + q; }, 0) / avg[k].length; return k + "：" + (a >= 1 ? "+" : "") + Math.round((a - 1) * 100) + "%（" + avg[k].length + "軒）"; }).join("<br>") + '</div>'; }
    bd.innerHTML = h;
    var diff = function(){
      var tot = +bd.querySelector("#act439").value || 0, sumIn = 0;
      order.forEach(function(k, i){ var v = +bd.querySelector('[data-i="' + i + '"]').value || 0, td = bd.querySelector('[data-df="' + i + '"]'); sumIn += v; if (v > 0){ var p = Math.round((v / S2[k].app - 1) * 100); td.innerHTML = '<span class="' + (Math.abs(p) >= 15 ? "bad" : "ok") + '">' + (p >= 0 ? "+" : "") + p + "%</span>"; } else td.textContent = "—"; });
      var t = tot || sumIn, el = bd.querySelector("#dft439"); if (t > 0){ var p = Math.round((t / C.genka - 1) * 100); el.innerHTML = '<span class="' + (Math.abs(p) >= 10 ? "bad" : "ok") + '">' + (p >= 0 ? "+" : "") + p + "%</span>"; } else el.textContent = "—";
    };
    bd.querySelectorAll("input").forEach(function(i){ i.oninput = diff; });
    bd.querySelectorAll("[data-s]").forEach(function(a){ a.onclick = function(ev){ ev.preventDefault(); var k = order[+a.dataset.s], s = S2[k];
      bd.querySelector("#rows439").innerHTML = '<h4 style="margin:6px 0">' + k + ' の中身（金額の大きい順）</h4><table>' + s.rows.slice().sort(function(p, q){ return q.cost - p.cost; }).slice(0, 12).map(function(r){ return '<tr><td>' + r.name + '<br><small class="note">' + (r.q || r.qty || "") + (r.avg ? "　仮の単価" : "　あなたの単価") + '</small></td><td>' + fmt(Math.round(r.cost)) + '</td></tr>'; }).join("") + '</table><p class="note">「仮の単価」の行が違いの元になりやすいです。見積の画面で行を押すと単価を直せます。</p>'; }; });
    var rec = function(fac){ var secs = {}; order.forEach(function(k, i){ var v = +bd.querySelector('[data-i="' + i + '"]').value || 0; secs[k] = [S2[k].app, v || (fac ? S2[k].app * fac : 0)]; }); PR.cal437 = (PR.cal437 || []).concat([{d: new Date().toISOString().slice(0, 10), g: S.genba || "", app: C.genka, act: +bd.querySelector("#act439").value || 0, secs: secs}]).slice(-30); };
    var bA = document.createElement("button"); bA.className = "pri"; bA.textContent = "入れた種類だけ合わせる";
    bA.onclick = function(){ var n = 0; PR.adj437 = PR.adj437 || {}; order.forEach(function(k, i){ var v = +bd.querySelector('[data-i="' + i + '"]').value || 0; if (v > 0){ var base = S2[k].app / (PR.adj437[k] || 1); PR.adj437[k] = +(v / base).toFixed(4); n++; } }); if (!n){ toast("種類ごとの実際の金額を入れてください"); return; } rec(0); saveP(); d.remove(); try { go(5); } catch(e){} toast(n + "種類を、あなたの基準に合わせました"); };
    var bT = document.createElement("button"); bT.textContent = "合計に合わせる（全部同じ割合）";
    bT.onclick = function(){ var t = +bd.querySelector("#act439").value || 0; if (!(t > 0)){ toast("実際の原価（合計）を入れてください"); return; } var f = t / C.genka; PR.adj437 = PR.adj437 || {}; order.forEach(function(k){ PR.adj437[k] = +(((PR.adj437[k] || 1)) * f).toFixed(4); }); rec(f); saveP(); d.remove(); try { go(5); } catch(e){} toast("全部を ×" + f.toFixed(2) + " にしました（あなたの基準）"); };
    var bR = document.createElement("button"); bR.textContent = "基準を元に戻す"; bR.onclick = function(){ PR.adj437 = {}; saveP(); d.remove(); try { go(5); } catch(e){} toast("あなたの基準（倍率）を消しました"); };
    ft.appendChild(bA); ft.appendChild(bT); ft.appendChild(bR);
  }
  /* ---------- B：AIに読ませる ---------- */
  var PROMPT = [
    "あなたは日本の木造住宅の図面を読む係です。添付した図面（平面図・矩計図・立面図など）を読み、下のJSONだけを返してください（説明文は不要）。",
    "・単位はmm。平面の座標は、建物の外形の左上を(0,0)、右がx、下がyのプラス。",
    "・壁の線は柱の芯（通り芯）で。図面に寸法が書いてある所はその数字を使い、推測した所は unsure に書く。",
    "・寸法線の数字（通り芯の間の寸法）を先に全部読み、壁・窓・ドアの位置はその数字の足し算で決める（目分量で決めない）。寸法線の数字の合計が、全体の寸法と合うか確かめる。",
    "・読めない項目は null にする（でっち上げない）。",
    "・壁は図面で実際に壁がある所だけ。部屋の続き（LDKと廊下など）・土間とホールの境目は壁にしない。",
    "・2階の外形が1階と違う時（玄関の上に2階がかぶる・2階がはね出す・2階が小さい等）は、outline2 に2階の外形の角を書く。同じなら outline2 は書かない。",
    "・階段は壁で囲み、上り口（下りる所）に type \"opening\"（建具の無い開口）を置く。2階建てなら1階と2階の両方の階段に。",
    "・階段の上り口は、図面の「UP」（1階）・「DN」（2階）の字と矢印の根元の所。踏板の線が途中で曲がる（回り階段）時は、曲がった先の、廊下や部屋に出る所が上り口。分からなければ unsure に「階段の上り口」と書く。",
    "・階段のある所の部屋名は、1階も2階も必ず「階段」と書く（「階段室」「吹抜」などにしない）。",
    "・窓とドアは、それぞれ実際にある壁の位置に。2階の窓は floors2 に入れる（1階に入れない）。",
    "・ドアの見分け方：開き戸は扇形（4分の1の円）の線＝door。引き戸は壁に沿った細い線や矢印＝sliding。クローゼットの折れ戸は、くの字・ギザギザの線＝folding。勝手口は backdoor。玄関ドアは entrance。",
    "・壁はドアの所で切らない。ドアの幅の分も含めて1本の線で通し、ドアの x,y はその壁の線の上に置く。",
    "・写真が横向き・逆さの時は、文字が読める向きに直してから読む。",
    "・日本の木造は910mm（半間455mm）の升目が基本。寸法が書いていない図面（販売図面・手書き）は、書いてある面積（1階・2階の㎡）と帖数から910の升目に合わせて寸法を決め、unsure に「寸法は面積から出した」と書く。",
    "・壁が無くても名前の違う部屋の境目（LDKと洗面、ホールと廊下など）は borders に書く（walls には入れない）。玄関の土間と廊下・ホールの境目（框の線）も borders に。",
    "・クローゼット・押入・物入・パントリーなどの収納も walls で囲み、rooms に名前を入れる。扉は収納の前の壁に置く（折れ戸は folding）。",
    "・囲まれた所には全部 rooms で名前を付ける（名前の無い囲みを残さない）。rooms には図面に書いてある帖数を jo に入れる（例 5.2）。",
    "・引き戸は枚数を panels に（片引き 1・引違い 2・3枚 3・4枚引違い 4）。戸が無く開いている所は opening。",
    "・面積が書いてあれば、1階を area1、2階を area2（㎡）に。外の窓が描かれていない壁は unsure に書く。",
    "・ドアの読み落としが一番多い。全部書いたあと、rooms を上から1つずつ見て、その部屋の壁（または borders）に入口（door・sliding・folding・opening・entrance・backdoor）が1つ以上あるか確かめる。無い部屋は、図面のその部屋をもう一度よく見て探す。トイレ・洗面・浴室・クローゼット・押入・物入の扉は小さくて見落としやすい。図面に本当に描かれていない時だけ、unsure に「○○の入口が見つからない」と書く。",
    "・窓の記号（16509・07409 など5けたの数字）は呼び寸法。前の3けた＝幅（036→405、060→640、069→730、074→780、078→820、114→1185、119→1235、128→1320、133→1370、150→1540、160→1640、165→1690、176→1800、180→1845、186→1900、256→2600）、後ろの2けた＝高さ（03→370、05→570、07→770、09→970、11→1170、13→1370、15→1570、18→1830、20→2030、22→2230）。書いてあれば、w・h はこの数字にする。",
    "・シャッターや雨戸の付いた窓は \"acc\":\"shutter\"、面格子の付いた窓は \"acc\":\"grille\" を付ける。",
    "・腰の高さの低い壁（腰壁・カウンターの壁。ほかの壁と色や線の太さが違う・「H=1000」などの字がある）は、walls でなく low_walls に書く。5つ目の数字は高さ（書いていなければ 1000）。",
    "・描いてある設備は equipment に書く：便器 toilet・キッチン kitchen・洗面化粧台 washbasin・手洗い器 handwash・浴室（ユニットバス）bath・洗濯機の防水パン washer・下駄箱 shoebox。x,y は物の真ん中、w は壁に沿った長さ（キッチンは間口）。図面に描いていない物は書かない。",
    "・窓も同じ。外壁に面した居室（LDK・洋室・和室など）に窓が1つも無い時は、図面のその部屋の外壁をもう一度見て探す。",
    "{",
    '  "v": 1,',
    '  "name": "現場名（分かれば）",',
    '  "floors": 1 または 2,',
    '  "dims": true,                                          // 壁・窓・ドアの位置を、寸法線の数字から決めた時は true。目分量や面積から出した時は false',
    '  "outline": [[0,0],[10010,0],[10010,7280],[0,7280]],   // 1階の外形の角を時計回りに',
    '  "outline2": [[0,0],[10010,0],[10010,7280],[0,7280]],  // 2階の外形（1階と違う時だけ。2階が玄関の上にかぶる・はね出す等。座標は1階と同じ基準）',
    '  "walls": [[x1,y1,x2,y2], ...],                         // 間仕切り（縦か横の直線）',
    '  "borders": [[x1,y1,x2,y2], ...],                       // 壁の無い部屋の境目（LDKと洗面など。縦か横の直線）',
    '  "low_walls": [[x1,y1,x2,y2,1000], ...],                // 腰壁など低い壁（縦か横の直線・5つ目は高さ）',
    '  "equipment": [{"type":"toilet|kitchen|washbasin|handwash|bath|washer|shoebox","x":4900,"y":400,"w":400}, ...],  // 描いてある設備',
    '  "rooms": [{"name":"洋室","x":1820,"y":1820,"jo":6}, ...],  // 部屋名と、部屋の中の1点と、図面の帖数',
    '  "openings": [{"type":"window|sweep|door|sliding|folding|entrance|backdoor|opening","x":1200,"y":0,"w":1690,"h":970}, ...],  // 窓・掃き出し・室内ドア・引戸・折れ戸・玄関・勝手口・戸の無い開口。x,yは壁の上の開口の中心。引き戸は "panels":2 など枚数も',
    '  "ceiling": 2400,                                        // 天井高',
    '  "heights": {"story1":2900,"story2":2800,"ceiling2":2400},  // 矩計図・断面図から：1階の階高（1FL〜2FL）、2階の階高（2FL〜軒桁の上端）、2階の天井高。読めなければ書かない',
    '  "roof": {"shape":"kiri|yose|kata|riku|irimoya|maneki","pitch":4,"eave":450,"verge":300,"ridge":"x|y","material":"metal|slate|tile"},  // pitchは寸（4寸=4）、ridgeは棟の向き（xが横）',
    '  "foundation": {"type":"beta|nuno","height":400},',
    '  "exterior": "siding|metal|plaster",',
    '  "floor_changes": [{"type":"doma","rect":[x0,y0,x1,y1]}],   // 土間など、壁は無いが床だけ変わる所（壁にしない）',
    '  "floors2": {"walls":[...], "borders":[...], "low_walls":[...], "equipment":[...], "rooms":[...], "openings":[...], "floor_changes":[...]},  // 2階建ての時の2階（座標は1階と同じ基準）',
    '  "total_area": 72.87,                                    // 延床面積（㎡、書いてあれば）',
    '  "area1": 41.4, "area2": 31.47,                          // 1階・2階の床面積（㎡、書いてあれば）',
    '  "unsure": ["自信のない所を日本語で1行ずつ"]',
    "}"
  ].join("\n");
  function parse(txt){
    var t = String(txt || "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    var i = t.indexOf("{"), j = t.lastIndexOf("}"); if (i < 0 || j < i) throw new Error("JSONが見つかりません");
    t = t.slice(i, j + 1).replace(/\/\/[^\n"]*$/gm, "");
    return JSON.parse(t);
  }
  function checkD(D){
    var bad = [], warn = [], o = D.outline;
    if (!Array.isArray(o) || o.length < 4) bad.push("外形（outline）の角が4つ未満です");
    else {
      for (var i = 0; i < o.length; i++){ var a = o[i], b = o[(i + 1) % o.length]; if (Math.abs(a[0] - b[0]) > 30 && Math.abs(a[1] - b[1]) > 30) bad.push("外形の" + (i + 1) + "番目の辺が斜めです（縦か横の直線にしてください）"); }
      var ar = 0; o.forEach(function(p, k){ var q = o[(k + 1) % o.length]; ar += p[0] * q[1] - q[0] * p[1]; }); ar = Math.abs(ar) / 2e6;
      var ar2 = 0; try { if (Array.isArray(D.outline2) && D.outline2.length >= 3){ var o2 = D.outline2; for (var q2 = 0; q2 < o2.length; q2++){ var u2 = o2[q2], v2 = o2[(q2 + 1) % o2.length]; ar2 += u2[0] * v2[1] - v2[0] * u2[1]; } ar2 = Math.abs(ar2) / 2e6; } } catch(e){ ar2 = 0; }   /* CAD-820：2階の外形が別にある時は、その広さで比べる（前は1階×2で比べて、2階が小さい家で「16%違う」と出ていた） */
      if (D.total_area){ var fl = (D.floors === 2 ? 2 : 1), tot = fl === 2 ? ar + (ar2 > 0 ? ar2 : ar) : ar, dd = Math.abs(tot - D.total_area) / D.total_area; if (dd > 0.08) warn.push("外形の面積 " + (fl === 2 ? ar.toFixed(1) + "＋" + (ar2 > 0 ? ar2 : ar).toFixed(1) + "＝" + tot.toFixed(1) : ar.toFixed(1)) + "㎡ と延床 " + D.total_area + "㎡ が " + Math.round(dd * 100) + "% 違います"); }
      D.__area = ar;
    }
    (D.walls || []).forEach(function(w, k){ if (!Array.isArray(w) || w.length < 4) bad.push("間仕切り " + (k + 1) + " の形が違います"); else if (Math.abs(w[0] - w[2]) > 30 && Math.abs(w[1] - w[3]) > 30) warn.push("間仕切り " + (k + 1) + " が斜めなので入れません"); });
    if (!D.rooms || !D.rooms.length) warn.push("部屋名がありません");
    /* CAD-1089：入れる前に分かる読み落とし（階段の部屋・ドアが1つも無い階） */
    try { var st1089 = function(L){ return (Array.isArray(L) ? L : []).some(function(r){ return r && /階段/.test(String(r.name || "")); }); }, dr1089 = function(L){ return (Array.isArray(L) ? L : []).filter(function(o){ return o && !/^(window|sweep)$/.test(String(o.type || "")); }).length; };
      if (D.floors === 2 && D.floors2){ if (!st1089(D.rooms)) warn.push("2階建てなのに、1階に「階段」の部屋がありません（入れた後、階段を置けません）"); if (!st1089(D.floors2.rooms)) warn.push("2階建てなのに、2階に「階段」の部屋がありません");
        if ((D.floors2.rooms || []).length > 1 && !dr1089(D.floors2.openings)) warn.push("2階にドアが1つもありません（AIがドアを読み落としています）"); }
      if ((D.rooms || []).length > 1 && !dr1089(D.openings)) warn.push("1階にドアが1つもありません（AIがドアを読み落としています）"); } catch(e){}
    try { var oA = (D.outline || []).map(function(p){ return [+p[0], +p[1]]; }), aa = 0; oA.forEach(function(p, k){ var q = oA[(k + 1) % oA.length]; aa += p[0] * q[1] - q[0] * p[1]; }); aa = Math.abs(aa) / 2e6;
      if (+D.area1 > 0 && aa > 0 && Math.abs(aa - D.area1) / D.area1 > 0.05) warn.push("外形の広さ " + aa.toFixed(1) + "㎡ と、図面に書いてある1階の面積 " + D.area1 + "㎡ が " + Math.round(Math.abs(aa - D.area1) / D.area1 * 100) + "% 違います（上の［書いてある面積で］で合わせられます）"); } catch(e){}   /* CAD-820 */
    return {bad: bad, warn: warn};
  }
  function pickS(cat, name, w, h){ var L = SASH.filter(function(s){ return s.cat === cat && (!name || s.name === name); }); if (!L.length) L = SASH.filter(function(s){ return s.cat === cat; }); if (!L.length) return null; L.sort(function(p, q){ return Math.abs(p.w - w) - Math.abs(q.w - w) || (h > 0 ? Math.abs(p.h - h) - Math.abs(q.h - h) : 0); }); return L[0]; }
  function applyD(D){
    /* CAD-454：図面から読んだ寸法を、柱の割り付けにそろえる。外形は227.5、間仕切りは455（外壁の線にはぴったり合わせる）。
       AIの読みの数十mmのずれで、455より狭い柱の間や半端な位置の柱ができないように */
    try { (function(){ var O = D.outline || []; if (O.length < 3) return; var mx = Math.min.apply(null, O.map(function(p){ return +p[0]; })), my = Math.min.apply(null, O.map(function(p){ return +p[1]; }));
      var sn = function(v, o, m){ return o + Math.round((v - o) / m) * m; };
      D.outline = O.map(function(p){ return [sn(+p[0], mx, 227.5), sn(+p[1], my, 227.5)]; });
      var ex = D.outline.map(function(p){ return p[0]; }), ey = D.outline.map(function(p){ return p[1]; });
      /* CAD-1215（12/24。今のOpusで試した結果）：寸法線の数字から読んだ図面（dims:true）は、読んだ位置を大事にする。升目との差が60以内なら升目にそろえ、それより離れていたら読んだ数字のまま。
         前は何でも455の升目に動かしていて、数mmまで合っていた窓が200mmもずれていた（翔伍の決まり「窓は自由」） */
      var DM = D.dims === true, r5 = function(v){ return Math.round(v / 5) * 5; };
      var sw = function(v, o, edges){ var g = sn(v, o, 455), best = g; if (DM && Math.abs(g - v) > 60){ var g2 = sn(v, o, 227.5); best = Math.abs(g2 - v) <= 60 ? g2 : r5(v); } edges.forEach(function(e){ if (Math.abs(e - v) < Math.abs(best - v) && Math.abs(e - v) <= 240) best = e; }); return best; };
      var fixW = function(W){ return (W || []).map(function(w){ if (!Array.isArray(w) || w.length < 4) return w; return [sw(+w[0], mx, ex), sw(+w[1], my, ey), sw(+w[2], mx, ex), sw(+w[3], my, ey)]; }); };
      D.walls = fixW(D.walls); if (D.floors2 && D.floors2.walls) D.floors2.walls = fixW(D.floors2.walls);
      /* CAD-747：壁の端と外壁（または別の壁）の間のすき間に、開口・ドア・引き戸が描いてある時は、AI が開口の所を壁なしで読んだ物なので、壁をつないで開口にする（綾羅木の2階：下り口の所が抜けて、階段と洋室①が1つの部屋になっていた） */
      var closeGap = function(W, O2){
        if (!Array.isArray(W) || !Array.isArray(O2)) return W;
        var ops = O2.filter(function(o){ return o && /^(opening|door|sliding|folding|backdoor)$/.test(o.type) && isFinite(+o.x) && isFinite(+o.y); });
        /* CAD-1089（綾羅木の1階：トイレの戸の所で壁が二重になり、戸が壁の裏に隠れていた）：
           ・1本ずつ順に直し、直した壁を次の壁が見る（前は元の並びだけ見ていたので、すき間の両側の壁が両方伸びて重なった）
           ・同じ線の上の別の壁が、もうそのすき間を埋めている時は伸ばさない（前は [3640-4550] がある所へ [4550-6370] を伸ばして二重にしていた）
           ・同じ線の上の別の壁の端も「止まる所」に入れる（戸の所で壁が2本に切れている時、つないで1本にする） */
        var out = W.map(function(w){ return Array.isArray(w) ? w.slice() : w; });
        out.forEach(function(w, wi){
          if (!Array.isArray(w) || w.length < 4) return; var hz = Math.abs(w[1] - w[3]) < 1, vt = Math.abs(w[0] - w[2]) < 1; if (!hz && !vt) return;
          var at = hz ? w[1] : w[0], a = hz ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]), b = hz ? Math.max(w[0], w[2]) : Math.max(w[1], w[3]);
          var stops = (hz ? ex : ey).slice(), same = [];
          out.forEach(function(q, qi){ if (!Array.isArray(q) || q.length < 4 || qi === wi) return; var qh = Math.abs(q[1] - q[3]) < 1, qv = Math.abs(q[0] - q[2]) < 1;
            if (hz ? qv : qh){ var lo = hz ? Math.min(q[1], q[3]) : Math.min(q[0], q[2]), hi = hz ? Math.max(q[1], q[3]) : Math.max(q[0], q[2]); if (at >= lo - 1 && at <= hi + 1) stops.push(hz ? q[0] : q[1]); }
            else if ((hz ? qh : qv) && Math.abs((hz ? q[1] : q[0]) - at) <= 2){ var qa = hz ? Math.min(q[0], q[2]) : Math.min(q[1], q[3]), qb = hz ? Math.max(q[0], q[2]) : Math.max(q[1], q[3]); same.push([qa, qb]); stops.push(qa, qb); } });
          var gapOp = function(lo, hi){ return ops.some(function(o){ var u = hz ? +o.x : +o.y, v = hz ? +o.y : +o.x; return Math.abs(v - at) <= 240 && u > lo && u < hi; }); };
          var covered = function(lo, hi){ return same.some(function(sg){ return Math.min(hi, sg[1]) - Math.max(lo, sg[0]) > 1; }); };
          var left = stops.filter(function(x){ return x < a - 1 && a - x <= 1200; }).sort(function(x, y){ return y - x; })[0], right = stops.filter(function(x){ return x > b + 1 && x - b <= 1200; }).sort(function(x, y){ return x - y; })[0];
          if (left != null && gapOp(left, a) && !covered(left, a)) a = left; if (right != null && gapOp(b, right) && !covered(b, right)) b = right;
          out[wi] = hz ? [a, at, b, at] : [at, a, at, b];
        });
        return out;
      };
      /* CAD-1089：AIが同じ線の上に重ねて書いた壁は、1本にまとめる（重なった壁は二重に数える・戸が裏に隠れる）。端と端が付いているだけの壁はそのまま */
      var mergeCol = function(W){
        if (!Array.isArray(W)) return W; var L = W.map(function(w){ return Array.isArray(w) ? w.slice() : w; }), again = true;
        while (again){ again = false;
          for (var i = 0; i < L.length && !again; i++){ var w = L[i]; if (!Array.isArray(w) || w.length < 4) continue; var hz = Math.abs(w[1] - w[3]) < 1, vt = Math.abs(w[0] - w[2]) < 1; if (!hz && !vt) continue;
            for (var j = i + 1; j < L.length; j++){ var q = L[j]; if (!Array.isArray(q) || q.length < 4) continue; if (hz ? Math.abs(q[1] - q[3]) >= 1 : Math.abs(q[0] - q[2]) >= 1) continue; if (Math.abs((hz ? q[1] : q[0]) - (hz ? w[1] : w[0])) > 2) continue;
              var a = hz ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]), b = hz ? Math.max(w[0], w[2]) : Math.max(w[1], w[3]), qa = hz ? Math.min(q[0], q[2]) : Math.min(q[1], q[3]), qb = hz ? Math.max(q[0], q[2]) : Math.max(q[1], q[3]);
              if (Math.min(b, qb) - Math.max(a, qa) <= 1) continue;
              var na = Math.min(a, qa), nb = Math.max(b, qb), at = hz ? w[1] : w[0]; L[i] = hz ? [na, at, nb, at] : [at, na, at, nb]; L.splice(j, 1); again = true; break; } } }
        return L;
      };
      /* 壁と同じ所に書かれた「壁の無い境目」は捨てる（壁が勝つ） */
      var dropBd = function(B, W){ if (!Array.isArray(B) || !Array.isArray(W)) return B; return B.filter(function(q){ if (!Array.isArray(q) || q.length < 4) return true; var hz = Math.abs(q[1] - q[3]) < 31, vt = Math.abs(q[0] - q[2]) < 31; if (!hz && !vt) return true;
        var at = hz ? q[1] : q[0], a = hz ? Math.min(q[0], q[2]) : Math.min(q[1], q[3]), b = hz ? Math.max(q[0], q[2]) : Math.max(q[1], q[3]);
        return !W.some(function(w){ if (!Array.isArray(w) || w.length < 4) return false; if (hz ? Math.abs(w[1] - w[3]) >= 1 : Math.abs(w[0] - w[2]) >= 1) return false; if (Math.abs((hz ? w[1] : w[0]) - at) > 60) return false; var wa = hz ? Math.min(w[0], w[2]) : Math.min(w[1], w[3]), wb = hz ? Math.max(w[0], w[2]) : Math.max(w[1], w[3]); return wa <= a + 60 && wb >= b - 60; }); }); };
      D.walls = mergeCol(closeGap(mergeCol(D.walls), D.openings)); if (D.floors2 && D.floors2.walls) D.floors2.walls = mergeCol(closeGap(mergeCol(D.floors2.walls), D.floors2.openings));
      try { if (D.borders) D.borders = dropBd(fixW(D.borders), D.walls); if (D.floors2 && D.floors2.borders) D.floors2.borders = dropBd(fixW(D.floors2.borders), D.floors2.walls); } catch(e){}   /* CAD-1089：境目も壁と同じ升目にそろえてから比べる */
      /* 窓・ドア：割り付けの柱の間に納まる位置へ（幅を455で切り上げた柱の間の真ん中に置く。例：1690の窓→1820の柱の間の真ん中） */
      var fixO = function(OP, W){ var hy = ey.slice(), vx = ex.slice(); (W || []).forEach(function(w){ if (!Array.isArray(w)) return; if (Math.abs(w[1] - w[3]) < 1) hy.push(w[1]); else if (Math.abs(w[0] - w[2]) < 1) vx.push(w[0]); });
        return (OP || []).map(function(op){ if (!op || !(+op.w > 0)) return op; var x = +op.x, y = +op.y, dH = Math.min.apply(null, hy.map(function(v){ return Math.abs(v - y); })), dV = Math.min.apply(null, vx.map(function(v){ return Math.abs(v - x); }));
          var sp = Math.ceil((+op.w - 1) / 455) * 455, al = function(c, o){ var st = o + Math.round((c - sp / 2 - o) / 455) * 455, m = st + sp / 2; return DM && Math.abs(m - c) > 60 ? r5(c) : m; };
          var q = Object.assign({}, op); if (dH <= dV) q.x = al(x, mx); else q.y = al(y, my); return q; }); };
      D.openings = fixO(D.openings, D.walls); if (D.floors2 && D.floors2.openings) D.floors2.openings = fixO(D.floors2.openings, D.floors2.walls);
    })(); } catch(e){}
    /* CAD-820（たたみコーナーの入口が狭い件）：引き戸の枚数。panels 2・幅1500以上＝引違い戸／panels 3以上・幅2400超＝引違い戸を2つ並べる（4枚引違い）。panels 1＝片引き戸 */
    try { var exp820 = function(OP, WL, OL){ var segs = []; (WL || []).forEach(function(w){ if (Array.isArray(w) && w.length >= 4) segs.push(w); }); (OL || []).forEach(function(p, i2){ var q = OL[(i2 + 1) % OL.length]; if (p && q) segs.push([+p[0], +p[1], +q[0], +q[1]]); });
        var out = []; (OP || []).forEach(function(op){ if (!op || op.type !== "sliding"){ out.push(op); return; } var n = +op.panels || 0, w = +op.w || 0;
          if (n === 1 || (!n && w < 1500)){ out.push(op); return; }
          if (n >= 3 || (!n && w > 2400)){ var x = +op.x, y = +op.y, hz = segs.some(function(g){ return Math.abs(g[1] - g[3]) <= 30 && Math.abs(g[1] - y) <= 40 && x >= Math.min(g[0], g[2]) - 40 && x <= Math.max(g[0], g[2]) + 40; });
            var a = Object.assign({}, op, {type: "sliding2", w: Math.round(w / 2)}), b2 = Object.assign({}, a); if (hz){ a.x = x - w / 4; b2.x = x + w / 4; } else { a.y = y - w / 4; b2.y = y + w / 4; } out.push(a, b2); return; }
          out.push(Object.assign({}, op, {type: "sliding2"})); }); return out; };
      D.openings = exp820(D.openings, D.walls, D.outline); if (D.floors2 && D.floors2.openings) D.floors2.openings = exp820(D.floors2.openings, D.floors2.walls, D.outline2 || D.outline);
    } catch(e){}
    try { if (window.__gkBack453) window.__gkBack453(); } catch(e){}
    pushUndo();
    var o = D.outline.map(function(p){ return [Math.round(+p[0]), Math.round(+p[1])]; }), ar = 0;
    o.forEach(function(p, k){ var q = o[(k + 1) % o.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) o.reverse();
    var s0 = 0; o.forEach(function(p, k){ if (p[1] < o[s0][1] || (p[1] === o[s0][1] && p[0] < o[s0][0])) s0 = k; }); o = o.slice(s0).concat(o.slice(0, s0));
    var ox = o[0][0], oy = o[0][1], E = [];
    o.forEach(function(p, k){ var q = o[(k + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1]; if (Math.abs(dx) >= Math.abs(dy)){ if (Math.abs(dx) > 0) E.push({d: dx > 0 ? "R" : "L", v: Math.abs(dx), set: true}); } else E.push({d: dy > 0 ? "D" : "U", v: Math.abs(dy), set: true}); });
    S.edges = E; try { solve(); } catch(e){}
    var b = bbox(), tx = function(x){ return b.x0 + (x - ox); }, ty = function(y){ return b.y0 + (y - oy); };
    try { window.__imp1089 = {dx: b.x0 - ox, dy: b.y0 - oy, rooms: [(D.rooms || []).slice(), (D.floors2 && D.floors2.rooms || []).slice()], skip: [], t: Date.now()}; } catch(e){}   /* CAD-1089 */
    S.parts2D = (D.walls || []).filter(function(w){ return Array.isArray(w) && w.length >= 4 && !(Math.abs(w[0] - w[2]) > 30 && Math.abs(w[1] - w[3]) > 30); }).map(function(w){ var h = Math.abs(w[1] - w[3]) <= 30; return h ? {x1: tx(Math.min(w[0], w[2])), y1: ty(w[1]), x2: tx(Math.max(w[0], w[2])), y2: ty(w[1]), isNew: S.mode === "zo"} : {x1: tx(w[0]), y1: ty(Math.min(w[1], w[3])), x2: tx(w[0]), y2: ty(Math.max(w[1], w[3])), isNew: S.mode === "zo"}; });
    var bd820 = function(BL){ return (Array.isArray(BL) ? BL : []).filter(function(w){ return Array.isArray(w) && w.length >= 4 && !(Math.abs(w[0] - w[2]) > 30 && Math.abs(w[1] - w[3]) > 30); }).map(function(w){ var h = Math.abs(w[1] - w[3]) <= 30, q = h ? {x1: tx(Math.min(w[0], w[2])), y1: ty(w[1]), x2: tx(Math.max(w[0], w[2])), y2: ty(w[1])} : {x1: tx(w[0]), y1: ty(Math.min(w[1], w[3])), x2: tx(w[0]), y2: ty(Math.max(w[1], w[3]))}; q.wf = "open"; q.isNew = S.mode === "zo"; return q; }); };
    /* CAD-1215：腰壁（低い壁）。線は近くの壁・外形の線（80以内）にそろえ、あとは読んだ寸法のまま（5mm単位） */
    var lw1215 = function(L){ var X = [], Y = []; (S.edges ? pts() : []).forEach(function(p){ X.push(p[0]); Y.push(p[1]); }); (S.parts2D || []).forEach(function(q){ X.push(q.x1, q.x2); Y.push(q.y1, q.y2); });
      var al = function(v, A2){ var b1 = Math.round(v / 5) * 5, d = 81; A2.forEach(function(a){ if (Math.abs(a - v) < d){ d = Math.abs(a - v); b1 = a; } }); return b1; };
      return (Array.isArray(L) ? L : []).filter(function(w){ return Array.isArray(w) && w.length >= 4 && !(Math.abs(w[0] - w[2]) > 30 && Math.abs(w[1] - w[3]) > 30) && Math.hypot(w[0] - w[2], w[1] - w[3]) >= 200; }).map(function(w){
        var h = Math.abs(w[1] - w[3]) <= 30, a = [al(tx(Math.min(+w[0], +w[2])), X), al(ty(Math.min(+w[1], +w[3])), Y)], c = [al(tx(Math.max(+w[0], +w[2])), X), al(ty(Math.max(+w[1], +w[3])), Y)], q = h ? {x1: a[0], y1: a[1], x2: c[0], y2: a[1]} : {x1: a[0], y1: a[1], x2: a[0], y2: c[1]};
        q.isNew = S.mode === "zo"; try { setPartForm292(q, "koshi", +w[4] > 200 ? +w[4] : 1000); } catch(e){ q.wf = "koshi"; q.wfh = q.top = 1000; } return q; }); };   /* CAD-820：borders＝壁の無い部屋の境（区切り線。壁は立てない・見積に出ない） */
    S.parts2D = S.parts2D.concat(bd820(D.borders), lw1215(D.low_walls));
    try { window.__imp1089.eq = [(Array.isArray(D.equipment) ? D.equipment : []).slice(), (D.floors2 && Array.isArray(D.floors2.equipment) ? D.floors2.equipment : []).slice()]; } catch(e){}   /* CAD-1215：描いてある設備は、入れた後（imp1089.js）に置く */
    /* CAD-1089：壁も境目も無くて2つの名前が同じ囲みに入った時（LDKと廊下など）、広い方の部屋の名前が出るように、主な部屋を先に並べる（名前は先に見つかった物が勝つ） */
    var rk1089 = function(r){ var n = String((r && r.name) || ""); return /LDK|ＬＤＫ|リビング|ダイニング|居間/.test(n) ? 0 : /洋室|和室|寝室|子供|書斎|フリールーム|主寝/.test(n) ? 1 : /キッチン|台所/.test(n) ? 2 : /ホール|廊下|玄関/.test(n) ? 4 : 3; };
    var nm1089s = function(L){ return (Array.isArray(L) ? L : []).filter(function(r){ return r && r.name && isFinite(+r.x) && isFinite(+r.y); }).map(function(r, i){ return [r, i]; }).sort(function(a, b){ return rk1089(a[0]) - rk1089(b[0]) || a[1] - b[1]; }).map(function(e){ return {p: [tx(+e[0].x), ty(+e[0].y)], name: String(e[0].name).slice(0, 12)}; }); };
    S.roomNames = nm1089s(D.rooms);
    var jo820 = function(RL){ return (Array.isArray(RL) ? RL : []).filter(function(r){ return r && r.name && +r.jo > 0 && isFinite(+r.x) && isFinite(+r.y); }).map(function(r){ return {name: String(r.name).slice(0, 12), jo: +r.jo, p: [tx(+r.x), ty(+r.y)]}; }); };
    window.__jo820 = {f0: jo820(D.rooms), f1: D.floors2 ? jo820(D.floors2.rooms) : []};   /* CAD-820：入れた後、図面の帖数と比べる（階ごと。その階を開いた時） */
    S.sashes = (S.sashes || []).filter(function(sa){ return !sa.drawn; });
    /* CAD-443：前の家の床の範囲・器具・照明などを残さない（新しい家として入れる） */
    ["tatami", "zones", "roomFin", "roomRecs", "fx", "lights", "tenken", "tare", "furn434"].forEach(function(k){ if (Array.isArray(S[k])) S[k] = []; });
    var MAP = {window: ["腰窓", null], sweep: ["掃き出し", null], door: ["室内ドア", "片開き"], sliding: ["室内ドア", "片引き戸"], sliding2: ["室内ドア", "引違い戸"], folding: ["クローゼット", null], entrance: ["玄関", null], backdoor: ["勝手口", null], opening: ["開口", null]}, skipped = 0;
    /* CAD-1089（翔伍 12/13「ドアがぬける」）：
       ・AIが決まり以外の種類（folding・closet・折れ戸など）で書いた扉が、窓として入っていた → 言葉から種類を決める。分からない種類は、間仕切りの上ならドア、外壁なら窓
       ・位置が壁から300より多くずれた窓・ドアは捨てていた → 650まで（300を超える時は、次に近い壁より100以上近い時だけ）近くの壁に付ける
       ・壁の端からはみ出さない。入れられなかった物は、数だけでなく名前で知らせる（skip1089） */
    var ty1089 = function(t){ t = String(t || "").toLowerCase(); if (MAP[t]) return t;
      if (/fold|closet|bifold|折れ|折戸|クローゼット/.test(t)) return "folding"; if (/slid|hiki|引/.test(t)) return "sliding"; if (/back|kitchen|勝手/.test(t)) return "backdoor"; if (/entr|玄関/.test(t)) return "entrance";
      if (/sweep|terrace|掃/.test(t)) return "sweep"; if (/open|arch|開口/.test(t)) return "opening"; if (/door|ドア|戸|扉/.test(t)) return "door"; if (/win|fix|窓/.test(t)) return "window"; return ""; };
    var nm1089 = {window: "窓", sweep: "掃き出し窓", door: "ドア", sliding: "引き戸", sliding2: "引違い戸", folding: "折れ戸", entrance: "玄関ドア", backdoor: "勝手口", opening: "開口"}, skip1089 = [];
    var host1089 = function(pt){ var L = [], P = pts();
      P.forEach(function(a, i){ var r = segDist(pt, a, P[(i + 1) % P.length]); L.push({h: {t: "e", i: i}, d: r.d}); });
      (S.parts2D || []).forEach(function(q, i){ if (pState(q) === "remove") return; var r = segDist(pt, [q.x1, q.y1], [q.x2, q.y2]); L.push({h: {t: "p", i: i}, d: r.d, open: q.wf === "open"}); });
      L.sort(function(a, b){ return a.d - b.d; }); var b0 = L[0]; if (!b0) return null; if (b0.d <= 300) return b0; if (b0.d > 650) return null;
      var nx = L.filter(function(o){ return o !== b0 && o.d > b0.d + 1; })[0]; return (!nx || nx.d - b0.d >= 100) ? b0 : null; };
    var put1089 = function(op, fl){
      var kd = ty1089(op.type), pt = [tx(+op.x), ty(+op.y)], nh = (isFinite(pt[0]) && isFinite(pt[1])) ? host1089(pt) : null;
      if (!nh){ skip1089.push({fl: fl, type: kd || String(op.type || ""), name: nm1089[kd] || "窓・ドア", x: +op.x, y: +op.y, w: +op.w || 0}); return false; }
      if (!kd) kd = nh.h.t === "p" ? "door" : "window";
      if (nh.open){ if (kd === "opening") return true;   /* 壁の無い境目（borders）の上の「開口」は、もう通れるので何も置かない */
        try { delete S.parts2D[nh.h.i].wf; } catch(e){} }   /* 境目の上に戸がある＝そこは壁（戸を付けるために壁にする） */
      var m = MAP[kd], base = pickS(m[0], m[1], +op.w || 780, +op.h || 0); if (!base){ skip1089.push({fl: fl, type: kd, name: nm1089[kd] || "窓・ドア", x: +op.x, y: +op.y, w: +op.w || 0}); return false; }
      var seg = hostSeg(nh.h), L = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]), u = [(seg[1][0] - seg[0][0]) / L, (seg[1][1] - seg[0][1]) / L];
      var along = (pt[0] - seg[0][0]) * u[0] + (pt[1] - seg[0][1]) * u[1], w = +op.w || base.w, pos = Math.max(0, Math.round(along - w / 2)); if (L >= w) pos = Math.min(pos, Math.round(L - w));
      S.sashes.push({cat: base.cat, name: base.name, w: w, h: kd === "opening" ? Math.max(+op.h || 0, 2030) : (+op.h || base.h), wall: nh.h.t === "e" ? nh.h.i : -1, n: 1, price: 0, drawn: true, host: nh.h, pos: pos, flip: (nh.h.t === "e" && /玄関|勝手口/.test(base.cat) && !/引/.test(base.name || "")) ? 1 : 0, st: "new"});
      try { var s752 = S.sashes[S.sashes.length - 1]; s752._o752 = 1; s752._f752 = +s752.flip || 0; } catch(e){}   /* CAD-752 */
      try { if (typeof sashYobi1215 === "function") sashYobi1215(s752); var ac = String(op.acc || ""); if (/shutter|シャッター|雨戸/i.test(ac)) s752.acc = Object.assign({}, s752.acc, {amado: "m"}); if (/grille|格子/i.test(ac)) s752.acc = Object.assign({}, s752.acc, {koshi: 1}); } catch(e){}   /* CAD-1215：呼び名（16509 など）を大きさに合わせる・シャッターと面格子 */
      return true; };

    /* CAD-447：取り込みの建具も、手で置く経路（addStdOpening・placeOpening）と
       同じ決まりで wall と flip を入れる。wall: 0 固定だと立体図・室内図が全部の
       建具を北の壁（wall 0）に等間隔で並べて帯になり、見積の建具行の仕様欄も
       全部「北の壁」になる（本人の実機指摘 2026-11-20）。2階分も同じ決まり。 */
    (D.openings || []).forEach(function(op){ try { if (!op || !put1089(op, 0)) skipped++; } catch(e){ skipped++; } });   /* CAD-1089：置き方は put1089（上）にまとめた */
    var addFC = function(L){ (L || []).forEach(function(fc){ try { var r = fc.rect; if (!Array.isArray(r) || r.length < 4) return; var fk = fc.type === "doma" ? "flDoma" : fc.type === "tatami" ? "tatami" : null; if (!fk) return; S.tatami = S.tatami || []; S.tatami.push({x0: tx(Math.min(r[0], r[2])), y0: ty(Math.min(r[1], r[3])), x1: tx(Math.max(r[0], r[2])), y1: ty(Math.max(r[1], r[3])), fk: fk, st: "fl:" + fk}); } catch(e){} }); };
    addFC(D.floor_changes);
    if (D.name) S.genba = String(D.name).slice(0, 40);
    if (+D.ceiling) S.ch = +D.ceiling;
    /* CAD-459：階高を入れる。1階の天井懐＝階高−天井高−胴差−40（1FLは土台天＋40の扱い）。2階は桁で同じように。風の見付面積・柱の長さ・壁量のAiに効く */
    try { var HT = D.heights || {}; delete S.fuko2; if (+HT.ceiling2) S.ch2 = +HT.ceiling2;
      if (+HT.story1 > 2000){ var f1 = +HT.story1 - S.ch - (+S.dosa || 240) - 40; if (f1 >= 0 && f1 < 1500) S.fuko = Math.round(f1); }
      if (+HT.story2 > 2000){ var f2 = +HT.story2 - (+S.ch2 || 2400) - (+S.keta || 180); if (f2 >= 0 && f2 < 1500) S.fuko2 = Math.round(f2); } } catch(e){}
    var R = D.roof || {}; if (R.shape && /^(kiri|yose|kata|riku)$/.test(R.shape)){ S.roof = R.shape; S.iri446 = false; } if (R.shape === "irimoya"){ S.roof = "yose"; S.iri446 = true; } if (R.shape === "maneki"){ S.roof = "mune"; S.iri446 = false; } if (+R.pitch) S.k = +R.pitch; if (R.eave != null && +R.eave >= 0) S.noki = +R.eave; if (R.verge != null && +R.verge >= 0) S.keraba = +R.verge; if (R.ridge === "x" || R.ridge === "y") S.ridge = R.ridge; if (/^(metal|slate|tile)$/.test(R.material || "")) S.roofW = {metal: "light", slate: "slate", tile: "kawara"}[R.material];   /* CAD-457：アプリの値は light / slate / kawara（"metal" のままだと瓦＝一番重い扱いになり、壁量が多く出ていた） */
    var F = D.foundation || {}; if (F.type === "beta" || F.type === "nuno") S.kisoType = F.type; if (+F.height) S.kiso = +F.height;
    if (/^(siding|metal|plaster)$/.test(D.exterior || "")) S.gaiheki = D.exterior === "plaster" ? "nuri" : D.exterior;   /* CAD-457：塗り壁は "nuri" */
    if (S.mode === "zo" && (D.floors === 2 || D.floors === 1)) S.floors = D.floors;
    save();
    /* CAD-444：2階。今の階（1階）の外形を写した新しい階を作り、2階の間仕切り・部屋名・窓とドアを入れて1階に戻る */
    var two = null;
    try {
      if (D.floors === 2 && D.floors2 && typeof flAdd === "function"){
        if (Array.isArray(S.fl) && S.fl.length > 1){ while (S.fl.length > 1){ S.fl.pop(); } S.fi = 0; }
        /* CAD-445.1: build the 2nd floor without flSwitch (switching while the 既存 view is open moved the 1st-floor walls/windows out of sight) */
        flEnsure(); var keep1 = flSnap();
        FLOOR_KEYS.forEach(function(k){ if (["edges", "house", "ch", "rot"].indexOf(k) < 0) delete S[k]; });
        S.zones = (keep1.zones || []).filter(function(z){ return z.k === "stair"; }).map(flClone);
        Object.assign(S, {rfFloor: "none", rfWall: "none", rfCeil: "none", rfWallMat: "cloth", rfCeilMat: "cloth"}); if (keep1.flType) S.flType = keep1.flType;
        var F2 = D.floors2, sk2 = 0;
        /* CAD-477：2階の外形が1階と違う時（outline2）。1階と同じ基準で2階の外形を作る（始点のずれは S.po） */
        try { var O2 = (D.outline2 && D.outline2.length >= 4) ? D.outline2 : (F2.outline && F2.outline.length >= 4 ? F2.outline : null);
          if (O2){ var g2 = function(v, o0){ return o0 + Math.round((v - o0) / 227.5) * 227.5; };
            var o2 = O2.map(function(p){ return [g2(+p[0], ox), g2(+p[1], oy)]; }), ar2 = 0;
            o2.forEach(function(p, k){ var q = o2[(k + 1) % o2.length]; ar2 += p[0] * q[1] - q[0] * p[1]; }); if (ar2 < 0) o2.reverse();
            var s2 = 0; o2.forEach(function(p, k){ if (p[1] < o2[s2][1] || (p[1] === o2[s2][1] && p[0] < o2[s2][0])) s2 = k; }); o2 = o2.slice(s2).concat(o2.slice(0, s2));
            var E2 = []; o2.forEach(function(p, k){ var q = o2[(k + 1) % o2.length], dx = q[0] - p[0], dy = q[1] - p[1]; if (Math.abs(dx) >= Math.abs(dy)){ if (Math.abs(dx) > 0) E2.push({d: dx > 0 ? "R" : "L", v: Math.abs(dx), set: true}); } else if (Math.abs(dy) > 0) E2.push({d: dy > 0 ? "D" : "U", v: Math.abs(dy), set: true}); });
            if (E2.length >= 4 && JSON.stringify(E2) !== JSON.stringify(S.edges)){ S.edges = E2; var pox = tx(o2[0][0]), poy = ty(o2[0][1]); if (pox || poy) S.po = [pox, poy]; else delete S.po; try { solve(); } catch(e){} }
          } } catch(e){}
        S.parts2D = (F2.walls || []).filter(function(w){ return Array.isArray(w) && w.length >= 4 && !(Math.abs(w[0] - w[2]) > 30 && Math.abs(w[1] - w[3]) > 30); }).map(function(w){ var h = Math.abs(w[1] - w[3]) <= 30; return h ? {x1: tx(Math.min(w[0], w[2])), y1: ty(w[1]), x2: tx(Math.max(w[0], w[2])), y2: ty(w[1]), isNew: S.mode === "zo"} : {x1: tx(w[0]), y1: ty(Math.min(w[1], w[3])), x2: tx(w[0]), y2: ty(Math.max(w[1], w[3])), isNew: S.mode === "zo"}; });
        S.parts2D = S.parts2D.concat(bd820(F2.borders), lw1215(F2.low_walls));
        S.roomNames = nm1089s(F2.rooms);
        S.sashes = []; S.tatami = [];
        (F2.openings || []).forEach(function(op){ try { if (!op || !put1089(op, 1)) sk2++; } catch(e){ sk2++; } });   /* CAD-1089 */
        addFC(F2.floor_changes);
        var snap2 = flSnap(); flLoad(keep1); S.fl.push({name: (S.fl.length + 1) + "階", snap: snap2}); if (S.mode === "zo") S.floors = 2; S.fi = 0; save(); try { flTitle(); } catch(e){} two = {sk: sk2};
      }
    } catch(e){ two = null; try { if (keep1 && S.fl.length < 2) flLoad(keep1); } catch(e2){} }
    try { HB.__pinH = 0; } catch(e){} try { go("M"); } catch(e){ try { drawPlan(); } catch(e2){} }
    try { if (window.KAKU && KAKU.state && KAKU.state().tracing) KAKU.cancel(); } catch(e){} try { if (window.ZUMEN && ZUMEN.isOpen()){ ZUMEN.redraw(); ZUMEN.home(); } } catch(e){}   /* CAD-819：新しい図面のなぞる画面から入れた時は、なぞる状態を終えて家を出す */
    var sk1089 = skipped + (two ? (two.sk || 0) : 0); try { if (window.__imp1089) window.__imp1089.skip = skip1089.slice(); } catch(e){}
    toast("図面から家を作りました" + (two ? "（2階も）" : "") + (sk1089 ? "。近くに壁が無くて入れられなかった物 " + sk1089 + "（" + skip1089.slice(0, 3).map(function(o){ return (o.fl + 1) + "階の" + o.name; }).join("・") + (skip1089.length > 3 ? "…" : "") + "）" : ""));
    try { if (HB.__stairAsk480) setTimeout(HB.__stairAsk480, 900); } catch(e){}   /* CAD-480：階段の上り口は人が1回タップで決める */
    setTimeout(function(){ try { if (HB.__autoCheck444) HB.__autoCheck444(true); } catch(e){} }, 900);
  }
  window.IMP439t = { parse: parse, check: checkD, apply: applyD, prompt: function(){ return PROMPT; } };   /* CAD-1215：見回りの口（図面の読み取りの網） */
  window.IMP439open = function(){ impOpen(); };   /* CAD-819：新しい図面の「なぞる」画面から呼ぶ */
  function impOpen(){
    var d = ov("🤖 図面の写真から作る"), bd = d.querySelector(".bd"), ft = d.querySelector(".ft");
    /* CAD-445: each step's button sits right under its own line (no buttons far down at the bottom) */
    var st = 'margin:10px 0 4px;font-weight:800;font-size:14px';
    bd.innerHTML = '<p style="' + st + '">⓪ 名前・住所など見せたくない所があれば、先に黒く塗れます</p><div id="s0_445"></div>'
      + '<p style="' + st + '">① 頼み方をコピーして、使っているAI（ChatGPT・Claude・Gemini など）に図面の写真と一緒に送る</p><div id="s1_445"></div>'
      + '<p style="' + st + '">② AIの答えを全部コピーして、ここに貼る</p><button type="button" id="pst473" style="min-height:46px;font-size:15px;margin:0 0 6px">📋 コピーした答えを貼る</button><textarea id="ta439" placeholder="ここにAIの答えを貼る" style="min-height:96px;max-height:30vh;height:22vh"></textarea>'
      + '<p style="' + st + '">③ 中身を確かめて、よければ入れる</p><div id="s3_445" style="display:flex;gap:8px;flex-wrap:wrap"></div><div id="ck439" style="margin-top:8px"></div>';
    var bC = document.createElement("button"); bC.textContent = "📋 頼み方をコピー";
    bC.onclick = function(){ var done = function(){ toast("頼み方をコピーしました。AIに図面の写真と一緒に送ってください"); }; try { navigator.clipboard.writeText(PROMPT).then(done, function(){ prompt("コピーしてください", PROMPT); }); } catch(e){ prompt("コピーしてください", PROMPT); } };
    var bK = document.createElement("button"); bK.textContent = "中身を確かめる"; var bI = document.createElement("button"); bI.className = "pri"; bI.textContent = "この家を入れる";
    var D = null;
    function need(t){ var ck = bd.querySelector("#ck439"); ck.innerHTML = '<p class="bad" style="font-size:15px">' + t + '</p>'; try { ck.scrollIntoView({block: "nearest", behavior: "smooth"}); } catch(e){} toast(t); }
    bK.onclick = function(){ var ck = bd.querySelector("#ck439"); if (!bd.querySelector("#ta439").value.trim()){ need("先に②の枠に、AIの答えを貼ってください"); return false; } try { D = parse(bd.querySelector("#ta439").value); } catch(e){ D = null; ck.innerHTML = '<p class="bad">読めませんでした：' + e.message + '。AIの答えを全部貼ってください。</p>'; return false; }
      var r = checkD(D), h = "";
      h += '<p class="note">外形の角 ' + (D.outline || []).length + '・間仕切り ' + (D.walls || []).length + '・部屋 ' + (D.rooms || []).length + '・窓とドア ' + (D.openings || []).length + (D.__area ? '・1階 ' + D.__area.toFixed(1) + '㎡' : '') + '</p>';
      r.bad.forEach(function(t){ h += '<p class="bad">✕ ' + t + '</p>'; }); r.warn.forEach(function(t){ h += '<p style="color:#E8742C;font-weight:800">！ ' + t + '</p>'; });
      (D.unsure || []).forEach(function(t){ h += '<p style="color:#E8742C">？ AIの自信がない所：' + String(t).replace(/[<>&]/g, "") + '</p>'; });
      if (!r.bad.length) h += '<p class="ok">✓ 入れられます。入れた後、「？」の所は図面で確かめてください（「戻す」で元に戻せます）。</p>';
      ck.innerHTML = h; D.__bad445 = !!r.bad.length; try { ck.scrollIntoView({block: "nearest", behavior: "smooth"}); } catch(e){} };
    bI.onclick = function(){ /* CAD-445.1: no hidden disabled state - pressing it checks first, then imports */ if (!bd.querySelector("#ta439").value.trim()){ need("先に②の枠に、AIの答えを貼ってください"); return; } if (bK.onclick() === false) return; if (!D || D.__bad445){ toast("✕ の所を直してから入れてください"); return; } try { document.activeElement && document.activeElement.blur(); } catch(e){} d.remove(); applyD(D); /* CAD-445.2: undo the phone's auto-zoom / scroll from typing in the box */ [0, 300, 900].forEach(function(t){ setTimeout(function(){ try { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } catch(e){} }, t); }); };
    var bM = document.createElement("button"); bM.textContent = "✏ 見せたくない所を塗る"; bM.onclick = function(){ if (HB.__mask440) HB.__mask440(); };
    [bM, bC, bK, bI].forEach(function(b){ b.style.cssText += ";min-height:46px;font-size:15px"; });
    bd.querySelector("#s0_445").appendChild(bM); bd.querySelector("#s1_445").appendChild(bC);
    var s3 = bd.querySelector("#s3_445"); s3.appendChild(bK); s3.appendChild(bI);
    if (ft && !ft.children.length) ft.style.display = "none";
    /* CAD-473：枠を長押しして貼れない時のため、ボタンで貼る（端末が「ペースト」の確認を出す） */
    try { bd.querySelector("#pst473").onclick = function(){ var ta3 = bd.querySelector("#ta439");
      if (!navigator.clipboard || !navigator.clipboard.readText){ ta3.focus(); toast("枠を長押しして「ペースト」を押してください"); return; }
      navigator.clipboard.readText().then(function(t){ if (!t || !t.trim()){ toast("コピーした文字がありません。AIの答えをコピーしてから押してください"); return; } ta3.value = t; toast("貼りました（" + t.length + "文字）"); try { ta3.dispatchEvent(new Event("input", {bubbles: true})); } catch(e){} }, function(){ ta3.focus(); toast("貼れませんでした。枠を長押しして「ペースト」を押してください"); }); }; } catch(e){}
    /* enable 中身を確かめる only after something is pasted, so the order is obvious */
  }
  HB.__cal439 = calOpen; HB.__imp439 = impOpen; HB.__parse439 = parse; HB.__check439 = checkD; HB.__apply439 = applyD; HB.__PROMPT439 = PROMPT;
  /* ボタンを置く：見積の上（⑤）と、①描く */
  setInterval(function(){
    try {
      var top = document.getElementById("estTop"), st5 = document.getElementById("st5");
      if (top && st5 && !st5.hidden && !document.getElementById("cal439btn")){ var b = document.createElement("button"); b.id = "cal439btn"; b.type = "button"; b.textContent = "⚖ 実際の原価と比べる（自分の単価に寄せる）"; b.onclick = calOpen; var gb = document.getElementById("growBox"); (gb || top).after(b); }
      var st1 = document.getElementById("st1"), dr = document.getElementById("draw");
      if (st1 && !st1.hidden && dr && !document.getElementById("imp439btn")){ var c = document.createElement("button"); c.id = "imp439btn"; c.type = "button"; c.textContent = "🤖 図面の写真から作る（AIに読ませる）"; c.onclick = impOpen; c.style.display = "block"; var h2 = st1.querySelector(":scope > h2.shp"), card = dr.closest(".card"); if (h2) h2.appendChild(c); else (card || dr).before(c); }   /* CAD-468：#st1 の並びは nth-child の CSS で決まっている。間に挟むと描く欄（card）が隠れて外周が描けなくなっていたので、見出しの中に入れる */
    } catch(e){}
  }, 500);
})();
