  /* ===== 4. 直した所だけ差し替える ===== */
  function drop(key){ var c = UNITS[key]; if (c && c.obj){ if (root) root.remove(c.obj); c.obj.traverse(function(o){ if (o.geometry) try { o.geometry.dispose(); } catch(e){} }); } }
  function clearAll(){ Object.keys(UNITS).forEach(function(k){ drop(k); delete UNITS[k]; }); }
  function sync(){
    var m = mado(); if (!m) return { ok: false, why: "no-mado" };
    if (!T || !root) return { ok: false, why: "not-open" };
    var rd = m.read(); if (!rd || !rd.ok) return { ok: false, why: (rd && rd.why) || "read" };
    var t0 = performance.now();
    if (rd.empty){ clearAll(); MODEL = null; afterModel(); last = { rev: rd.rev, built: 0, kept: 0, removed: 0, ms: 0, renderMs: last.renderMs, fps: last.fps }; return { ok: true, empty: true }; }
    var M = model(rd), seen = Object.create(null), built = 0, kept = 0, removed = 0;
    M.units.forEach(function(u){
      seen[u.key] = 1; var cur = UNITS[u.key];
      if (cur && cur.sig === u.sig){ kept++; return; }
      if (cur) drop(u.key);
      var obj = null; try { obj = build(u); } catch(e){ warn("部品を作れませんでした：" + u.key, e); M.warn.push("作れなかった部品：" + u.key); }
      if (obj){ obj.name = u.key; root.add(obj); }
      UNITS[u.key] = { sig: u.sig, obj: obj }; built++;
    });
    Object.keys(UNITS).forEach(function(k){ if (!seen[k]){ drop(k); delete UNITS[k]; removed++; } });
    MODEL = M; fitSun(); afterModel();
    last = { rev: rd.rev, built: built, kept: kept, removed: removed, ms: Math.round((performance.now() - t0) * 10) / 10, renderMs: last.renderMs, fps: last.fps };
    return { ok: true, built: built, kept: kept, removed: removed, ms: last.ms, warn: M.warn.slice(), note: M.note.slice() };
  }

