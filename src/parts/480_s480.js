
/* ---------- CAD-789：床の仕上げの柄（2026-11-29 Claude）----------
   翔伍「床の仕上げ決めてもどうなってるかわからない。やっぱり絵でわかるようにした方がいいよね？」
   ・新しい図面の部屋に、床の柄を細い線で描く（色は付けない＝そのまま印刷できる）。使った柄は図面の下に凡例。
     フローリング＝303の板と継ぎ目（互い違い）／無垢板＝120の細い板／フロアタイル＝455の格子／クッションフロア＝斜めの線／畳＝910×1820の畳割り／土間＝斜めの格子。
   ・床を選ぶ画面のボタンにも、同じ柄の見本と「✓ 今これ」。
   ・柄の線は、ZUMEN（図面）と床を選ぶ画面の両方がここ（FLPAT789.segs）を使う。 */
(function(){
  "use strict";
  if (window.FLPAT789) return;
  var NAMES = { flComp: "フローリング", floorFin: "フロアタイル", flCF: "クッションフロア", flMuku: "無垢板15ミリ", flMuku30: "無垢板30ミリ", flHerring: "ヘリンボーン", flCarpet: "タイルカーペット", flDoma: "土間", tatami: "畳" };
  /* 四角 (x0,y0)-(x1,y1) の中の柄の線。s＝1mm あたりの長さ（図面は1、見本は小さく） */
  function segs(k, x0, y0, x1, y1, s){
    var out = [], horiz = (x1 - x0) >= (y1 - y0), e = .5;
    function strips(sp, jl){   /* 長い方に沿った板。継ぎ目は1列おきに半分ずらす */
      var a, b, r, p, q, st = sp * s, js = jl * s;
      if (horiz){ for (a = y0 + st; a < y1 - e; a += st) out.push([x0, a, x1, a]); for (b = y0, r = 0; b < y1 - e; b += st, r++){ q = Math.min(y1, b + st); for (p = x0 + (r % 2 ? js / 2 : js); p < x1 - e; p += js) out.push([p, b, p, q]); } }
      else { for (a = x0 + st; a < x1 - e; a += st) out.push([a, y0, a, y1]); for (b = x0, r = 0; b < x1 - e; b += st, r++){ q = Math.min(x1, b + st); for (p = y0 + (r % 2 ? js / 2 : js); p < y1 - e; p += js) out.push([b, p, q, p]); } }
    }
    function grid(ax, ay){ var p; for (p = x0 + ax * s; p < x1 - e; p += ax * s) out.push([p, y0, p, y1]); for (p = y0 + ay * s; p < y1 - e; p += ay * s) out.push([x0, p, x1, p]); }
    function diag(sp, dir){   /* 45度の線。dir 1＝「／」、-1＝「＼」 */
      var st = sp * s * Math.SQRT2, c, xa, xb;
      if (dir > 0){ for (c = x0 + y0 + st; c < x1 + y1 - e; c += st){ xa = Math.max(x0, c - y1); xb = Math.min(x1, c - y0); if (xb > xa + e) out.push([xa, c - xa, xb, c - xb]); } }
      else { for (c = x0 - y1 + st; c < x1 - y0 - e; c += st){ xa = Math.max(x0, c + y0); xb = Math.min(x1, c + y1); if (xb > xa + e) out.push([xa, xa - c, xb, xb - c]); } }
    }
    /* 板の幅・タイルの大きさは立体（Fable の TEX）とそろえる：woodA＝1818に12列（151.5）、woodB＝15列（121.2）、woodC＝10列（181.8）。フロアタイル＝石目450角（翔伍 11/29） */
    if (k === "flComp") strips(151.5, 909);
    else if (k === "flMuku") strips(121.2, 909);
    else if (k === "flMuku30") strips(181.8, 1818);
    else if (k === "floorFin") grid(450, 450);
    else if (k === "flCarpet") grid(500, 500);   /* CAD-902：タイルカーペット 500角 */
    else if (k === "flCF") diag(200, 1);
    else if (k === "tatami"){ var M = s >= .5 ? mats(x0, y0, x1, y1) : null; if (M) M.forEach(function(m){ out.push([m[0], m[1], m[2], m[1]], [m[2], m[1], m[2], m[3]], [m[2], m[3], m[0], m[3]], [m[0], m[3], m[0], m[1]]); }); else if (horiz) grid(1820, 910); else grid(910, 1820); }   /* 畳割りは立体と同じ（RITTAI.mats） */
    else if (k === "flDoma"){ diag(260, 1); diag(260, -1); }
    return out;
  }
  /* CAD-791：立体と同じ床の絵（Fable の TEXDEF。RITTAI.floorTex）。画面の平面図と選ぶ画面の見本に使う。大きい絵は512点に縮めて1回だけ作る */
  var TX = {};
  function tex(k){
    if (TX[k] !== undefined) return TX[k]; var r = null;
    try { var t = (window.RITTAI && RITTAI.floorTex) ? RITTAI.floorTex(k) : null; if (t && t.canvas){ var n = Math.min(512, t.canvas.width), c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").drawImage(t.canvas, 0, 0, n, n); r = { url: c.toDataURL("image/jpeg", .86), mm: t.mm, name: t.name }; } } catch(e){ r = null; }
    TX[k] = r; return r;
  }
  /* 畳割り：半畳（910）のます目に、立体と同じ並べ方（RITTAI.mats）。畳1枚ずつの四角（mm） */
  function mats(x0, y0, x1, y1){
    var W = x1 - x0, H = y1 - y0, nx = Math.max(1, Math.round(W / 910)), ny = Math.max(1, Math.round(H / 910)), cw = W / nx, ch = H / ny, M = null;
    try { M = (window.RITTAI && RITTAI.mats) ? RITTAI.mats(nx, ny) : null; } catch(e){ M = null; }
    return (M && M.length) ? M.map(function(m){ return [x0 + m[0] * cw, y0 + m[1] * ch, x0 + m[2] * cw, y0 + m[3] * ch]; }) : null;
  }
  /* 選ぶ画面の見本（小さな絵）。立体の絵があればそれ、無ければ線の柄 */
  function svg(k, w, h){
    if (!NAMES[k]) return "";
    var t = tex(k); if (t) return '<span aria-hidden="true" style="flex:0 0 auto;display:inline-block;width:' + w + "px;height:" + h + "px;border:1px solid #AB9479;border-radius:3px;background:url(" + t.url + ") center/" + (k === "tatami" ? "60px" : "120px") + ' repeat"></span>';
    var s = w / (k === "tatami" ? 2730 : 1820), d = segs(k, 0, 0, w, h, s).map(function(q){ return "M" + q[0].toFixed(1) + " " + q[1].toFixed(1) + "L" + q[2].toFixed(1) + " " + q[3].toFixed(1); }).join("");
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" style="flex:0 0 auto;background:#fff;border:1px solid #AB9479;border-radius:3px" aria-hidden="true"><path d="' + d + '" stroke="#8C8070" stroke-width="1" fill="none"/></svg>';
  }
  window.FLPAT789 = { v: 2, names: NAMES, has: function(k){ return !!NAMES[k]; }, segs: segs, svg: svg, tex: tex, mats: mats, color: "#A0968A" };
})();
