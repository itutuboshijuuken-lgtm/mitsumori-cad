
/* ===== CAD-906（Fable）：付近見取図（図面集の A-00）=====
   国土地理院の地理院タイル（淡色地図）をその場で読み込んで、計画地の印・方位・縮尺を足した紙を作る。
   ・保存するのは場所だけ：S.fukin＝{lat, lon, sc（2500／5000／10000）, ad（住所の字）}。地図の絵は保存しない（図面集を開くたびに読み込む）。
     S.fukin が無い家は、今までと何も変わらない（紙も出ない）。
   ・出典を書くのが決まり（国土地理院コンテンツ利用規約）。選ぶ画面と紙の両方に出している。消さない事。
     地理院タイルをその場で読み込んで表示するソフトは、出典を書けば申請は要らない（国土地理院「測量成果の利用手続 Q&A」Q1-12）。
     役所などに出す申請書に地図を添える時も申請は要らない（同 Q1-3）。印を足した時は「…に○○を追記して掲載」と書く（同 Q1-15）。
   ・住所で探す所は、地理院地図が使っている検索を借りている（国土地理院は、いつまでも動く事を約束していない）。
     動かない時は、指で地図を動かすか「現在地」で合わせられる。売る時は、正式な住所検索に替えるか外すかを決める事。
   ・縮尺と地図の細かさ：1/2,500＝ズーム18、1/5,000＝17、1/10,000＝16（紙の上で 1mm におよそ5点）。 */
