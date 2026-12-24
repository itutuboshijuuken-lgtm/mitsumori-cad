  /* ===== 3. 形を組み立てる ===== */
  /* 面をためて、材料ごとにまとめた1つの形にする。三角ごとに札（どの面・どの部屋・どの物か）を持つ */
  function mawari1093(){ try { return !!(typeof S !== "undefined" && S && S.rfMawari); } catch(e){ return false; } }   /* CAD-1093：回り縁を回すか（仕様の天井タブ） */
  function Acc(){ this.b = Object.create(null); this.keys = []; }
  Acc.prototype.tri = function(mk, a, b, c, n, ua, ub, uc, tag){
    var g = this.b[mk]; if (!g){ g = this.b[mk] = { p: [], n: [], u: [], t: [] }; this.keys.push(mk); }
    var ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2], q;
    if (((ey * fz - ez * fy) * n[0] + (ez * fx - ex * fz) * n[1] + (ex * fy - ey * fx) * n[2]) < 0){ q = b; b = c; c = q; q = ub; ub = uc; uc = q; }   /* 表が n の側を向く並びにそろえる */
    g.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    g.n.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    g.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    g.t.push(tag || null);
  };
  Acc.prototype.quad = function(mk, p, n, uv, tag){ this.tri(mk, p[0], p[1], p[2], n, uv[0], uv[1], uv[2], tag); this.tri(mk, p[0], p[2], p[3], n, uv[0], uv[2], uv[3], tag); };
  var NOCAST = { dgroove: 1, glass: 1, ghost: 1, lamp: 1, ao: 1, pool: 1, foot: 1, ring: 1, water: 1 };   /* 影を落とさない材料（ガラス・印・陰の帯など） */
  Acc.prototype.mesh = function(){
    var self = this, grp = new T.Group(), tris = 0;
    [0, 1].forEach(function(nc){
      var keys = self.keys.filter(function(k){ return (NOCAST[k] ? 1 : 0) === nc; }), nv = 0;
      keys.forEach(function(k){ nv += self.b[k].p.length / 3; });
      if (!nv) return;
      var P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), geo = new T.BufferGeometry(), mats = [], tags = [], at = 0;
      keys.forEach(function(k, gi){ var g = self.b[k], c = g.p.length / 3; P.set(g.p, at * 3); N.set(g.n, at * 3); U.set(g.u, at * 2); geo.addGroup(at, c, gi); mats.push(mat(k)); tags = tags.concat(g.t); at += c; });
      geo.setAttribute("position", new T.BufferAttribute(P, 3)); geo.setAttribute("normal", new T.BufferAttribute(N, 3)); geo.setAttribute("uv", new T.BufferAttribute(U, 2));
      var m = new T.Mesh(geo, mats); m.userData.tags = tags; m.castShadow = !nc; m.receiveShadow = !nc; if (nc) m.renderOrder = 2;
      grp.add(m); tris += nv / 3;
    });
    if (!grp.children.length) return null;
    grp.userData.tris = tris;
    return grp;
  };
  var FR0 = { a: [0, 0], ux: 1, uy: 0 };   /* 図面の向きそのまま（s＝x、t＝y） */
  function fpt(fr, s, t, z){ return [(fr.a[0] + fr.ux * s - fr.uy * t) * K, z * K, (fr.a[1] + fr.uy * s + fr.ux * t) * K]; }
  /* 箱。ms＝[＋t側, −t側, s0の端, s1の端, 上, 下] の材料（null の面は作らない）。文字1つなら全部の面 */
  function fbox(acc, fr, s0, s1, t0, t1, z0, z1, ms, tag){
    if (!(s1 - s0 > .5) || !(t1 - t0 > .05) || !(z1 - z0 > .5)) return;
    if (typeof ms === "string") ms = [ms, ms, ms, ms, ms, ms];
    var uS = [[s0 * K, z0 * K], [s1 * K, z0 * K], [s1 * K, z1 * K], [s0 * K, z1 * K]], uT = [[t0 * K, z0 * K], [t1 * K, z0 * K], [t1 * K, z1 * K], [t0 * K, z1 * K]], uF = [[s0 * K, t0 * K], [s1 * K, t0 * K], [s1 * K, t1 * K], [s0 * K, t1 * K]];
    if (ms[0]) acc.quad(ms[0], [fpt(fr, s0, t1, z0), fpt(fr, s1, t1, z0), fpt(fr, s1, t1, z1), fpt(fr, s0, t1, z1)], [-fr.uy, 0, fr.ux], uS, tag);
    if (ms[1]) acc.quad(ms[1], [fpt(fr, s0, t0, z0), fpt(fr, s1, t0, z0), fpt(fr, s1, t0, z1), fpt(fr, s0, t0, z1)], [fr.uy, 0, -fr.ux], uS, tag);
    if (ms[2]) acc.quad(ms[2], [fpt(fr, s0, t0, z0), fpt(fr, s0, t1, z0), fpt(fr, s0, t1, z1), fpt(fr, s0, t0, z1)], [-fr.ux, 0, -fr.uy], uT, tag);
    if (ms[3]) acc.quad(ms[3], [fpt(fr, s1, t0, z0), fpt(fr, s1, t1, z0), fpt(fr, s1, t1, z1), fpt(fr, s1, t0, z1)], [fr.ux, 0, fr.uy], uT, tag);
    if (ms[4]) acc.quad(ms[4], [fpt(fr, s0, t0, z1), fpt(fr, s1, t0, z1), fpt(fr, s1, t1, z1), fpt(fr, s0, t1, z1)], [0, 1, 0], uF, tag);
    if (ms[5]) acc.quad(ms[5], [fpt(fr, s0, t0, z0), fpt(fr, s1, t0, z0), fpt(fr, s1, t1, z0), fpt(fr, s0, t1, z0)], [0, -1, 0], uF, tag);
  }

  /* 段の見切り（CAD-687）：框（上の床のふち。角に面を取る）と、蹴込み（框の下の板）。
     fr＝境目の線（s＝線の向き、＋t＝低い側）。zl＝下の床、zh＝上の床の高さ。段が 200 までなら框が段いっぱい、それより高い時は框 150 ＋ 蹴込み。
     框の上面は、床の仕上げ（厚み3）より少し上。見込み 105、床のふちから 12 出る、面取り 7 */
  function kamachi(acc, fr, s0, s1, zl, zh, tag, c0, c1){   /* c0・c1＝始まり・終わりが出隅か（框は出の分だけ伸ばして角をふさぎ、蹴込みは引っこみの分だけ縮める） */
    var hh = zh - zl; if (!(hh > 8) || !(s1 - s0 > 1)) return;
    var fh = hh <= 200 ? hh : 150, top = zh + 4.5, zb = zh - fh, D = 105, N = 12, B = 7, nf = [-fr.uy, 0, fr.ux], nv = [-fr.uy * .7071, .7071, fr.ux * .7071], k0 = s0 + (c0 ? 3 : 0), k1 = s1 - (c1 ? 3 : 0);
    var u = function(s, v){ return [s * K, v * K]; };
    s0 -= c0 ? N : 0; s1 += c1 ? N : 0;
    acc.quad("kamachi", [fpt(fr, s0, -D, top), fpt(fr, s1, -D, top), fpt(fr, s1, N - B, top), fpt(fr, s0, N - B, top)], [0, 1, 0], [u(s0, -D), u(s1, -D), u(s1, N - B), u(s0, N - B)], tag);        /* 上面 */
    acc.quad("kamachi", [fpt(fr, s0, N - B, top), fpt(fr, s1, N - B, top), fpt(fr, s1, N, top - B), fpt(fr, s0, N, top - B)], nv, [u(s0, N - B), u(s1, N - B), u(s1, N + 3), u(s0, N + 3)], tag);   /* 面取り */
    acc.quad("kamachi", [fpt(fr, s0, N, zb), fpt(fr, s1, N, zb), fpt(fr, s1, N, top - B), fpt(fr, s0, N, top - B)], nf, [u(s0, zb), u(s1, zb), u(s1, top - B), u(s0, top - B)], tag);               /* 見付け（正面） */
    [[s0, -1], [s1, 1]].forEach(function(e){ acc.quad("kamachi", [fpt(fr, e[0], -D, zb), fpt(fr, e[0], N, zb), fpt(fr, e[0], N, top - B), fpt(fr, e[0], -D, top)], [fr.ux * e[1], 0, fr.uy * e[1]], [u(-D, zb), u(N, zb), u(N, top - B), u(-D, top)], tag); });   /* 木口（両端） */
    if (hh > fh){
      acc.quad("kamachi", [fpt(fr, s0, -3, zb), fpt(fr, s1, -3, zb), fpt(fr, s1, N, zb), fpt(fr, s0, N, zb)], [0, -1, 0], [u(s0, -3), u(s1, -3), u(s1, N), u(s0, N)], tag);   /* 框の下端（蹴込みより出ている分） */
      acc.quad("keko", [fpt(fr, k0, -3, zl), fpt(fr, k1, -3, zl), fpt(fr, k1, -3, zb), fpt(fr, k0, -3, zb)], nf, [u(k0, zl), u(k1, zl), u(k1, zb), u(k0, zb)], tag);        /* 蹴込み */
    }
  }
  /* 高さのちがう床（CAD-687）：部屋をます目に割り、ますごとの高さで床を張る。高さの変わり目には框と蹴込み。壁ぎわの陰の帯も、その高さに敷く */
  /* 床の面を1枚張る（Fable 690）。rot＝柄を90度回す（板を南北に流す・畳の長手を南北に向ける）。x・y は mm、zz は m */
  function quadF(acc, mk, x0, y0, x1, y1, zz, rot, tag){
    if (!(x1 - x0 > .5) || !(y1 - y0 > .5)) return;
    acc.quad(mk, [[x0 * K, zz, y0 * K], [x1 * K, zz, y0 * K], [x1 * K, zz, y1 * K], [x0 * K, zz, y1 * K]], [0, 1, 0], rot ? [[y0 * K, x0 * K], [y0 * K, x1 * K], [y1 * K, x1 * K], [y1 * K, x0 * K]] : [[x0 * K, y0 * K], [x1 * K, y0 * K], [x1 * K, y1 * K], [x0 * K, y1 * K]], tag);
  }
  /* 畳の敷き方：半畳のます目 nx×ny に畳を並べる。返す＝[左, 上, 右, 下]（ます目の数え）の並び。4畳半・6畳・8畳・4畳は祝儀敷き、ほかは同じ向きに並べる */
  /* CAD-901（Fable）：祝儀敷きを探す。半畳のます目 nx×ny に、畳（2ます）を「4枚の角が1点に集まらない」ように敷きつめる。ますの数が奇数の時は半畳を1枚（なるべく真ん中）。
     4畳半・6畳・8畳は、昔からの形と同じ物が出る。見つからない時は null（今までの並べ方に戻る） */
  function tatamiShugi901(nx, ny){
    if (nx < 2 || ny < 2 || nx * ny > 96) return null;
    var N = nx * ny, G = [], out = [], id = 0, nodes = 0, LIM = 150000, i;
    function okAt(vx, vy){ if (vx <= 0 || vy <= 0 || vx >= nx || vy >= ny) return true; var a = G[(vy - 1) * nx + vx - 1], b = G[(vy - 1) * nx + vx], c = G[vy * nx + vx - 1], d = G[vy * nx + vx]; if (!a || !b || !c || !d) return true; return !(a !== b && a !== c && a !== d && b !== c && b !== d && c !== d); }
    function chk(x0, y0, x1, y1){ for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) if (!okAt(x, y)) return false; return true; }
    function put(x0, y0, x1, y1, v){ for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) G[y * nx + x] = v; }
    function go(){ if (++nodes > LIM) return false; var k = G.indexOf(0); if (k < 0) return true; var x = k % nx, y = (k - x) / nx, t, tries = (y % 2 === 0) ? [[2, 1], [1, 2]] : [[1, 2], [2, 1]];
      for (t = 0; t < 2; t++){ var w = tries[t][0], hh = tries[t][1]; if (x + w > nx || y + hh > ny) continue; if (w === 2 && G[k + 1]) continue; if (hh === 2 && G[k + nx]) continue;
        var me = ++id; put(x, y, x + w, y + hh, me); out.push([x, y, x + w, y + hh]);
        if (chk(x, y, x + w, y + hh) && go()) return true;
        put(x, y, x + w, y + hh, 0); out.pop(); }
      return false; }
    function start(mono){ G = []; for (var q = 0; q < N; q++) G.push(0); out = []; id = 0; nodes = 0; if (mono){ put(mono[0], mono[1], mono[0] + 1, mono[1] + 1, ++id); out.push([mono[0], mono[1], mono[0] + 1, mono[1] + 1]); } return go(); }
    if (N % 2 === 0) return start(null) ? out : null;
    var cs = []; for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) cs.push([x, y, Math.abs(x - (nx - 1) / 2) + Math.abs(y - (ny - 1) / 2)]);
    cs.sort(function(a, b){ return a[2] - b[2]; });
    for (i = 0; i < cs.length; i++) if (start(cs[i])) return out;
    return null;
  }
  function tatamiCells(nx, ny){
    var P = { "3x3": [[0, 0, 2, 1], [2, 0, 3, 2], [1, 2, 3, 3], [0, 1, 1, 3], [1, 1, 2, 2]], "3x4": [[0, 0, 2, 1], [2, 0, 3, 2], [0, 1, 1, 3], [1, 1, 2, 3], [2, 2, 3, 4], [0, 3, 2, 4]],
      "4x4": [[0, 0, 2, 1], [2, 0, 4, 1], [0, 1, 1, 3], [1, 1, 3, 2], [1, 2, 3, 3], [3, 1, 4, 3], [0, 3, 2, 4], [2, 3, 4, 4]], "2x4": [[0, 0, 2, 1], [0, 1, 1, 3], [1, 1, 2, 3], [0, 3, 2, 4]] }, out = [], i, j;
    if (P[nx + "x" + ny]) return P[nx + "x" + ny];
    if (P[ny + "x" + nx]) return P[ny + "x" + nx].map(function(m){ return [m[1], m[0], m[3], m[2]]; });
    if (nx > 2 && ny > 2){ var sg901 = null; try { sg901 = tatamiShugi901(nx, ny); } catch(e){ sg901 = null; } if (sg901) return sg901; }   /* CAD-901：幅が2ます（畳1枚ぶん）の細長い部屋は、今まで通り同じ向きに並べる（十字にならない） */
    if (ny % 2 === 0){ for (j = 0; j < ny; j += 2) for (i = 0; i < nx; i++) out.push([i, j, i + 1, j + 2]); }
    else if (nx % 2 === 0){ for (j = 0; j < ny; j++) for (i = 0; i < nx; i += 2) out.push([i, j, i + 2, j + 1]); }
    else { for (j = 0; j < ny - 1; j += 2) for (i = 0; i < nx; i++) out.push([i, j, i + 1, j + 2]); for (i = 0; i < nx - 1; i += 2) out.push([i, ny - 1, i + 2, ny]); out.push([nx - 1, ny - 1, nx, ny]); }
    return out;
  }
  /* 畳を敷く：範囲（壁の芯。mm）から ins だけ内へ寄せた中を、半畳のます目で割る。1枚ごとに、畳表（目は長手）と、長手の両側に縁（28）。畳どうしの間は 2 のすき間（2 下がった暗い面が見える）。z は畳の上面（mm） */
  function tatamiDraw(acc, x0, y0, x1, y1, ins, z, tag, yz){
    var nx = clamp(Math.round((x1 - x0) / 910), 1, 16), ny = clamp(Math.round((y1 - y0) / 910), 1, 16);
    var ix0 = x0 + ins[0], iy0 = y0 + ins[1], ix1 = x1 - ins[2], iy1 = y1 - ins[3], cw = (ix1 - ix0) / nx, chh = (iy1 - iy0) / ny, HW = 28, zz = z * K;
    if (!(cw > 300) || !(chh > 300)) return false;
    quadF(acc, "tgap", x0, y0, x1, y1, zz - .002, 0, tag);
    tatamiCells(nx, ny).forEach(function(m){
      var a = ix0 + m[0] * cw + 1, b = iy0 + m[1] * chh + 1, c = ix0 + m[2] * cw - 1, e = iy0 + m[3] * chh - 1, sq = (m[3] - m[1]) === (m[2] - m[0]), ay = sq ? ((m[0] + m[1]) % 2) === 1 : (m[3] - m[1]) > (m[2] - m[0]);   /* ay＝長手が南北。半畳は、市松に向きを替える */
      if (ay){ quadF(acc, "heri", a, b, a + HW, e, zz, 1, tag); quadF(acc, "fl:tatami", a + HW, b, c - HW, e, zz, 1, tag); quadF(acc, "heri", c - HW, b, c, e, zz, 1, tag); }
      else { quadF(acc, "heri", a, b, c, b + HW, zz, 0, tag); quadF(acc, "fl:tatami", a, b + HW, c, e - HW, zz, 0, tag); quadF(acc, "heri", a, e - HW, c, e, zz, 0, tag); }
    });
    /* CAD-1114：壁の無い所の畳寄せ・畳框（木の帯。畳つら）。となりも畳寄せの角は帯を伸ばしてふさぐ */
    if (yz){   /* CAD-1116：畳寄せ・畳框の帯（木の色。畳つら）。1＝壁の無い所の畳寄せ（20）・2＝畳框（45）・3＝壁ぎわの畳寄せ（18）。帯は ins の外側の端の W 分 */
      var YM = "fl:plain#b08a5c" /* CAD-1123：畳寄せ・畳框も1本物＝無地 */, WW = yz.map(function(f){ return f === 2 ? 45 : f === 1 ? 20 : f === 3 ? 18 : 0; });
      var v0 = yz[1] ? iy0 - WW[1] : iy0, v1 = yz[3] ? iy1 + WW[3] : iy1;
      if (yz[0]) quadF(acc, YM, ix0 - WW[0], v0, ix0, v1, zz, 1, tag); if (yz[2]) quadF(acc, YM, ix1, v0, ix1 + WW[2], v1, zz, 1, tag);
      if (yz[1]) quadF(acc, YM, ix0, iy0 - WW[1], ix1, iy0, zz, 0, tag); if (yz[3]) quadF(acc, YM, ix0, iy1, ix1, iy1 + WW[3], zz, 0, tag); }
    return true;
  }
  function floorGrid(acc, d, pts, holes, fm, tf){
    var xs = [], ys = [], L = d.lv || [], i, j;
    [pts].concat(holes).forEach(function(Q){ Q.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); });
    var bx0 = Math.min.apply(null, xs), bx1 = Math.max.apply(null, xs), by0 = Math.min.apply(null, ys), by1 = Math.max.apply(null, ys);
    L.forEach(function(q){ if (q[0] > bx0 && q[0] < bx1) xs.push(q[0]); if (q[2] > bx0 && q[2] < bx1) xs.push(q[2]); if (q[1] > by0 && q[1] < by1) ys.push(q[1]); if (q[3] > by0 && q[3] < by1) ys.push(q[3]); });
    (d.fho || []).forEach(function(c){ if (c[0] > bx0 && c[0] < bx1) xs.push(c[0]); if (c[2] > bx0 && c[2] < bx1) xs.push(c[2]); if (c[1] > by0 && c[1] < by1) ys.push(c[1]); if (c[3] > by0 && c[3] < by1) ys.push(c[3]); });   /* 階段の穴（Fable 697） */
    var WL = d.wl || [];
    WL.forEach(function(w){ [w[0], w[2]].forEach(function(v){ if (v > bx0 && v < bx1) xs.push(v); }); [w[1], w[3]].forEach(function(v){ if (v > by0 && v < by1) ys.push(v); }); });
    function underWall(x, y){ return WL.some(function(w){ return segD(x, y, w[0], w[1], w[2], w[3]) < 40; }); }
    xs = uniq(xs); ys = uniq(ys);
    var nx = xs.length - 1, ny = ys.length - 1, C = [], E = [];
    function lvP(x, y){ if (!inPoly(x, y, pts) || holes.some(function(h){ return inPoly(x, y, h); })) return null; if (d.fho && d.fho.some(function(c){ return x > c[0] && x < c[2] && y > c[1] && y < c[3]; })) return false; for (var m = L.length - 1; m >= 0; m--){ var q = L[m]; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return q[4]; } return d.dz || 0; }
    function at(a, b){ return (a < 0 || b < 0 || a >= nx || b >= ny) ? null : C[b * nx + a]; }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) C.push(lvP((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2));
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++){
      var lv = C[j * nx + i]; if (lv === null || lv === false) continue;   /* false＝階段の穴 */
      var x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], z = lv * K;
      quadF(acc, fm, x0, y0, x1, y1, z, d.fr, tf);
      [[i - 1, j, 0, x0, y0, y1, -1], [i + 1, j, 0, x1, y0, y1, 1], [i, j - 1, 1, y0, x0, x1, -1], [i, j + 1, 1, y1, x0, x1, 1]].forEach(function(e){   /* [となりのます, 縦0・横1, 線の位置, 始まり, 終わり, となりの向き] */
        var nb = at(e[0], e[1]);
        if (nb === false) return;   /* 階段の穴のふち：陰の帯も框も作らない */
        if (nb === null){   /* 部屋のふち：陰の帯 */
          var c0 = e[3] - e[6] * 62, c1 = e[3] - e[6] * 300, q = e[2] === 0 ? [[c0, e[4]], [c0, e[5]], [c1, e[5]], [c1, e[4]]] : [[e[4], c0], [e[5], c0], [e[5], c1], [e[4], c1]];
          acc.quad("ao", q.map(function(p){ return [p[0] * K, z + .004, p[1] * K]; }), [0, 1, 0], [[0, 0], [0, 0], [0, 1], [0, 1]], null);
        } else if (nb < lv - 8 && !(e[2] === 0 ? underWall(e[3], (e[4] + e[5]) / 2) : underWall((e[4] + e[5]) / 2, e[3]))) E.push([e[2], e[3], e[4], e[5], e[6], nb, lv]);
      });
    }
    E.sort(function(p, q){ return p[0] - q[0] || p[1] - q[1] || p[4] - q[4] || p[5] - q[5] || p[6] - q[6] || p[2] - q[2]; });
    var runs = [];
    E.forEach(function(e){ var p = runs[runs.length - 1]; if (p && p[0] === e[0] && p[1] === e[1] && p[4] === e[4] && p[5] === e[5] && p[6] === e[6] && Math.abs(p[3] - e[2]) < .5) p[3] = e[3]; else runs.push(e.slice()); });
    runs.forEach(function(e){   /* 変わり目ごとに框。出隅（上の床がそこで終わる角）では、框の出の分だけ伸ばして角をふさぐ */
      var a = e[2], b = e[3], hi = e[1] - e[4] * 6, ext = function(c){ var v = e[0] === 0 ? lvP(hi, c) : lvP(c, hi); return (v === null || v === false || v < e[6] - 8) ? 1 : 0; }, ea = ext(a - 6), eb = ext(b + 6), rev = (e[0] === 0) === (e[4] > 0), fr;   /* rev＝線の向きが、数の大きい方から小さい方へ */
      if (e[0] === 0) fr = rev ? { a: [e[1], b], ux: 0, uy: -1 } : { a: [e[1], a], ux: 0, uy: 1 };
      else fr = rev ? { a: [b, e[1]], ux: -1, uy: 0 } : { a: [a, e[1]], ux: 1, uy: 0 };
      kamachi(acc, fr, 0, b - a, e[5], e[6], { k: "step", room: d.id }, rev ? eb : ea, rev ? ea : eb);
    });
  }

  /* 開口の枠と窓。扉そのものは、開く動きのために別の部品（buildDoor）で作る */
  /* 窓（CAD-688）：外の枠、障子の框とガラス（幅 1200 から上は2枚の引違い。FIX は1枚）、室内側の額縁（腰窓は下に膳板）。
     アルミの色は、外壁の外側の面だけ濃い色（aluO）、室内から見える面はシルバー（aluI）。額縁は白。ガラスは面1枚（両側から見える材料） */
  function winFit(acc, fr, d, o, tag){
    var h = d.th / 2, s0 = o.s0, s1 = o.s1, z0 = o.z0, z1 = o.z1, w = s1 - s0, f = 32, st = 38, mid = (s0 + s1) / 2;
    var exP = d.sp.some(function(g){ return g.m === "ext"; }), exM = d.sm.some(function(g){ return g.m === "ext"; }), FM = [exP ? "aluO" : "aluI", exM ? "aluO" : "aluI", "aluI", "aluI", "aluI", "aluI"], inS = exP ? -1 : 1;
    /* CAD-1213（翔伍 12/24）：外壁の窓は、アルミの枠を外側だけにする。室内側の奥行き約90（窓のアングル〜壁の面）は、窓枠（木の枠）かクロス巻き。
       前は壁の厚みぜんぶがアルミで、窓枠の材を選んでも、いちばん見える内側の面に出なかった。障子も外側へ寄せる（実物と同じ、部屋から見て奥） */
    var one = exP !== exM, dz = one ? Math.max(h - 82, -h + 45) : h + 6, tA = one && exP ? -dz : -h - 6, tB = one && exM ? dz : h + 6, sh = one ? -inS * Math.max(0, Math.min(35, h - 26)) : 0;
    fbox(acc, fr, s0, s0 + f, tA, tB, z0, z1, FM, tag); fbox(acc, fr, s1 - f, s1, tA, tB, z0, z1, FM, tag);
    fbox(acc, fr, s0 + f, s1 - f, tA, tB, z1 - f, z1, FM, tag); fbox(acc, fr, s0 + f, s1 - f, tA, tB, z0, z0 + f, FM, tag);
    var a = s0 + f, b = s1 - f, za = z0 + f, zb = z1 - f;
    function pane(p0, p1, tc, sw){   /* 障子1枚：框4辺（下框は少し高い）とガラス。sw＝框の見付け */
      if (!(p1 - p0 > sw * 2 + 40) || !(zb - za > sw * 2 + 60)) return;
      fbox(acc, fr, p0, p0 + sw, tc - 13, tc + 13, za, zb, FM, tag); fbox(acc, fr, p1 - sw, p1, tc - 13, tc + 13, za, zb, FM, tag);
      fbox(acc, fr, p0 + sw, p1 - sw, tc - 13, tc + 13, zb - sw, zb, FM, tag); fbox(acc, fr, p0 + sw, p1 - sw, tc - 13, tc + 13, za, za + sw + 14, FM, tag);
      fbox(acc, fr, p0 + sw, p1 - sw, tc - 1, tc + 1, za + sw + 14, zb - sw, ["glass", null, null, null, null, null], tag);
    }
    if (o.cat === "FIX" || !(w >= 1200)) pane(a, b, sh, o.cat === "FIX" ? 16 : st);
    else {   /* 引違い：室内側の1枚と外側の1枚が、真ん中で重なる。室内側にクレセント */
      pane(a, mid + st / 2, inS * 15 + sh, st); pane(mid - st / 2, b, -inS * 15 + sh, st);
      var zc = Math.min(zb - 200, Math.max(za + 200, z0 + (z1 - z0) * .5)); fbox(acc, fr, mid - 9, mid + 9, (inS > 0 ? 28 : -44) + sh, (inS > 0 ? 44 : -28) + sh, zc - 34, zc + 34, "steel", tag);
    }
    [[1, exP], [-1, exM]].forEach(function(q){   /* 額縁：室内側だけ */
      if (q[1]) return;
      var sd = q[0], CM = o.cm || "casing", cw = 26, t0 = sd > 0 ? h : -h - 12, t1 = sd > 0 ? h + 12 : -h, zl = z0 > 60 ? z0 - cw : z0;
      if (one){   /* 窓枠（木の枠）：奥行き dz〜壁の面＋ちり10。クロス巻きは、壁の面までクロス */
        var RM = o.cw ? "cloth" : CM, e1 = o.cw ? 0 : 10, g2 = f + 2, u0 = sd > 0 ? dz : -h - e1, u1 = sd > 0 ? h + e1 : -dz;
        fbox(acc, fr, s0, s0 + g2, u0, u1, z0, z1, RM, tag); fbox(acc, fr, s1 - g2, s1, u0, u1, z0, z1, RM, tag); fbox(acc, fr, s0 + g2, s1 - g2, u0, u1, z1 - g2, z1, RM, tag);
        if (z0 > 60 && !o.cw) fbox(acc, fr, s0 + g2, s1 - g2, u0, u1, z0, z0 + g2, RM, tag);
        if (o.cw && z0 > 60){ fbox(acc, fr, s0 + g2, s1 - g2, u0, u1, z0, z0 + g2 - cw, "cloth", tag); fbox(acc, fr, s0 + g2, s1 - g2, u0, u1, z0 + g2 - cw, z0 + g2, "casing", tag); fbox(acc, fr, s0 - 30, s1 + 30, sd > 0 ? h : -h - 24, sd > 0 ? h + 24 : -h, z0 + g2 - cw, z0 + g2, "casing", tag); }   /* CAD-1137：クロス巻きは3方。下はカウンター（膳板） */
      }
      if (o.cw || (one && o.cm && !o.cs)) return;   /* 額縁（ケーシング）の付かない形（ノンケーシング）を選んだ時は、まわりの額縁は無し */
      fbox(acc, fr, s0 - cw, s0, t0, t1, zl, z1 + cw, CM, tag); fbox(acc, fr, s1, s1 + cw, t0, t1, zl, z1 + cw, CM, tag); fbox(acc, fr, s0, s1, t0, t1, z1, z1 + cw, CM, tag);
      if (z0 > 60) fbox(acc, fr, s0, s1, sd > 0 ? h : -h - 24, sd > 0 ? h + 24 : -h, z0 - cw, z0, CM, tag);   /* 膳板 */
    });
  }
  function fitting(acc, fr, d, o){
    var h = d.th / 2, tag = { k: "sash", id: o.id }, s0 = o.s0, s1 = o.s1, z0 = o.z0, z1 = o.z1, w = s1 - s0, mid = (s0 + s1) / 2, f;
    if (o.ty === "gap"){
      f = 25; fbox(acc, fr, s0, s0 + f, -h - 6, h + 6, z0, z1, "wframe", tag); fbox(acc, fr, s1 - f, s1, -h - 6, h + 6, z0, z1, "wframe", tag); fbox(acc, fr, s0 + f, s1 - f, -h - 6, h + 6, z1 - f, z1, "wframe", tag);
    } else if (o.ty !== "win"){
      f = 30; var exP2 = d.sp.some(function(g){ return g.m === "ext"; }), exM2 = d.sm.some(function(g){ return g.m === "ext"; });
      var fm = o.cat === "浴室ドア" ? "plate" : (o.ext && o.ty === "door") ? [exP2 ? "aluO" : "aluI", exM2 ? "aluO" : "aluI", "aluI", "aluI", "aluI", "aluI"] : o.col ? "wframe:" + o.col : "wframe";   /* 玄関の枠：外を向く面だけ濃い色、室内から見える面はシルバー（窓と同じ決まり） */
      var pj = (o.pb && (o.n === 1 || o.n === -1)) ? (o.pk > 0 ? 0 : 1) : -1;   /* 標準の片引き戸（Fable 698）：戸袋の側の縦枠（0＝s0 の側、1＝s1 の側）は、薄い壁の側の半分だけ */
      fbox(acc, fr, s0, s0 + f, pj === 0 && o.n < 0 ? 0 : -h - 8, pj === 0 && o.n > 0 ? 0 : h + 8, z0, z1, fm, tag); fbox(acc, fr, s1 - f, s1, pj === 1 && o.n < 0 ? 0 : -h - 8, pj === 1 && o.n > 0 ? 0 : h + 8, z0, z1, fm, tag); fbox(acc, fr, s0 + f, s1 - f, -h - 8, h + 8, z1 - f, z1, fm, tag);
      if (pj >= 0 && fin(o.p0) && fin(o.p1)){ var tA = o.n > 0 ? 0 : -h - 8, tB = o.n > 0 ? h + 8 : 0;   /* 戸が走る側の半分 */
        fbox(acc, fr, pj === 0 ? o.p0 : o.p0 - f, pj === 0 ? o.p1 + f : o.p1, tA, tB, z1 - f, z1, fm, tag);                 /* 鴨居：戸袋の上まで通す */
        fbox(acc, fr, pj === 0 ? o.p0 : o.p1 - f, pj === 0 ? o.p0 + f : o.p1, tA, tB, z0, z1 - f, fm, tag); }               /* 戸尻（戸袋の奥）の縦枠 */
      if (o.ty === "door" && o.cat !== "浴室ドア" && fin(o.n) && o.n){   /* 戸当り（Fable 691）：開き戸が閉まった時に当たる桟。開く向きの反対側に、枠から 12 出る */
        var ta = o.n > 0 ? -44 : 20, tb = o.n > 0 ? -20 : 44, fs = (typeof fm === "string") ? fm : "aluI";   /* 玄関の戸当りは室内側にあるので、シルバー */
        fbox(acc, fr, s0 + f, s0 + f + 12, ta, tb, z0, z1 - f, fs, tag); fbox(acc, fr, s1 - f - 12, s1 - f, ta, tb, z0, z1 - f, fs, tag); fbox(acc, fr, s0 + f + 12, s1 - f - 12, ta, tb, z1 - f - 12, z1 - f, fs, tag);
      }
      if (o.ext && o.ty === "door") fbox(acc, fr, s0 + f, s1 - f, -h - 8, h + 8, z0, z0 + 14, "sill", tag);   /* 玄関の沓摺り（ステンレス） */
    } else winFit(acc, fr, d, o, tag);
  }

  function colOf1124(col, name){   /* CAD-1125：カタログの色・名前の言葉 → 立体の色（大まか）。分からない時は "" */
    var s = String(col || "") + " " + String(name || "");
    if (/アルミ|シルバー|ステンレス|ステン|SUS/.test(s)) return "#b9bdc1"; if (/真鍮|ゴールド|ブラス/.test(s)) return "#b8973f";
    if (/ブラック|黒/.test(s)) return "#2b2b2b"; if (/白|ホワイト/.test(s)) return "#eeeae2";
    if (/ダーク|ビター|ショコラ|ウォールナット|ウオールナット|ウォルナット/.test(s)) return "#4a3526"; if (/ミディアム|ブラウン|茶|チェリー/.test(s)) return "#8a5a3c";
    if (/グレー|灰|グレージュ/.test(s)) return "#9ea2a6"; if (/ナチュラル|ライト|ベージュ|メープル|オーク|アッシュ|ペール|クリア|木目/.test(s)) return "#c9a77a";
    return "";
  }
  function mawSpec1127(){   /* CAD-1127：選んだ回り縁（S.zou936.mawaribuchi）。選んでいない時は今まで通り 高さ22・出14・白 */
    var c = null; try { c = (typeof S !== "undefined" && S && S.zou936) ? S.zou936.mawaribuchi : null; } catch(e){ c = null; }
    var H = c && +c.H > 0 ? Math.max(10, Math.min(80, +c.H)) : 22, D = c && +c.D > 0 ? Math.max(5, Math.min(30, +c.D)) : 14, hex = c && c.col ? (colOf1124(c.col, c.label) || "#d6b98e") : "";
    if (hex === "#eeeae2") hex = "";
    return { H: H, D: D, ms: hex ? "fl:plain" + hex : "crown" };
  }
  function hbSpec1122(room, fk){   /* CAD-1122（翔伍 12/15「巾木も立体で触れて変えれる様にしないとだよ。色とか幅とか高さとか」）：選んだ巾木（S.zou936.habaki）の高さ・厚み・色。選んでいない時は今まで通り 高さ60・厚み9・白 */
    var c = null; try { c = (typeof S !== "undefined" && S && S.zou936) ? S.zou936.habaki : null; } catch(e){ c = null; }
    var o28 = null; try { var H28 = (typeof S !== "undefined" && S && S.hb1128) || {}; o28 = (fk && H28[(S.fi || 0) + ":f" + fk]) || (room ? H28[(S.fi || 0) + ":" + room] : null) || null; } catch(e){ o28 = null; }   /* CAD-1129：部屋ごと／CAD-1130：面ごと（面が先） */
    if (o28 && o28.m === "none") return null; if (o28 && o28.m === "on" && o28.z) c = o28.z;
    var H = c && +c.H > 0 ? Math.min(150, +c.H) : 60, D = c && +c.D > 0 ? Math.min(20, +c.D) : 9, col = String((c && c.col) || ""), hex = col ? (colOf1124(col, c && c.label) || "#d6b98e") : "";
    if (hex === "#eeeae2") hex = "";   /* 白は今まで通りの白い巾木 */
    return { H: H, D: D, ms: hex ? "fl:plain" + hex : "base" };   /* CAD-1123：巾木は1本物。床の板の柄（継ぎ目の縞）は使わない */
  }
  function ksmSpec1151(){   /* CAD-1151：階段の吹き抜けの胴見切り（S.ksm1151＝{m:"on", z（選んだ商品）}）。なし・決めていない時は null。おまかせは木の色（翔伍 12/15「白だと気づかなかったから、ついてるときわかる様に」） */
    var o = null; try { o = (typeof S !== "undefined" && S) ? S.ksm1151 : null; } catch(e){ o = null; }
    if (!o || o.m !== "on") return null;
    var z = o.z || null; if (!z) try { z = window.ZOU935 && ZOU935.autoDou1151 ? ZOU935.autoDou1151() : null; } catch(e){ z = null; }
    var H = z && +z.H > 0 ? Math.max(20, Math.min(200, +z.H)) : 103, D = z && +z.D > 0 ? Math.max(3, Math.min(30, +z.D)) : 7, hex = (z && z.col) ? colOf1124(z.col, z.label) : "";
    return { H: H, D: D, ms: "fl:plain" + (hex || "#c9a77a") };
  }
  function nohb1116(fr, s0, s1, tt){   /* CAD-1116：壁の線 s0〜s1 のうち、部屋の側（tt）が巾木を回さない畳の範囲に入っていない所 */
    if (!NOHABA1116.length) return [[s0, s1]];
    var out = [], cur = null;
    for (var s = s0; s < s1 - .5; s += 50){ var e = Math.min(s1, s + 50), m = (s + e) / 2, x = fr.a[0] + fr.ux * m - fr.uy * tt, y = fr.a[1] + fr.uy * m + fr.ux * tt;
      if (NOHABA1116.some(function(r){ return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1; })){ cur = null; continue; }
      if (cur) cur[1] = e; else { cur = [s, e]; out.push(cur); } }
    return out;
  }
  function buildWall(d){
    var acc = new Acc(), fr = d, h = d.th / 2;
    if (d.ghost){ fbox(acc, fr, 0, d.len, -h, h, 0, d.top, "ghost", { k: "ghost", wall: d.id }); return acc.mesh(); }
    var RB = 180, RT = 220, RC = 170, CO = 62;   /* 陰の帯：床ぎわ・天井ぎわ・入隅の幅（mm）と、壁の芯から面までの見込み */
    var SW = d.sw || null, KS = SW ? ksmSpec1151() : null, UPA = SW ? new Acc() : null, nUP = 0;   /* CAD-1151：吹き抜けに伸ばす所（02 の SW1151）・胴見切り・上の階の天井まで伸ばす面（「上から」では消す組） */
    function swCut(r0, r1, sd, k){   /* [r0, r1] から、吹き抜けの所（その面・その向き k）を抜いた残り */
      var out = [[r0, r1]]; if (!SW) return out;
      SW.forEach(function(q){ if (q.sd !== sd || q.k !== k) return; var nx = []; out.forEach(function(v){ if (q.s1 <= v[0] + .5 || q.s0 >= v[1] - .5){ nx.push(v); return; } if (q.s0 - v[0] > .5) nx.push([v[0], q.s0]); if (v[1] - q.s1 > .5) nx.push([q.s1, v[1]]); }); out = nx; });
      return out;
    }
    function swFace(g, t, n, a, b, z0, z1, sd){   /* 吹き抜けの側の面を、下の階の床まで（dn）・上の階の天井まで（up）同じ仕上げで伸ばす。胴見切り「あり」の時は2階の床の高さに帯 */
      SW.forEach(function(q){
        if (q.sd !== sd) return; var a1 = Math.max(a, q.s0), b1 = Math.min(b, q.s1); if (!(b1 - a1 > .5)) return;
        var tg = { k: "face", wall: d.id, side: sd, room: g.room }, uv = function(za, zb){ return [[a1 * K, za * K], [b1 * K, za * K], [b1 * K, zb * K], [a1 * K, zb * K]]; };
        var band = function(ac){ if (KS) fbox(ac, fr, a1, b1, sd > 0 ? t : t - KS.D, sd > 0 ? t + KS.D : t, q.kz - KS.H / 2, q.kz + KS.H / 2, KS.ms, { k: "face", wall: d.id, side: sd, room: g.room, ksm: 1 }); };
        if (q.k === "dn" && d.z0 <= .5 && z0 <= d.z0 + .5){ acc.quad(g.m, [fpt(fr, a1, t, q.z0), fpt(fr, b1, t, q.z0), fpt(fr, b1, t, 0), fpt(fr, a1, t, 0)], n, uv(q.z0, 0), tg); band(acc); }
        if (q.k === "up" && z1 >= d.top - .5 && q.z1 > z1 + .5){ UPA.quad(g.m, [fpt(fr, a1, t, z1), fpt(fr, b1, t, z1), fpt(fr, b1, t, q.z1), fpt(fr, a1, t, q.z1)], n, uv(z1, q.z1), tg); band(UPA); nUP++; }
      });
    }
    function side(sg, t, n, s0, s1, z0, z1, sd){
      for (var i = 0; i < sg.length; i++){
        var g = sg[i], a = Math.max(s0, g.s0), b = Math.min(s1, g.s1);
        if (!(b - a > .5)) continue;
        acc.quad(g.m, [fpt(fr, a, t, z0), fpt(fr, b, t, z0), fpt(fr, b, t, z1), fpt(fr, a, t, z1)], n, [[a * K, z0 * K], [b * K, z0 * K], [b * K, z1 * K], [a * K, z1 * K]], { k: "face", wall: d.id, side: sd, room: g.room });
        if (SW) swFace(g, t, n, a, b, z0, z1, sd);   /* CAD-1151 */
        var runs = [[a, b, 0]];   /* 床の高さで区切る（CAD-687）：[始まり, 終わり, 床の高さ] */
        if (g.lv && z0 <= .5){ runs = []; var at2 = a; g.lv.forEach(function(q){ var ra = Math.max(a, q[0]), rb = Math.min(b, q[1]); if (!(rb - ra > .5)) return; if (ra - at2 > .5) runs.push([at2, ra, 0]); runs.push([ra, rb, q[2]]); at2 = rb; }); if (b - at2 > .5) runs.push([at2, b, 0]); }
        runs.forEach(function(q){ if (!(q[2] < 0)) return;   /* CAD-919：土間の壁の足元＝玄関巾木（翔伍 12/05「灰色の帯が本物の玄関巾木になっていない」）。
             前は土間の面から床の高さまでを、コンクリの色の帯1枚でふさいでいた。本物は、土間の面から高さ100の玄関巾木（タイル・石。出12）を付け、その上は壁の仕上げ（クロス）が下りてくる。
             床の高さまでが 120 より低い時は、巾木を床の高さまで上げる（細いクロスの帯は実際には作らない） */
          var zt = 4;   /* CAD-923：玄関巾木の上面は框の上面（床＋4.5）とそろえる（翔伍 12/07「上面が揃うので、そのまま巾木も玄関框の上を通る」）。框の上面とぶつからないよう 0.5 だけ下げる。上には壁のボードが載り、ふつうの巾木が通る */
          fbox(acc, fr, q[0], q[1], sd > 0 ? t : t - 30, sd > 0 ? t + 30 : t, q[2], zt, "domaHaba", { k: "face", wall: d.id, side: sd, room: g.room, low: 1 }); });   /* 土間の立ち上がり（壁の足元。巾木と同じ出） */
        if (!g.ch) continue;
        var tt = t + sd * 1.2, zc = Math.min(z1, g.ch), zf = Math.max(z0, 0);
        var ao = function(a2, b2, za, zb, va, vb, alongS){
          if (!(b2 - a2 > .5) || !(zb - za > .5)) return;
          acc.quad("ao", [fpt(fr, a2, tt, za), fpt(fr, b2, tt, za), fpt(fr, b2, tt, zb), fpt(fr, a2, tt, zb)], n, alongS ? [[0, va], [0, vb], [0, vb], [0, va]] : [[0, va], [0, va], [0, vb], [0, vb]], null);
        };
        runs.forEach(function(q){                                                                                                 /* 床ぎわ */
          if (q[2] < 0){ if (z0 <= .5){ var tb = t + sd * 10.2; acc.quad("ao", [fpt(fr, q[0], tb, q[2]), fpt(fr, q[1], tb, q[2]), fpt(fr, q[1], tb, 0), fpt(fr, q[0], tb, 0)], n, [[0, 0], [0, 0], [0, -q[2] / RB], [0, -q[2] / RB]], null); } return; }
          var zq = Math.max(zf, q[2]), zr = Math.min(zc, q[2] + RB); swCut(q[0], q[1], sd, "dn").forEach(function(v){ ao(v[0], v[1], zq, zr, (zq - q[2]) / RB, (zr - q[2]) / RB, false); });   /* CAD-1151：吹き抜けの所は床が無い */
        });
        swCut(a, b, sd, "up").forEach(function(v){ ao(v[0], v[1], Math.max(zf, g.ch - RT), zc, (g.ch - Math.max(zf, g.ch - RT)) / RT, (g.ch - zc) / RT, false); });              /* 天井ぎわ（CAD-1151：吹き抜けの所は天井が無い） */
        if (g.c0){ var e0 = g.q0 + CO, a2 = Math.max(a, e0), b2 = Math.min(b, e0 + RC); ao(a2, b2, zf, zc, (a2 - e0) / RC, (b2 - e0) / RC, true); }     /* 入隅 */
        if (g.c1){ var e1 = g.q1 - CO, a3 = Math.max(a, e1 - RC), b3 = Math.min(b, e1); ao(a3, b3, zf, zc, (e1 - a3) / RC, (e1 - b3) / RC, true); }
        if (!g.tr) continue;
        if (z0 <= .5){ var hb22 = hbSpec1122(g.room, d.id + ":" + sd); if (hb22) runs.forEach(function(q){ var zb = Math.max(q[2], 0); nohb1116(fr, q[0], q[1], t + sd * 80).forEach(function(v0){ swCut(v0[0], v0[1], sd, "dn").forEach(function(v){ fbox(acc, fr, v[0], v[1], sd > 0 ? t : t - hb22.D, sd > 0 ? t + hb22.D : t, zb, zb + hb22.H, hb22.ms, null); }); }); }); }   /* CAD-1122：選んだ巾木の高さ・厚み・色 */   /* CAD-1116：巾木を回さない畳の壁ぎわは巾木を描かない */   /* 巾木（小上がりの上は、その床から）。CAD-923：土間の所も、框・玄関巾木の上（床の高さ）にそのまま通す（ボードが框の上に載るので、巾木で隙間をふさぐ） */
        if (mawari1093() && z1 >= g.ch - .5){ var mw27 = mawSpec1127(); if (z0 < g.ch - mw27.H) swCut(a, b, sd, "up").forEach(function(v){ fbox(acc, fr, v[0], v[1], sd > 0 ? t : t - mw27.D, sd > 0 ? t + mw27.D : t, g.ch - mw27.H, g.ch, mw27.ms, null); }); }   /* CAD-1127：選んだ回り縁の高さ・出・色 */   /* 廻り縁（CAD-1093：仕様の［回り縁］が「回す」の時だけ。翔伍 12/14「回さないってなってるけどある様にみえる」） */
      }
    }
    function piece(s0, s1, z0, z1, endL, endR, top, bot){
      if (!(s1 - s0 > .5) || !(z1 - z0 > .5)) return;
      side(d.sp, h, [-fr.uy, 0, fr.ux], s0, s1, z0, z1, 1); side(d.sm, -h, [fr.uy, 0, -fr.ux], s0, s1, z0, z1, -1);
      fbox(acc, fr, s0, s1, -h, h, z0, z1, [null, null, endL ? "cloth" : null, endR ? "cloth" : null, top || null, bot ? "cap" : null], { k: "edge", wall: d.id });
    }
    /* 開口の左右の端で壁を縦に区切り、区切りごとに「開口でない高さ」だけ壁を立てる（上下に並ぶ窓もそのまま抜ける） */
    var carve = d.ops.concat(d.xop || []).filter(function(o){ return !o.gone; }).map(function(o){ return { id: o.id, cat: o.cat, ty: o.ty, s0: o.c0, s1: o.c1, z0: fin(o.v0) ? o.v0 : o.z0, z1: fin(o.v1) ? o.v1 : o.z1, rp: o.rp, rm: o.rm, n: o.n, col: o.col, ext: o.ext, pk: o.pk, pb: o.pb, p0: o.p0, p1: o.p1, cw: o.cw, cm: o.cm, cs: o.cs }; }), sA = -d.e0, sB = d.len + d.e1, xs = [sA, sB], capT = d.form === "koshi", capB = d.z0 > 1;   /* CAD-1213：cw（クロス巻き）がここで落ちていて、立体では額縁が付いたままだった。cm＝選んだ窓枠の色 */
    var hv = carve.filter(function(o){ return o.pb && o.p1 - o.p0 > 1 && (o.n === 1 || o.n === -1); }).map(function(o){ return { id: o.id, half: 1, s0: o.p0, s1: o.p1, z0: o.z0, z1: o.z1, n: o.n }; }), all = carve.concat(hv);   /* hv＝標準の片引き戸の戸袋（Fable 698） */
    function halfW(s0, s1, z0, z1, o){   /* 戸袋の薄い壁：走る面（n）の反対側の半分。外の面＝今までどおりの壁の面。奥の面（戸が走る側から見える面）＝走る側の部屋の仕上げで、触ると「走る面の壁」 */
      if (!(s1 - s0 > .5) || !(z1 - z0 > .5)) return;
      var nP = [-fr.uy, 0, fr.ux], nM = [fr.uy, 0, -fr.ux];
      if (o.n > 0) side(d.sm, -h, nM, s0, s1, z0, z1, -1); else side(d.sp, h, nP, s0, s1, z0, z1, 1);
      var sg = o.n > 0 ? d.sp : d.sm, tI = o.n * 3, at = s0;   /* 芯から 3mm だけ走る側：触った点がどちらの面かを、はっきりさせる */
      function back(a, b, m, room){ if (b - a > .5) acc.quad(m, [fpt(fr, a, tI, z0), fpt(fr, b, tI, z0), fpt(fr, b, tI, z1), fpt(fr, a, tI, z1)], o.n > 0 ? nP : nM, [[a * K, z0 * K], [b * K, z0 * K], [b * K, z1 * K], [a * K, z1 * K]], { k: "face", wall: d.id, side: o.n > 0 ? 1 : -1, room: room, run: o.id }); }
      for (var i = 0; i < sg.length; i++){ var g = sg[i], a = Math.max(at, g.s0), b = Math.min(s1, g.s1); if (!(b - a > .5)) continue; back(at, a, "cloth", null); back(a, b, g.m, g.room); at = b; }
      back(at, s1, "cloth", null);
    }
    all.forEach(function(o){ xs.push(o.s0, o.s1); });
    xs = xs.filter(function(x){ return x >= sA - .01 && x <= sB + .01; }).sort(function(a, b){ return a - b; });
    function open2(x, za, zb, right){ return all.some(function(o){ return Math.abs((right ? o.s0 : o.s1) - x) < .5 && o.z0 < zb - .5 && o.z1 > za + .5; }); }
    for (var i = 0; i < xs.length - 1; i++){
      var xa = xs[i], xb = xs[i + 1]; if (xb - xa < .5) continue;
      var cov = all.filter(function(o){ return o.s0 <= xa + .5 && o.s1 >= xb - .5; }).sort(function(p, q){ return p.z0 - q.z0; }), z = d.z0;
      for (var j = 0; j <= cov.length; j++){
        var o = cov[j] || null, zb = o ? o.z0 : d.top;
        if (zb - z > .5) piece(xa, xb, z, zb, xa <= sA + .5 || open2(xa, z, zb, false), xb >= sB - .5 || open2(xb, z, zb, true), (o || capT) ? "cap" : "cut", z > d.z0 + .5 ? true : capB);
        if (o && o.half) halfW(xa, xb, Math.max(z, o.z0), o.z1, o);
        if (o) z = Math.max(z, o.z1);
      }
    }
    carve.forEach(function(o){ fitting(acc, fr, d, o); });
    carve.forEach(function(o){   /* 床の高さがちがう出入口（CAD-687）：低い側に、框と蹴込み */
      if (fin(o.rp)) kamachi(acc, { a: [fr.a[0] - fr.uy * h, fr.a[1] + fr.ux * h], ux: fr.ux, uy: fr.uy }, o.s0, o.s1, o.rp, o.z0, { k: "step", id: o.id });
      if (fin(o.rm)) kamachi(acc, { a: [fr.a[0] + fr.ux * o.s1 + fr.uy * h, fr.a[1] + fr.uy * o.s1 - fr.ux * h], ux: -fr.ux, uy: -fr.uy }, 0, o.s1 - o.s0, o.rm, o.z0, { k: "step", id: o.id });
    });
    d.ops.forEach(function(o){   /* 撤去する建具：開口は抜かず、両側に赤い印 */
      if (!o.gone) return; var tg = { k: "gone", id: o.id };
      fbox(acc, fr, o.s0, o.s1, h + 1, h + 3, o.z0, o.z1, ["ghost", null, null, null, null, null], tg);
      fbox(acc, fr, o.s0, o.s1, -h - 3, -h - 1, o.z0, o.z1, [null, "ghost", null, null, null, null], tg);
    });
    /* CAD-841：聚楽・珪藻土の壁には付け柱（翔伍 11/30）。見付け105、塗り壁の面から15前に出る（チリ）。床から廻り縁の下まで */
    [[d.sp, h, 1], [d.sm, -h, -1]].forEach(function(q3){
      (q3[0] || []).forEach(function(g){ if (!g.tk || !(g.ch > 0)) return;
        tsukePos841(g, carve).forEach(function(c){ var t0 = q3[1], t1 = q3[1] + q3[2] * 15; fbox(acc, fr, c - 52.5, c + 52.5, Math.min(t0, t1), Math.max(t0, t1), 0, g.ch - (g.tr ? 22 : 0), "tsuke841", { k: "face", wall: d.id, side: q3[2], room: g.room }); });
      });
    });
    if (d.form === "koshi" && d.kt && d.kt !== "none" && d.top > 100){   /* CAD-1024（翔伍「カウンターつけてくれてるんかと思ってた」）：腰壁の上に笠木・カウンターを見せる（見積の「腰壁の上」と同じ） */
      var ctr23 = d.kt === "counter", cw23 = ctr23 ? Math.max(300, d.th + 60) / 2 : h + 12, ct23 = ctr23 ? 30 : 22;
      fbox(acc, fr, sA - (ctr23 ? 0 : 12), sB + (ctr23 ? 0 : 12), -cw23, cw23, d.top, d.top + ct23, "wood", { k: "edge", wall: d.id });   /* CAD-1025（翔伍「ちかちかする」）：腰壁の天端と同じ高さに上面が重なっていた→腰壁の上にのせる */
    }
    var wm1151 = acc.mesh();
    if (wm1151 && UPA && nUP){ var um1151 = null; try { um1151 = UPA.mesh(); } catch(e){ um1151 = null; } if (um1151){ um1151.userData.ceil = 1; um1151.visible = CEILON; wm1151.add(um1151); wm1151.userData.tris = (wm1151.userData.tris || 0) + (um1151.userData.tris || 0); } }   /* CAD-1151：1階の天井より上（吹き抜け）は「上から」で消す */
    return wm1151;
  }
  /* CAD-841：付け柱の位置（壁の芯の上の位置＝柱の真ん中）。面の両端（入隅は相手の壁の面から）と、柱の芯から910（こだわりで1820）ごと。窓・ドアに当たる所は立てない */
  function tsukePos841(g, ops){
    var Wd = 105, P = S.tsukeP841 === 1820 ? 1820 : 910, e0 = g.q0 + (g.c0 ? 62 : 0), e1 = g.q1 - (g.c1 ? 62 : 0), out = [];
    if (!(e1 - e0 > Wd * 2 + 50)) return out;
    out.push(e0 + Wd / 2, e1 - Wd / 2);
    for (var c = g.q0 + P; c < e1 - Wd - 150; c += P){ if (c - Wd / 2 > e0 + Wd + 150) out.push(c); }
    return out.filter(function(c){ return !(ops || []).some(function(o){ return !o.gone && o.s1 > c - Wd / 2 - 5 && o.s0 < c + Wd / 2 + 5; }); });
  }

  function ring(p){ var o = p.map(function(q){ return [q[0], q[1]]; }); if (o.length > 1 && Math.abs(o[0][0] - o[o.length - 1][0]) < .01 && Math.abs(o[0][1] - o[o.length - 1][1]) < .01) o.pop(); return o; }
  /* 天井を、階段の穴（d.cho）をよけて升目で張る（Fable 695。四角い部屋だけ） */
  function ceilGrid(accC, d, pts, holes, y1, tc){
    var xs = [], ys = [], i, j;
    [pts].concat(holes).forEach(function(Q){ Q.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); });
    d.cho.forEach(function(c){ xs.push(c[0], c[2]); ys.push(c[1], c[3]); });
    xs = uniq(xs); ys = uniq(ys);
    for (j = 0; j + 1 < ys.length; j++) for (i = 0; i + 1 < xs.length; i++){
      var x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y2 = ys[j + 1], mx = (x0 + x1) / 2, my = (y0 + y2) / 2;
      if (!inPoly(mx, my, pts) || holes.some(function(h){ return inPoly(mx, my, h); }) || d.cho.some(function(c){ return mx > c[0] && mx < c[2] && my > c[1] && my < c[3]; })) continue;
      accC.quad(d.cf, [[x0 * K, y1, y0 * K], [x1 * K, y1, y0 * K], [x1 * K, y1, y2 * K], [x0 * K, y1, y2 * K]], [0, -1, 0], [[x0 * K, y0 * K], [x1 * K, y0 * K], [x1 * K, y2 * K], [x0 * K, y2 * K]], tc);
    }
  }
  function aoCuts1158(a, b, L, ops){   /* CAD-1158：辺 a→b のうち、ドアの開口（ops＝壁の芯の上の [x0,y0,x1,y1]）に重ならない所だけを返す。開口が無い辺は null（今まで通り1本） */
    if (!ops || !ops.length || L < 1) return null; var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, cs = [];
    ops.forEach(function(o){ var d0 = Math.abs((o[0] - a[0]) * uy - (o[1] - a[1]) * ux), d1 = Math.abs((o[2] - a[0]) * uy - (o[3] - a[1]) * ux); if (d0 > 45 || d1 > 45) return;
      var t0 = (o[0] - a[0]) * ux + (o[1] - a[1]) * uy, t1 = (o[2] - a[0]) * ux + (o[3] - a[1]) * uy, lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(L, Math.max(t0, t1)); if (hi - lo > 5) cs.push([lo, hi]); });
    if (!cs.length) return null;
    cs.sort(function(p, q){ return p[0] - q[0]; }); var out = [], cur = 0;
    cs.forEach(function(c){ if (c[0] - cur > 5) out.push([cur, c[0]]); cur = Math.max(cur, c[1]); }); if (L - cur > 5) out.push([cur, L]);
    return out;
  }
  function buildRoom(d){
    var acc = new Acc(), accC = new Acc(), pts = ring(d.poly), holes = d.holes.map(ring), all = pts.slice(), y1 = d.ch * K, tf = { k: "floor", room: d.id }, tc = { k: "ceil", room: d.id }, fm = "fl:" + d.fk + (d.hex && d.fk !== "tatami" ? d.hex : "");
    holes.forEach(function(hh){ all = all.concat(hh); });
    function v2(p){ return new T.Vector2(p[0], p[1]); }
    var tris = T.ShapeUtils.triangulateShape(pts.map(v2), holes.map(function(hh){ return hh.map(v2); }));
    var lvg = !!(d.lv || d.dz || d.fho) && axisPoly([pts].concat(holes)), z00 = (!lvg && d.dz) ? d.dz * K : 0;   /* lvg＝高さのちがう床を、ます目で張る（CAD-687）。ななめの辺がある部屋は、部屋まるごとの高さだけ */
    if (lvg) floorGrid(acc, d, pts, holes, fm, tf);
    var tat = false;
    if (!lvg && d.ins){ var bxs = d.poly.map(function(p){ return p[0]; }), bys = d.poly.map(function(p){ return p[1]; }); tat = tatamiDraw(acc, Math.min.apply(null, bxs), Math.min.apply(null, bys), Math.max.apply(null, bxs), Math.max.apply(null, bys), d.ins, (d.dz || 0), tf, d.yz); }   /* 四角い畳の部屋：畳を敷く（Fable 690） */
    if (d.ob) d.ob.forEach(function(e){ kamachi(acc, { a: [e[0], e[1]], ux: e[2], uy: e[3] }, 0, e[4], e[5], e[6], { k: "step", room: d.id }); });
    tris.forEach(function(t){
      var a = all[t[0]], b = all[t[1]], c = all[t[2]], ua = [a[0] * K, a[1] * K], ub = [b[0] * K, b[1] * K], uc = [c[0] * K, c[1] * K];
      if (!lvg && !tat) acc.tri(fm, [ua[0], z00, ua[1]], [ub[0], z00, ub[1]], [uc[0], z00, uc[1]], [0, 1, 0], d.fr ? [ua[1], ua[0]] : ua, d.fr ? [ub[1], ub[0]] : ub, d.fr ? [uc[1], uc[0]] : uc, tf);
      if (!d.cho) accC.tri(d.cf, [ua[0], y1, ua[1]], [ub[0], y1, ub[1]], [uc[0], y1, uc[1]], [0, -1, 0], ua, ub, uc, tc);
    });
    if (d.cho) ceilGrid(accC, d, pts, holes, y1, tc);
    [pts].concat(holes).forEach(function(Q, qi){   /* 壁ぎわの陰の帯（床と天井） */
      var sg = (polyArea(Q) > 0 ? 1 : -1) * (qi === 0 ? 1 : -1), n = Q.length;
      for (var i = 0; i < n; i++){
        var a = Q[i], b = Q[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1) continue;
        var nx = -dy / L * sg, ny = dx / L * sg, q = [[a[0] + nx * 62, a[1] + ny * 62], [b[0] + nx * 62, b[1] + ny * 62], [b[0] + nx * 300, b[1] + ny * 300], [a[0] + nx * 300, a[1] + ny * 300]], uvq = [[0, 0], [0, 0], [0, 1], [0, 1]];
        if (!lvg){   /* CAD-1158（翔伍 12/16「前直してもらったのにまたなってる。ドアの下だけフロアの明るさがちがう」）：ドアの開口の所は壁が無いので、床の陰の帯を切る（今までは開口にも帯が通り、ドアの所だけ床が暗く見えていた） */
          var cu58 = aoCuts1158(a, b, L, d.dop);
          if (!cu58) acc.quad("ao", q.map(function(p){ return [p[0] * K, z00 + .004, p[1] * K]; }), [0, 1, 0], uvq, null);
          else cu58.forEach(function(iv){ var ux = dx / L, uy = dy / L, pa = [a[0] + ux * iv[0], a[1] + uy * iv[0]], pb = [a[0] + ux * iv[1], a[1] + uy * iv[1]];
            acc.quad("ao", [[pa[0] + nx * 62, pa[1] + ny * 62], [pb[0] + nx * 62, pb[1] + ny * 62], [pb[0] + nx * 300, pb[1] + ny * 300], [pa[0] + nx * 300, pa[1] + ny * 300]].map(function(p){ return [p[0] * K, z00 + .004, p[1] * K]; }), [0, 1, 0], uvq, null); });
        }
        if (!d.cho) accC.quad("ao", q.map(function(p){ return [p[0] * K, y1 - .0015, p[1] * K]; }), [0, -1, 0], uvq, null);
        else {   /* 階段の穴の所は、陰の帯を辺に沿って切る（Fable 695） */
          var hz = Math.abs(dx) > Math.abs(dy), e0 = hz ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), e1 = hz ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]), c0 = (hz ? a[1] + ny * 62 : a[0] + nx * 62), c1 = (hz ? a[1] + ny * 300 : a[0] + nx * 300), iv = [[e0, e1]];
          d.cho.forEach(function(c){
            var p0 = hz ? c[1] : c[0], p1 = hz ? c[3] : c[2], s0 = hz ? c[0] : c[1], s1 = hz ? c[2] : c[3], nv = [];
            if (Math.max(c0, c1) <= p0 || Math.min(c0, c1) >= p1) return;
            iv.forEach(function(v){ if (s1 <= v[0] || s0 >= v[1]){ nv.push(v); return; } if (s0 > v[0]) nv.push([v[0], s0]); if (s1 < v[1]) nv.push([s1, v[1]]); });
            iv = nv;
          });
          iv.forEach(function(v){
            if (v[1] - v[0] < 1) return;
            var qq = hz ? [[v[0], c0], [v[1], c0], [v[1], c1], [v[0], c1]] : [[c0, v[0]], [c0, v[1]], [c1, v[1]], [c1, v[0]]];
            accC.quad("ao", qq.map(function(p){ return [p[0] * K, y1 - .0015, p[1] * K]; }), [0, -1, 0], uvq, null);
          });
        }
      }
    });
    var g = acc.mesh() || new T.Group(), gc = accC.mesh();   /* 天井は別にしておく（「上から」で消すため） */
    if (gc){ gc.userData.ceil = 1; g.add(gc); g.userData.tris = (g.userData.tris || 0) + (gc.userData.tris || 0); }
    return g;
  }

  /* 扉。開く動きのため、壁とは別の部品にする。置く基準＝開口の真ん中（壁の芯の上）。ローカルの x＝壁の向き、z＝＋t（fpt と同じ側） */
  var FRL = { a: [0, 0], ux: 1, uy: 0 };
  function buildDoor(d){
    var tag = { k: "sash", id: d.id }, F = 30, zb = d.z0 + 8, zt = d.z1 - F, w = d.s1 - d.s0, n = d.n, mk = d.ext ? "doorE" : d.ub ? "ubd" : d.col ? "door:" + d.col : "door", parts = [], tris = 0, org = (d.s0 + d.s1) / 2;
    var G = new T.Group(); G.rotation.y = Math.atan2(-d.uy, d.ux); G.position.set((d.a[0] + d.ux * org) * K, 0, (d.a[1] + d.uy * org) * K);
    function sub(s, parent){ var g = new T.Group(); g.position.x = s * K; (parent || G).add(g); return g; }
    function put(g, fn){ var acc = new Acc(); fn(acc); var m = acc.mesh(); if (m){ g.add(m); tris += m.userData.tris || 0; } }
    function bx(acc, s0, s1, t0, t1, z0, z1, m){ fbox(acc, FRL, Math.min(s0, s1), Math.max(s0, s1), Math.min(t0, t1), Math.max(t0, t1), z0, z1, m, tag); }
    var zh = Math.min(zt - 200, d.z0 + 1000);
    function lever(acc, s, dir){ [1, -1].forEach(function(sd){   /* レバーハンドル（両面）：角座 → 首 → にぎり（吊元の方へ伸びる） */
      bx(acc, s - 26, s + 26, sd * 17, sd * 26, zh - 26, zh + 26, "steel"); bx(acc, s - 9, s + 9, sd * 26, sd * 70, zh - 9, zh + 9, "steel"); bx(acc, s + dir * 9, s - dir * 122, sd * 58, sd * 70, zh - 10, zh + 10, "steel"); }); }
    function leaf(acc, sH, sL, t0, t1, z0, z1){   /* 扉の板1枚（sH＝吊元の側、sL＝取っ手の側）。デザイン（d.shape）があれば、ガラスの所を抜いて型ガラスを入れる */
      var D = d.shape ? DSHAPE[d.shape] : null, tA = Math.min(t0, t1), tB = Math.max(t0, t1), tm = (tA + tB) / 2, W = sL - sH, H = z1 - z0, i, j;
      function S(u){ return sH + W * u; }
      function Z(v){ return z1 - H * v; }
      if (!D || !D.g) bx(acc, sH, sL, tA, tB, z0, z1, mk);
      else {
        var us = [0, 1], vs = [0, 1];
        D.g.forEach(function(q){ us.push(q[0], q[2]); vs.push(q[1], q[3]); });
        us = uniq(us.map(function(v){ return v * 1e4; })).map(function(v){ return v / 1e4; }); vs = uniq(vs.map(function(v){ return v * 1e4; })).map(function(v){ return v / 1e4; });
        for (j = 0; j < vs.length - 1; j++) for (i = 0; i < us.length - 1; i++){
          var uc = (us[i] + us[i + 1]) / 2, vc = (vs[j] + vs[j + 1]) / 2, hole = D.g.some(function(q){ return uc > q[0] && uc < q[2] && vc > q[1] && vc < q[3]; });
          if (hole) bx(acc, S(us[i]), S(us[i + 1]), tm - 3, tm + 3, Z(vs[j + 1]), Z(vs[j]), "dglass"); else bx(acc, S(us[i]), S(us[i + 1]), tA, tB, Z(vs[j + 1]), Z(vs[j]), mk);
        }
        if (D.bu) D.bu.forEach(function(u){ bx(acc, S(u) - 9, S(u) + 9, tA + 5, tB - 5, Z(D.g[0][3]), Z(D.g[0][1]), mk); });
        if (D.bv) D.bv.forEach(function(v){ bx(acc, S(D.g[0][0]), S(D.g[0][2]), tA + 5, tB - 5, Z(v) - 9, Z(v) + 9, mk); });
      }
      if (D && D.p) D.p.forEach(function(q){ [[tA - 1.5, tA], [tB, tB + 1.5]].forEach(function(tt){
        var a = Math.min(S(q[0]), S(q[2])), b = Math.max(S(q[0]), S(q[2])), zh2 = Z(q[1]), zl2 = Z(q[3]), gw = 6;
        bx(acc, a, b, tt[0], tt[1], zh2 - gw, zh2, "dgroove"); bx(acc, a, b, tt[0], tt[1], zl2, zl2 + gw, "dgroove"); bx(acc, a, a + gw, tt[0], tt[1], zl2 + gw, zh2 - gw, "dgroove"); bx(acc, b - gw, b, tt[0], tt[1], zl2 + gw, zh2 - gw, "dgroove"); }); });
      if (D && D.l) D.l.forEach(function(v){ [[tA - 1.5, tA], [tB, tB + 1.5]].forEach(function(tt){ bx(acc, S(.2), S(.8), tt[0], tt[1], Z(v) - 6, Z(v) + 6, "dgroove"); }); });
      if (D && D.hg) D.hg.forEach(function(v){ [[tA - 1.5, tA], [tB, tB + 1.5]].forEach(function(tt){ bx(acc, S(.06), S(.94), tt[0], tt[1], Z(v) - 3, Z(v) + 3, "dgroove"); }); });   /* CAD-946 */
      if (D && D.vg) D.vg.forEach(function(u){ [[tA - 1.5, tA], [tB, tB + 1.5]].forEach(function(tt){ bx(acc, S(u) - 3, S(u) + 3, tt[0], tt[1], Z(.96), Z(.04), "dgroove"); }); });
      if (D && D.m) bx(acc, S(D.m[0]), S(D.m[2]), n > 0 ? tB : tA - 4, n > 0 ? tB + 4 : tA, Z(D.m[3]), Z(D.m[1]), "mirror");   /* 鏡は、開く側の面 */
    }
    function hinges(acc, hs0){ hs0 = hs0 || 0; [zb + 190, (zb + zt) / 2, zt - 190].forEach(function(hz){ bx(acc, hs0 - 7, hs0 + 7, n * 14, n * 27, hz - 50, hz + 50, "steel"); }); }   /* 丁番（開く側に見える）：上・中・下 */
    function hikite(acc, s, t0, t1){ bx(acc, s - 13, s + 13, Math.min(t0, t1) - 2, Math.max(t0, t1) + 2, zh - 75, zh + 75, "mark"); }                     /* 引手（両面） */
    function bar(acc, s){ var b0 = d.z0 + 760, b1 = Math.min(zt - 100, d.z0 + 1460); [1, -1].forEach(function(sd){   /* 玄関の縦の取っ手（両面）：上下の足 ＋ 縦の棒 */
      bx(acc, s - 7, s + 7, sd * 17, sd * 64, b0 + 60, b0 + 80, "steel"); bx(acc, s - 7, s + 7, sd * 17, sd * 64, b1 - 80, b1 - 60, "steel"); bx(acc, s - 11, s + 11, sd * 44, sd * 66, b0, b1, "steel"); }); }
    if (d.ty === "door" && !d.oya){            /* 片開き：吊元を軸に、n の側へ開く */
      var lw = w - 2 * F, dir = d.hs ? -1 : 1, P = sub(-dir * lw / 2);
      put(P, function(acc){ leaf(acc, 0, dir * lw, -17, 17, zb, zt); if (d.ext) bar(acc, dir * (lw - 70)); else lever(acc, dir * (lw - 62), dir); if (!d.ub) hinges(acc); });
      parts.push({ k: "sw", o: P, sg: -n * dir });
    } else if (d.ty === "door"){               /* 親子ドア：親7・子3 */
      var wp = Math.round(w * .7 / 5) * 5, dr = d.hs ? -1 : 1, hp = -dr * (w / 2 - F), mm = hp + dr * (wp - F), hc = dr * (w / 2 - F);
      var Po = sub(hp);
      put(Po, function(acc){ leaf(acc, 0, (mm - dr * 2) - hp, -20, 20, zb, zt); bar(acc, (mm - hp) - dr * 80); hinges(acc, 0); });
      put(G, function(acc){ bx(acc, mm + dr * 2, hc, -20, 20, zb, zt, mk); hinges(acc, hc); });
      parts.push({ k: "sw", o: Po, sg: -n * dr });   /* CAD-885(J)：親子ドアは親扉だけ吊元で開く（子扉は実物どおり固定） */
    } else if (d.pk){                          /* 片引き戸：戸袋（壁の中）へ引く。アウトセットは壁の面の外を走る */
      var sl = d.pk > 0 ? -1 : 1, tcn = d.out ? n * (d.th / 2 + 26) : d.pb ? n * Math.max(d.th / 4, 18) : 0, Lf = sub(0), a0 = -sl * (w / 2 - F), a1 = sl * (w / 2 + 34);
      put(Lf, function(acc){ leaf(acc, a1, a0, tcn - 16, tcn + 16, zb, d.out ? d.z1 + 14 : zt); hikite(acc, a0 + sl * 62, tcn - 16, tcn + 16); });
      if (d.out) put(G, function(acc){ bx(acc, -sl * (w / 2), sl * (w * 1.5 + 30), tcn - 22, tcn + 22, d.z1 + 14, d.z1 + 60, "alu"); });
      parts.push({ k: "sl", o: Lf, dx: sl * (w - F - 96) });
    } else if (d.ty === "hiki" || d.ty === "chigai"){   /* 引違い・2枚の引戸：s0 側の1枚が動く */
      var Am = sub(0);
      put(Am, function(acc){ leaf(acc, -w / 2 + F, 22, n * 3, n * 33, zb, zt); hikite(acc, 22 - 62, n * 3, n * 33); });
      put(G, function(acc){ leaf(acc, w / 2 - F, -22, -n * 3, -n * 33, zb, zt); hikite(acc, -22 + 62, -n * 3, -n * 33); });
      parts.push({ k: "sl", o: Am, dx: w / 2 - F - 70 });   /* CAD-885(J)：玄関引戸など ext の引戸も動く */
    } else {                                   /* クローゼットの折れ戸：n の側へ折れる */
      var hg = w > 1200 ? [[-(w / 2 - F), 1], [w / 2 - F, -1]] : [[(d.hs ? 1 : -1) * (w / 2 - F), d.hs ? -1 : 1]], pw = (w - 2 * F) / (hg.length * 2) - 3;
      hg.forEach(function(q){
        var di = q[1], P1 = sub(q[0]), Q = sub(di * (pw + 3), P1);
        put(P1, function(acc){ bx(acc, 0, di * pw, -14, 14, zb, zt, mk); });
        put(Q, function(acc){ bx(acc, 0, di * pw, -14, 14, zb, zt, mk); bx(acc, di * 34 - 8, di * 34 + 8, n * 14, n * 40, d.z0 + 960, d.z0 + 1040, "steel"); });
        parts.push({ k: "fo", o: P1, q: Q, sg: -n * di });
      });
    }
    if (d.wv) put(G, function(acc){ var cs = [0]; if (d.pk && !d.ub) cs.push((d.pk > 0 ? -1 : 1) * w); cs.forEach(function(c0){ [1, -1].forEach(function(sd){ var t = sd * (d.th / 2 + 14), za = d.z1 <= 2060 ? d.z1 + 70 : d.z1 - 340, zb2 = za + 260; acc.quad("warn", [fpt(FRL, c0 - 130 * sd, t, za), fpt(FRL, c0 + 130 * sd, t, za), fpt(FRL, c0 + 130 * sd, t, zb2), fpt(FRL, c0 - 130 * sd, t, zb2)], [0, 0, sd], [[0, 0], [1, 0], [1, 1], [0, 1]], tag); }); }); });   /* 警告の印（Fable 700）：開けた先に床が無い戸。戸の上に、両面。片引き戸は、通る所の上と戸袋の上の2か所 */
    var st = { id: d.id, ty: d.ty, a: 0, tgt: 0, auto: parts.length ? 1 : 0 /* CAD-885(J): 玄関など ext の戸も近づいたら開く（翔伍の指示。元は !d.ext で除外されていた） */, x: d.a[0] + d.ux * org, y: d.a[1] + d.uy * org, wv: d.wv ? 1 : 0, ux: d.ux, uy: d.uy, th: d.th, pk: (d.pk && !d.ub) ? (d.pk > 0 ? -1 : 1) * w : 0 };
    st.apply = function(){ var a = st.a; parts.forEach(function(p){ if (p.k === "sw") p.o.rotation.y = p.sg * a * 1.45; else if (p.k === "sl") p.o.position.x = p.dx * a * K; else { p.o.rotation.y = p.sg * a * 1.3; p.q.rotation.y = -2 * p.sg * a * 1.3; } }); };
    G.userData.door = st; G.userData.tris = tris;
    return G;
  }