window.FUKIN906 = (function(){
  "use strict";
  var TILE = "https://cyberjapandata.gsi.go.jp/xyz/pale/", GEO = "https://msearch.gsi.go.jp/address-search/AddressSearch?q=", ICHIRAN = "https://maps.gsi.go.jp/development/ichiran.html";
  var ZMIN = 5, ZMAX = 20, ZT = 18, ZOF = {2500: 18, 5000: 17, 10000: 16}, BAR = {2500: 100, 5000: 200, 10000: 500}, MW = 386, MH = 222, CACHE = {}, LASTKEY = "gosei-fukin-last906";
  function P2(z){ return 256 * Math.pow(2, z); }
  function wx(lon, z){ return (lon + 180) / 360 * P2(z); }
  function wy(lat, z){ var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * P2(z); }
  function lonOf(x, z){ return x / P2(z) * 360 - 180; }
  function latOf(y, z){ var n = Math.PI - 2 * Math.PI * y / P2(z); return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))); }
  function res(lat, z){ return 156543.03392804097 * Math.cos(lat * Math.PI / 180) / Math.pow(2, z); }   /* 地図の1点が何mか */
  function cur(){ try { var f = S.fukin; if (f && isFinite(f.lat) && isFinite(f.lon) && Math.abs(+f.lat) < 85 && Math.abs(+f.lon) <= 180) return {lat: +f.lat, lon: +f.lon, sc: ZOF[f.sc] ? +f.sc : 2500, ad: String(f.ad || ""), lot: lotOf(f.lot)}; } catch(e){} return null; }
  /* CAD-908：敷地の形（地図の上で角を合わせた物）。S.fukin.lot＝[[緯度, 経度], …]（3〜12か所）。無い家は、今まで通り○の印 */
  function lotOf(a){ if (!Array.isArray(a) || a.length < 3) return null; var o = []; for (var i = 0; i < a.length && i < 12; i++){ var q = a[i]; if (!q || !isFinite(q[0]) || !isFinite(q[1])) return null; o.push([+q[0], +q[1]]); } return o; }
  function keyOf(f){ return [f.lat.toFixed(6), f.lon.toFixed(6), f.sc].join(","); }
  function scTxt(sc){ return "1/" + String(sc).replace(/(\d)(?=(\d{3})+$)/g, "$1,"); }
  function esc(v){ return String(v == null ? "" : v).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  /* 紙に載せる地図を1枚の絵にまとめる（タイルを並べて描く）。終わったら cb(c)。c.st＝"ok"／"ng" */
  function compose(f, cb){
    var k = keyOf(f), c = CACHE[k]; if (c && c.st === "ok"){ if (cb) cb(c); return; } if (c && c.st === "load"){ if (cb) c.cbs.push(cb); return; }   /* "ng" の時は、もう一度読みに行く */
    c = CACHE[k] = {st: "load", cbs: cb ? [cb] : []};
    var z = ZOF[f.sc], ppm = (f.sc / 1000) / res(f.lat, z), W = Math.round(MW * ppm), H = Math.round(MH * ppm);
    var x0 = Math.round(wx(f.lon, z) - W / 2), y0 = Math.round(wy(f.lat, z) - H / 2), tx0 = Math.floor(x0 / 256), ty0 = Math.floor(y0 / 256), tx1 = Math.floor((x0 + W - 1) / 256), ty1 = Math.floor((y0 + H - 1) / 256);
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    var left = 0, bad = 0, total = 0, n = Math.pow(2, z);
    var fin = function(){ var url = ""; if (bad < total){ try { url = cv.toDataURL("image/png"); } catch(e){ url = ""; } }
      var cbs = c.cbs; c.cbs = []; if (url){ c.st = "ok"; c.url = url; c.w = W; c.h = H; c.bad = bad; c.total = total; } else { c.st = "ng"; c.t = Date.now(); }   /* 読めなかった印は残す（描き直しのたびに読みに行って、止まらなくなるのを防ぐ） */
      cbs.forEach(function(q){ try { q(c); } catch(e){} }); };
    for (var tx = tx0; tx <= tx1; tx++) for (var ty = ty0; ty <= ty1; ty++){ if (ty < 0 || ty >= n) continue; left++; total++;
      (function(tx, ty){ var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function(){ try { g.drawImage(im, tx * 256 - x0, ty * 256 - y0); } catch(e){ bad++; } if (!--left) fin(); };
        im.onerror = function(){ bad++; if (!--left) fin(); };
        im.src = TILE + z + "/" + (((tx % n) + n) % n) + "/" + ty + ".png"; })(tx, ty); }
    if (!total) fin();
  }

  /* 図面集の紙（1単位＝紙の上の1mm） */
  function draw(){
    var svg = document.getElementById("pvSvg"), f = cur(); if (!svg || !f) return;
    var c = CACHE[keyOf(f)], g = "", cx = MW / 2, cy = MH / 2;
    var T = function(x, y, t, fs, anc, bold){ return '<text x="' + x + '" y="' + y + '" text-anchor="' + (anc || "start") + '" dominant-baseline="central" style="font-size:' + fs + 'px;fill:#111' + (bold ? ";font-weight:700" : "") + '">' + esc(t) + '</text>'; };
    var box = function(x, y, w, h){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" style="stroke:#111;stroke-width:0.25px"/>'; };
    g += '<rect x="0" y="0" width="' + MW + '" height="' + MH + '" fill="#fff"/>';
    if (c && c.st === "ok") g += '<image class="fkImg906" x="0" y="0" width="' + MW + '" height="' + MH + '" preserveAspectRatio="none" href="' + c.url + '"/>';
    else g += '<g class="fkWait906">' + T(cx, cy + 24, (!c || c.st === "load") ? "地図を読み込んでいます…" : "地図を読み込めませんでした。電波のある所で、図面集を開き直してください。", 12, "middle") + '</g>';
    g += '<rect x="0" y="0" width="' + MW + '" height="' + MH + '" fill="none" style="stroke:#111;stroke-width:0.5px"/>';
    /* 計画地：敷地の形があれば太い線で囲む（紙の上で6mmより小さい時は○も描く）。無ければ図のまん中に○。引き出しの字「計画地」 */
    var z0 = ZOF[f.sc], ppm0 = (f.sc / 1000) / res(f.lat, z0), lp = f.lot ? f.lot.map(function(q){ return [cx + (wx(q[1], z0) - wx(f.lon, z0)) / ppm0, cy + (wy(q[0], z0) - wy(f.lat, z0)) / ppm0]; }) : null, small = true, lx = cx + 3.9, ly = cy - 3.9;
    if (lp){ var xs = lp.map(function(q){ return q[0]; }), ys = lp.map(function(q){ return q[1]; }), pts = lp.map(function(q){ return q[0].toFixed(2) + "," + q[1].toFixed(2); }).join(" ");
      small = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys)) < 6;
      g += '<g class="fkLot908"><polygon points="' + pts + '" fill="none" style="stroke:#fff;stroke-width:2.2px;stroke-linejoin:round"/><polygon points="' + pts + '" fill="#111" fill-opacity="0.16" style="stroke:#111;stroke-width:0.8px;stroke-linejoin:round"/></g>';
      if (!small){ var bq = lp[0]; lp.forEach(function(q){ if (q[0] - q[1] > bq[0] - bq[1]) bq = q; }); lx = bq[0]; ly = bq[1]; } }
    g += '<g class="fkSite906">' + (small ? '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="none" style="stroke:#fff;stroke-width:2.6px"/>' : '') + '<line x1="' + lx + '" y1="' + ly + '" x2="' + (lx + 11.1) + '" y2="' + (ly - 11.1) + '" style="stroke:#fff;stroke-width:1.8px"/>'
      + (small ? '<circle cx="' + cx + '" cy="' + cy + '" r="5.5" fill="none" style="stroke:#111;stroke-width:1px"/>' : '') + '<line x1="' + lx + '" y1="' + ly + '" x2="' + (lx + 11.1) + '" y2="' + (ly - 11.1) + '" style="stroke:#111;stroke-width:0.5px"/>'
      + box(lx + 11.1, ly - 18.6, 23, 7.5) + T(lx + 22.6, ly - 14.7, "計画地", 12, "middle", true) + '</g>';
    /* 方位（図の上が北） */
    var nx = MW - 13, ny = 20; g += '<g class="fkNorth906">' + box(MW - 22, 4, 18, 26) + T(nx, 9.2, "N", 12, "middle", true) + '<path d="M' + nx + ' ' + (ny - 7) + 'L' + (nx + 3.4) + ' ' + (ny + 6) + 'L' + nx + ' ' + (ny + 3.2) + 'L' + (nx - 3.4) + ' ' + (ny + 6) + 'Z" fill="#111"/></g>';
    /* 縮尺の物差し */
    var bm = BAR[f.sc], bl = bm / f.sc * 1000, bx = 10, by = MH - 8.2;
    g += '<g class="fkBar906">' + box(4, MH - 18, bl + 22, 14) + '<rect x="' + bx + '" y="' + by + '" width="' + (bl / 2) + '" height="1.6" fill="#111"/><rect x="' + bx + '" y="' + by + '" width="' + bl + '" height="1.6" fill="none" style="stroke:#111;stroke-width:0.25px"/>'
      + T(bx, MH - 12.6, "0", 9, "middle") + T(bx + bl / 2, MH - 12.6, String(bm / 2), 9, "middle") + T(bx + bl, MH - 12.6, bm + "m", 9, "middle") + '</g>';
    /* 出典（決まり。消さない） */
    g += '<g class="fkCredit906">' + box(MW - 100, MH - 11, 96, 7) + T(MW - 52, MH - 7.4, "出典：国土地理院（地理院タイル・淡色地図）に計画地・方位・縮尺を追記して掲載", 8, "middle") + '</g>';
    if (f.ad){ var ad = "建設地：" + f.ad.slice(0, 44), aw = 0; for (var i = 0; i < ad.length; i++) aw += ad.charCodeAt(i) < 256 ? 1.75 : 3.1; g += '<g class="fkAd906">' + box(4, 4, Math.min(300, aw + 6), 8) + T(7, 8.2, ad, 10) + '</g>'; }
    svg.setAttribute("viewBox", "0 0 " + MW + " 228"); svg.innerHTML = g;
    var info = {title: "付近見取図", fit: true}; sheetInfo409 = info; sheetFinish409(svg); info.scale = scTxt(f.sc);
    /* まだ読んでいない時は読みに行く。読めなかった時は、図面集を開き直した時（8秒より後）だけ、もう一度 */
    if (!c || (c.st === "ng" && !REFRESH && Date.now() - c.t > 8000)) compose(f, function(){ refreshSheet(); });
  }
  function notes(){ var f = cur(); return [(f && f.lot) ? "太い線で囲んだ所が計画地（敷地の形は、地図の上で合わせた目安。寸法は測量図・配置図による）。図の上が北。" : "○の印が計画地。図の上が北。縮尺は計画地の所での値。", "地図は、国土地理院の地理院タイル（淡色地図）に、計画地の印・方位・縮尺を追記したもの。", "道路の幅や敷地の形は、この図では決めない（配置図・現地による）。"]; }
  function sheetEl(box){ var nm = Array.prototype.filter.call(box.querySelectorAll(".dzAct .dzActName"), function(e){ return /^A-00/.test(e.textContent || ""); })[0], sh = nm && nm.parentNode.previousElementSibling; return (sh && sh.classList && sh.classList.contains("dzSheet")) ? sh : null; }
  /* 地図が読めたら、開いている図面集の A-00 だけ描き直す */
  var REFRESH = false;
  function refreshSheet(){
    try { var box = document.getElementById("dz411"); if (!box || box.style.display === "none" || !cur()) return; var sh = sheetEl(box); if (!sh) return;
      REFRESH = true; try { sh.innerHTML = dzSheet411("A-00", "付近見取図", dzCapture411(draw), notes()); } finally { REFRESH = false; } if (typeof dzCrop477 === "function") dzCrop477(box, true); } catch(e){}
  }
  /* 図面集の一番上の列：まだ無い時は「足す」、ある時は「場所を変える」 */
  function bar(box){
    if (!box) return; css(); var old = box.querySelector(".fkAdd906"); if (old) old.remove(); var f = cur(), d = document.createElement("div"); d.className = "fkAdd906";
    d.innerHTML = f ? '<button type="button">付近見取図の場所を変える</button><span>' + esc(scTxt(f.sc)) + (f.ad ? "・" + esc(f.ad.slice(0, 30)) : "") + '</span>' : '<button type="button">＋ 付近見取図を足す</button><span>住所か現在地から、地図（国土地理院）を出します</span>';
    d.querySelector("button").addEventListener("click", function(){ openPick(); });
    var b = box.querySelector(".dzBar"); if (b && b.nextSibling) box.insertBefore(d, b.nextSibling); else box.appendChild(d);
  }
  var cssDone = false;
  function css(){ if (cssDone) return; cssDone = true; var st = document.createElement("style"); st.id = "fkCss906"; st.textContent = [
    "#fk906{position:fixed;inset:0;z-index:2147483647;background:#fff;display:flex;flex-direction:column;color:#111;font-family:'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif}",
    "#fk906 .fkHead{display:flex;align-items:center;gap:8px;padding:10px;background:#1f2a37;color:#fff}#fk906 .fkHead b{flex:1;font-size:16px}",
    "#fk906 button{font-size:15px;padding:9px 12px;border-radius:8px;border:1px solid #c5ccd6;background:#fff;color:#111}",
    "#fk906 .fkTop{display:flex;gap:6px;padding:8px 10px 4px}#fk906 .fkTop input{flex:1;min-width:0;font-size:16px;padding:9px 10px;border:1px solid #c5ccd6;border-radius:8px;background:#fff;color:#111}",
    "#fk906 .fkMsg{padding:2px 12px 6px;font-size:13px;line-height:18px;color:#333;min-height:36px;box-sizing:content-box}#fk906 .fkMsg.warn{color:#b35a00;font-weight:700}",
    "#fk906 .fkMap{position:relative;flex:1;overflow:hidden;background:#e9edf2;touch-action:none;user-select:none;-webkit-user-select:none}",
    "#fk906 .fkLayer{position:absolute;inset:0;transform-origin:50% 50%}#fk906 .fkLayer img{position:absolute;width:256px;height:256px;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none}",
    "#fk906 .fkPin{position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px 0 0 -18px;border:3px solid #1a7f37;border-radius:50%;box-shadow:0 0 0 2px #fff,inset 0 0 0 2px #fff;pointer-events:none;box-sizing:border-box}",
    "#fk906 .fkPin:after{content:'';position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#1a7f37;box-shadow:0 0 0 2px #fff}",
    "#fk906 .fkFrame{position:absolute;left:50%;top:50%;border:2px dashed #1a7f37;pointer-events:none;box-sizing:border-box}#fk906 .fkFrame span{position:absolute;left:4px;top:4px;font-size:11px;background:rgba(255,255,255,.92);color:#1a7f37;padding:1px 5px;border-radius:4px;white-space:nowrap}",
    "#fk906 .fkZoom{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:8px}#fk906 .fkZoom button{width:44px;height:44px;padding:0;font-size:22px;line-height:1;box-shadow:0 1px 4px rgba(0,0,0,.25)}",
    "#fk906 .fkCredit{position:absolute;left:6px;bottom:6px;font-size:11px;background:rgba(255,255,255,.92);color:#111;padding:2px 6px;border-radius:4px;text-decoration:underline}",
    "#fk906 .fkList{position:absolute;left:8px;right:64px;top:8px;display:flex;flex-direction:column;gap:6px;max-height:72%;overflow:auto}#fk906 .fkList button{text-align:left;box-shadow:0 1px 4px rgba(0,0,0,.25)}",
    "#fk906 .fkBot{padding:8px 10px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #d5dae1;background:#fff}",
    "#fk906 .fkSc{display:flex;align-items:center;gap:6px;font-size:13px;margin-bottom:8px}#fk906 .fkSc button{flex:1;padding:8px 2px;font-size:14px}#fk906 .fkSc button.on{border:2px solid #1a7f37;background:#eaf6ec;font-weight:700}",
    "#fk906 .fkAct{display:flex;gap:8px}#fk906 .fkOk{flex:1;background:#1a7f37;color:#fff;border-color:#1a7f37;font-weight:700;font-size:17px;padding:12px}#fk906 .fkOk:disabled{opacity:.6}#fk906 .fkDel{color:#c62828;border-color:#c62828}",
    "#dz411 .fkAdd906{max-width:1100px;margin:12px auto 0;padding:0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}#dz411 .fkAdd906 button{border:2px solid #1a7f37;color:#1a7f37;font-weight:700;background:#fff}#dz411 .fkAdd906 span{font-size:12px;color:#333}",
    "#fk906 .fkLotSvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transform-origin:50% 50%;overflow:visible}",
    "#fk906 .fkLotRow{display:flex;align-items:center;gap:6px;font-size:12px;color:#333;margin-bottom:8px;flex-wrap:wrap}#fk906 .fkLotRow button{padding:8px 10px;font-size:14px}#fk906 .fkLotRow .fkLotAdd{border:2px solid #1a7f37;color:#1a7f37;font-weight:700}#fk906 .fkLotRow .fkLotDel{color:#c62828;border-color:#c62828;margin-left:auto}",
    "@media print{#dz411 .fkAdd906,#fk906{display:none!important}}"].join("\n"); document.head.appendChild(st); }

  /* 場所を選ぶ画面：住所で探す／現在地／指で動かす（1本指＝動かす、2本指＝大きさ、2回たたく＝そこへ寄る）。まん中の○が計画地 */
  function openPick(){
    css(); var oldEl = document.getElementById("fk906"); if (oldEl) oldEl.remove();
    var f = cur(), last = null; try { last = JSON.parse(localStorage.getItem(LASTKEY) || "null"); } catch(e){ last = null; }
    var M = f ? {lat: f.lat, lon: f.lon, z: 17} : (last && isFinite(last.lat) && isFinite(last.lon)) ? {lat: +last.lat, lon: +last.lon, z: Math.max(ZMIN, Math.min(16, +last.z || 15))} : {lat: 36.2, lon: 137.9, z: 5};
    var sc = f ? f.sc : 2500, tiles = {}, lot = (f && f.lot) ? f.lot.map(function(q){ return [q[0], q[1]]; }) : null, lotSel = -1, hdrag = null; if (lot) M.z = 20;
    var el = document.createElement("div"); el.id = "fk906";
    el.innerHTML = '<div class="fkHead"><b>付近見取図の場所</b><button type="button" class="fkClose">閉じる</button></div>'
      + '<div class="fkTop"><input type="search" class="fkAdIn" enterkeyhint="search" autocomplete="off" placeholder="住所（例：〇〇市〇〇町1-2-3）"><button type="button" class="fkGo">探す</button><button type="button" class="fkHere">現在地</button></div>'
      + '<div class="fkMsg"></div>'
      + '<div class="fkMap"><div class="fkLayer"></div><svg class="fkLotSvg" xmlns="http://www.w3.org/2000/svg"></svg><div class="fkFrame"><span></span></div><div class="fkPin"></div><div class="fkZoom"><button type="button" class="fkIn" aria-label="大きく">＋</button><button type="button" class="fkOut" aria-label="小さく">－</button></div>'
      + '<a class="fkCredit" href="' + ICHIRAN + '" target="_blank" rel="noopener">地図：国土地理院（地理院タイル）</a><div class="fkList"></div></div>'
      + '<div class="fkBot"><div class="fkLotRow"></div><div class="fkSc"><span>図面の縮尺</span><button type="button" data-sc="2500">1/2,500</button><button type="button" data-sc="5000">1/5,000</button><button type="button" data-sc="10000">1/10,000</button></div>'
      + '<div class="fkAct">' + (f ? '<button type="button" class="fkDel">付近見取図を外す</button>' : "") + '<button type="button" class="fkOk">ここに決める</button></div></div>';
    document.body.appendChild(el);
    var q = function(s){ return el.querySelector(s); }, map = q(".fkMap"), layer = q(".fkLayer"), inp = q(".fkAdIn"), msgEl = q(".fkMsg"), list = q(".fkList"), frame = q(".fkFrame"), okBtn = q(".fkOk");
    var hint = function(){ return lot ? "青い丸を敷地の角に合わせて、「ここに決める」を押します" : "まん中の○を計画地に合わせて、「ここに決める」を押します"; };
    var msg = function(t, warn){ msgEl.textContent = t || hint(); msgEl.className = "fkMsg" + (warn ? " warn" : ""); };
    if (f && f.ad) inp.value = f.ad; msg("");
    var clampLat = function(v){ return Math.max(-84, Math.min(84, v)); };
    var render = function(){
      var z = M.z, tz = Math.min(z, ZT), ts = 256 * Math.pow(2, z - tz), w = map.clientWidth, h = map.clientHeight, x0 = wx(M.lon, z) - w / 2, y0 = wy(M.lat, z) - h / 2, n = Math.pow(2, tz), keep = {};
      for (var tx = Math.floor(x0 / ts); tx <= Math.floor((x0 + w) / ts); tx++) for (var ty = Math.floor(y0 / ts); ty <= Math.floor((y0 + h) / ts); ty++){ if (ty < 0 || ty >= n) continue;
        var k = z + "/" + tx + "/" + ty, im = tiles[k]; if (!im){ im = new Image(); im.alt = ""; im.draggable = false; im.onerror = function(){ this.style.visibility = "hidden"; }; im.style.width = im.style.height = ts + "px"; im.src = TILE + tz + "/" + (((tx % n) + n) % n) + "/" + ty + ".png"; layer.appendChild(im); tiles[k] = im; }
        im.style.left = Math.round(tx * ts - x0) + "px"; im.style.top = Math.round(ty * ts - y0) + "px"; keep[k] = 1; }
      Object.keys(tiles).forEach(function(k){ if (!keep[k]){ tiles[k].remove(); delete tiles[k]; } });
      var r = res(M.lat, z), fw = MW * sc / 1000 / r, fh = MH * sc / 1000 / r;   /* 紙に入る範囲（点線の枠） */
      if (fw >= 46 && fw <= w * 4){ frame.style.display = "block"; frame.style.width = Math.round(fw) + "px"; frame.style.height = Math.round(fh) + "px"; frame.style.marginLeft = Math.round(-fw / 2) + "px"; frame.style.marginTop = Math.round(-fh / 2) + "px"; frame.firstChild.textContent = (fw >= 150 && fw <= w - 8) ? "紙に入る範囲（" + scTxt(sc) + "）" : ""; frame.firstChild.style.display = frame.firstChild.textContent ? "" : "none"; } else frame.style.display = "none";
      lotDraw();
    };
    /* CAD-908：敷地の形。青い丸（角）を指で引っぱって合わせる。丸が出るのはズーム17より大きい時だけ（小さいと丸が重なる） */
    var lotSvg = q(".fkLotSvg"), lotRow = q(".fkLotRow");
    var sxy = function(pt){ return [map.clientWidth / 2 + wx(pt[1], M.z) - wx(M.lon, M.z), map.clientHeight / 2 + wy(pt[0], M.z) - wy(M.lat, M.z)]; };
    var lotDraw = function(){ if (!lot){ lotSvg.innerHTML = ""; return; } var P = lot.map(sxy), s = '<polygon points="' + P.map(function(v){ return v[0].toFixed(1) + "," + v[1].toFixed(1); }).join(" ") + '" fill="rgba(26,127,55,.16)" stroke="#1a7f37" stroke-width="3" stroke-linejoin="round"/>';
      if (M.z >= 17) P.forEach(function(v, i){ s += '<circle cx="' + v[0].toFixed(1) + '" cy="' + v[1].toFixed(1) + '" r="' + (i === lotSel ? 15 : 12) + '" fill="#1565c0" fill-opacity=".9" stroke="#fff" stroke-width="2.5"/>'; }); lotSvg.innerHTML = s; };
    var lotBar = function(){ q(".fkPin").style.display = lot ? "none" : "";   /* 敷地を囲んだら、まん中の○は消す（敷地の形が計画地） */
      lotRow.innerHTML = lot ? '<button type="button" class="fkLotPlus">角を足す</button><button type="button" class="fkLotMinus">角を減らす</button><button type="button" class="fkLotDel">敷地を消す</button>' : '<button type="button" class="fkLotAdd">敷地を囲む</button><span>敷地の形を地図に出します（囲まなくても決められます）</span>';
      var b = lotRow.querySelector(".fkLotAdd"); if (b) b.addEventListener("click", function(){ if (M.z < 20) M.z = 20; var dLa = 9 / 110940, dLo = 7 / (111320 * Math.cos(M.lat * Math.PI / 180)); lot = [[M.lat + dLa, M.lon - dLo], [M.lat + dLa, M.lon + dLo], [M.lat - dLa, M.lon + dLo], [M.lat - dLa, M.lon - dLo]]; lotSel = -1; lotBar(); render(); msg("青い丸を指で引っぱって、敷地の角に合わせて下さい"); });
      b = lotRow.querySelector(".fkLotPlus"); if (b) b.addEventListener("click", function(){ if (lot.length >= 12){ msg("角は12か所までです", true); return; } var bi = 0, bl = -1; lot.forEach(function(v, i){ var a = sxy(v), c = sxy(lot[(i + 1) % lot.length]), l = Math.hypot(a[0] - c[0], a[1] - c[1]); if (l > bl){ bl = l; bi = i; } });
        var p0 = lot[bi], p1 = lot[(bi + 1) % lot.length]; lot.splice(bi + 1, 0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]); lotSel = bi + 1; if (M.z < 17){ M.z = 20; render(); } else lotDraw(); msg("足した丸（大きい丸）を引っぱって、角に合わせて下さい"); });
      b = lotRow.querySelector(".fkLotMinus"); if (b) b.addEventListener("click", function(){ if (lot.length <= 3){ msg("角は3か所より少なくできません", true); return; } lot.splice((lotSel >= 0 && lotSel < lot.length) ? lotSel : lot.length - 1, 1); lotSel = -1; lotDraw(); msg(""); });
      b = lotRow.querySelector(".fkLotDel"); if (b) b.addEventListener("click", function(){ lot = null; lotSel = -1; lotBar(); lotDraw(); msg(""); }); };
    /* 縮尺のボタン：押したら、紙に入る範囲（点線の枠）が画面に収まる大きさに地図を合わせる */
    var fitFrame = function(){ var w = map.clientWidth, h = map.clientHeight; for (var z = ZMAX; z >= ZMIN; z--){ var r = res(M.lat, z); if (MW * sc / 1000 / r <= w - 24 && MH * sc / 1000 / r <= h - 24){ M.z = z; return; } } };
    var zoomTo = function(z){ z = Math.max(ZMIN, Math.min(ZMAX, Math.round(z))); if (z === M.z) return; M.z = z; render(); };
    var scBtns = Array.prototype.slice.call(el.querySelectorAll(".fkSc button")), scSet = function(v, fit){ sc = v; scBtns.forEach(function(b){ b.classList.toggle("on", +b.dataset.sc === sc); }); if (fit){ fitFrame(); msg("点線の枠が、紙に入る範囲です（" + scTxt(sc) + "）。大きくして場所を直せます"); } render(); };
    scBtns.forEach(function(b){ b.addEventListener("click", function(){ scSet(+b.dataset.sc, true); }); });
    /* 指：1本＝動かす、2本＝大きさ（まん中の○を中心に）、2回たたく＝そこをまん中にして1段大きく */
    var pts = {}, np = 0, drag = null, pinch = null, lastTap = null, vals = function(){ return Object.keys(pts).map(function(k){ return pts[k]; }); }, dist = function(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); };
    map.addEventListener("pointerdown", function(e){ if (e.target.closest("button,a")) return; try { map.setPointerCapture(e.pointerId); } catch(x){} pts[e.pointerId] = {x: e.clientX, y: e.clientY}; np = Object.keys(pts).length;
      if (np === 1){ var hi = -1; if (lot && M.z >= 17){ var rc0 = map.getBoundingClientRect(), mx = e.clientX - rc0.left, my = e.clientY - rc0.top, bd = 30; lot.forEach(function(v, i){ var s0 = sxy(v), d0 = Math.hypot(s0[0] - mx, s0[1] - my); if (d0 < bd){ bd = d0; hi = i; } }); if (hi >= 0){ var sh = sxy(lot[hi]); hdrag = {i: hi, ox: sh[0] - mx, oy: sh[1] - my}; lotSel = hi; drag = null; lotDraw(); } }
        if (hi < 0) drag = {x: e.clientX, y: e.clientY, cx: wx(M.lon, M.z), cy: wy(M.lat, M.z), t: Date.now(), moved: 0}; }
      else if (np === 2){ var a = vals(); pinch = {d: dist(a[0], a[1]) || 1, s: 1}; drag = null; hdrag = null; }
      e.preventDefault(); });
    map.addEventListener("pointermove", function(e){ if (!pts[e.pointerId]) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY};
      if (hdrag && np === 1){ var rc1 = map.getBoundingClientRect(), X1 = e.clientX - rc1.left + hdrag.ox, Y1 = e.clientY - rc1.top + hdrag.oy; lot[hdrag.i] = [clampLat(latOf(wy(M.lat, M.z) + Y1 - map.clientHeight / 2, M.z)), lonOf(wx(M.lon, M.z) + X1 - map.clientWidth / 2, M.z)]; lotDraw(); return; }
      if (pinch && np >= 2){ var a = vals(); pinch.s = Math.max(0.25, Math.min(4, dist(a[0], a[1]) / pinch.d)); layer.style.transform = lotSvg.style.transform = "scale(" + pinch.s + ")"; }
      else if (drag){ var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy)); if (drag.moved < 3) return; M.lon = lonOf(drag.cx - dx, M.z); M.lat = clampLat(latOf(drag.cy - dy, M.z)); render(); } });
    var up = function(e){ if (!pts[e.pointerId]) return; delete pts[e.pointerId]; np = Object.keys(pts).length;
      if (hdrag){ if (np === 0) hdrag = null; return; }
      if (pinch){ if (np < 2){ var dz = Math.round(Math.log(pinch.s) / Math.LN2); layer.style.transform = lotSvg.style.transform = ""; pinch = null; if (dz) zoomTo(M.z + dz); var r = vals()[0]; drag = r ? {x: r.x, y: r.y, cx: wx(M.lon, M.z), cy: wy(M.lat, M.z), t: 0, moved: 99} : null; } return; }
      if (drag && np === 0){ if (drag.moved < 8 && Date.now() - drag.t < 350){ var rc = map.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top;
          if (lastTap && Date.now() - lastTap.t < 380 && Math.abs(px - lastTap.x) + Math.abs(py - lastTap.y) < 40){ var z = M.z, X = wx(M.lon, z) + px - rc.width / 2, Y = wy(M.lat, z) + py - rc.height / 2; M.lon = lonOf(X, z); M.lat = clampLat(latOf(Y, z)); lastTap = null; if (z < ZMAX) zoomTo(z + 1); else render(); }
          else lastTap = {t: Date.now(), x: px, y: py}; }
        drag = null; } };
    map.addEventListener("pointerup", up); map.addEventListener("pointercancel", up);
    map.addEventListener("wheel", function(e){ e.preventDefault(); zoomTo(M.z + (e.deltaY < 0 ? 1 : -1)); }, {passive: false});
    q(".fkIn").addEventListener("click", function(){ zoomTo(M.z + 1); }); q(".fkOut").addEventListener("click", function(){ zoomTo(M.z - 1); });
    var go = function(lat, lon, z){ M.lat = clampLat(+lat); M.lon = +lon; M.z = Math.max(ZMIN, Math.min(ZMAX, z)); list.innerHTML = ""; render(); };
    var search = function(){ var t = inp.value.trim(); list.innerHTML = ""; if (!t){ msg("住所を入れてください", true); return; } msg("探しています…"); try { inp.blur(); } catch(e){}
      fetch(GEO + encodeURIComponent(t)).then(function(r){ if (!r.ok) throw new Error("http"); return r.json(); }).then(function(a){
        a = (Array.isArray(a) ? a : []).filter(function(o){ return o && o.geometry && o.geometry.coordinates && isFinite(o.geometry.coordinates[0]) && isFinite(o.geometry.coordinates[1]); });
        if (!a.length){ msg("見つかりませんでした。市や町の名前から入れるか、地図を指で動かして合わせてください", true); return; }
        var pick = function(o){ var ti = String((o.properties && o.properties.title) || t); inp.value = ti; go(o.geometry.coordinates[1], o.geometry.coordinates[0], /[0-9０-９]/.test(ti) ? 17 : 15); msg("○が計画地の上に来るように、指で合わせてください"); };
        if (a.length === 1){ pick(a[0]); return; }
        msg("いくつか見つかりました。えらんでください"); a.slice(0, 6).forEach(function(o){ var b = document.createElement("button"); b.type = "button"; b.textContent = String((o.properties && o.properties.title) || ""); b.addEventListener("click", function(){ pick(o); }); list.appendChild(b); });
      }).catch(function(){ msg("住所で探せませんでした（電波が弱いか、検索が止まっています）。地図を指で動かして合わせてください", true); }); };
    q(".fkGo").addEventListener("click", search); inp.addEventListener("keydown", function(e){ if (e.key === "Enter"){ e.preventDefault(); search(); } });
    q(".fkHere").addEventListener("click", function(){ if (!navigator.geolocation){ msg("この端末では現在地を使えません。住所で探すか、地図を指で動かしてください", true); return; } msg("現在地を調べています…");
      navigator.geolocation.getCurrentPosition(function(p){ go(p.coords.latitude, p.coords.longitude, 19); msg("○が計画地の上に来るように、指で合わせてください"); }, function(){ msg("現在地を取れませんでした（位置情報の許可が要ります）。住所で探すか、地図を指で動かしてください", true); }, {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000}); });
    var close = function(){ window.removeEventListener("resize", render); el.remove(); };
    var reopen = function(){ try { var box = document.getElementById("dz411"); if (box && box.style.display !== "none" && typeof dzOpen411 === "function") dzOpen411(); } catch(e){} };
    q(".fkClose").addEventListener("click", close);
    okBtn.addEventListener("click", function(){ if (M.z < 12 && !lot){ msg("もっと大きくして、○を計画地に合わせてください（＋か、2本指で広げる）", true); return; }
      var nf = {lat: Math.round(M.lat * 1e6) / 1e6, lon: Math.round(M.lon * 1e6) / 1e6, sc: sc, ad: inp.value.trim().slice(0, 60)};
      if (lot && lot.length >= 3){ var la = 0, lo = 0; lot.forEach(function(v){ la += v[0]; lo += v[1]; }); nf.lat = Math.round(la / lot.length * 1e6) / 1e6; nf.lon = Math.round(lo / lot.length * 1e6) / 1e6; nf.lot = lot.map(function(v){ return [Math.round(v[0] * 1e6) / 1e6, Math.round(v[1] * 1e6) / 1e6]; }); }
      try { S.fukin = nf; save(); } catch(e){}
      try { localStorage.setItem(LASTKEY, JSON.stringify({lat: nf.lat, lon: nf.lon, z: M.z})); } catch(e){}
      msg("地図を作っています…"); okBtn.disabled = true; var fin = false, end = function(){ if (fin) return; fin = true; close(); reopen(); }; compose(cur(), end); setTimeout(end, 15000); });
    var del = q(".fkDel"); if (del) del.addEventListener("click", function(){ try { delete S.fukin; save(); } catch(e){} close(); reopen(); });
    window.addEventListener("resize", render);
    /* 案内の字が2行になる等で地図の大きさが変わったら、描き直す（地図と敷地の形がずれないように） */
    try { if (window.ResizeObserver){ var ro = new ResizeObserver(function(){ if (document.body.contains(el)) render(); else ro.disconnect(); }); ro.observe(map); } } catch(e){}
    lotBar(); if (f && !lot) fitFrame();   /* 場所が決まっている家は、紙に入る範囲が見える大きさで開く（敷地の形がある時は、角を直せる大きさ） */
    scSet(sc);
  }
  return {on: function(){ return !!cur(); }, cur: cur, draw: draw, notes: notes, bar: bar, open: openPick, compose: compose, _cache: CACHE, _m: {wx: wx, wy: wy, lonOf: lonOf, latOf: latOf, res: res}};
})();
