
(function(){ "use strict";
  /* ===== CAD-259 ②：戻す・進めるの履歴を、現場ごとに IndexedDB（gosei-undo）へ残す。
     開き直しても、保存の前まで戻れるようにする（本人の決定）。
     ・現場データ本体（localStorage の zochiku-p-*）の形式は変えない。履歴は別DBに足すだけ。
     ・中身は undoSnap() の JSON 文字列の配列そのまま。写真のDB（gosei-photos）とは別DBなので干渉しない。
     ・現場を切り替えたら、その現場の履歴に切り替わる。新しい現場は空から始まる。
     ・消えた現場の履歴は、現場を開いた時に掃除する。
     ・IndexedDB が使えない環境では、従来通りメモリ内だけになる（壊れない）。 ===== */
  var DBN = "gosei-undo", STN = "hist", CAP = 100;
  var db = null, dbQ = [];
  function openDb(cb){
    if (db){ cb(db); return; }
    dbQ.push(cb);
    if (dbQ.length > 1) return;
    var done = function(d){ db = d; var q = dbQ; dbQ = []; q.forEach(function(f){ try { f(d); } catch(e){} }); };
    try {
      var rq = indexedDB.open(DBN, 1);
      rq.onupgradeneeded = function(){ try { rq.result.createObjectStore(STN); } catch(e){} };
      rq.onsuccess = function(){ done(rq.result); };
      rq.onerror = function(){ done(null); };
    } catch(e){ done(null); }
  }
  function idbGet(id, cb){
    openDb(function(d){
      if (!d){ cb(null); return; }
      try {
        var rq = d.transaction(STN, "readonly").objectStore(STN).get(id);
        rq.onsuccess = function(){ cb(rq.result || null); };
        rq.onerror = function(){ cb(null); };
      } catch(e){ cb(null); }
    });
  }
  function idbPut(id, val){
    openDb(function(d){
      if (!d) return;
      try { d.transaction(STN, "readwrite").objectStore(STN).put(val, id); } catch(e){}
    });
  }
  function idbDel(id){
    openDb(function(d){
      if (!d) return;
      try { d.transaction(STN, "readwrite").objectStore(STN).delete(id); } catch(e){}
    });
  }
  function idbKeys(cb){
    openDb(function(d){
      if (!d){ cb([]); return; }
      try {
        var rq = d.transaction(STN, "readonly").objectStore(STN).getAllKeys();
        rq.onsuccess = function(){ cb(rq.result || []); };
        rq.onerror = function(){ cb([]); };
      } catch(e){ cb([]); }
    });
  }

  var curPid = null, restoring = false, timer = 0;
  function snapStacks(){ try { return { u: undoStack.slice(-CAP), r: redoStack.slice(-CAP) }; } catch(e){ return { u: [], r: [] }; } }
  function stashNow(pid){ if (pid == null) return; try { idbPut(pid, snapStacks()); } catch(e){} }
  function persist(){
    if (curPid == null || restoring) return;
    clearTimeout(timer);
    timer = setTimeout(function(){ if (!restoring && curPid != null) stashNow(curPid); }, 400);
  }
  function install(id){
    restoring = true;
    idbGet(id, function(rec){
      restoring = false;
      try {
        if (curPid !== id || typeof PJ === "undefined" || PJ.cur !== id) return;
        if (rec && ((rec.u && rec.u.length) || (rec.r && rec.r.length))){
          if (!undoStack.length && !redoStack.length){
            (rec.u || []).slice(-CAP).forEach(function(s){ undoStack.push(s); });
            (rec.r || []).slice(-CAP).forEach(function(s){ redoStack.push(s); });
          }
        }
        if (typeof undoUi === "function") undoUi();
        idbKeys(function(ks){
          try { var live = {}; (PJ.list || []).forEach(function(x){ live[x.id] = 1; }); ks.forEach(function(k){ if (!live[k]) idbDel(k); }); } catch(e){}
        });
      } catch(e){}
    });
  }

  /* 現場を開く：前の現場の履歴を残してから、今まで通り開き、新しい現場の履歴に入れ替える */
  if (typeof loadProject === "function"){
    var lp0 = loadProject;
    loadProject = function(id){
      try { if (curPid != null && curPid !== id) stashNow(curPid); } catch(e){}
      try { undoStack.length = 0; redoStack.length = 0; } catch(e){}
      curPid = id;
      var r = lp0.apply(this, arguments);
      install(id);
      return r;
    };
  }
  /* 新しい現場：前の現場の履歴を残し、空から始める */
  if (typeof newProject === "function"){
    var np0 = newProject;
    newProject = function(){
      try { if (curPid != null) stashNow(curPid); } catch(e){}
      var r = np0.apply(this, arguments);
      try { undoStack.length = 0; redoStack.length = 0; if (typeof undoUi === "function") undoUi(); } catch(e){}
      try { curPid = PJ.cur; } catch(e){}
      return r;
    };
  }
  /* 履歴が動くたび・保存のたびに控えを更新する（短時間の連続操作はまとめる） */
  if (typeof pushUndo === "function"){ var pu0 = pushUndo; pushUndo = function(){ var r = pu0.apply(this, arguments); try { persist(); } catch(e){} return r; }; }
  if (typeof save === "function"){ var sv0 = save; save = function(){ var r = sv0.apply(this, arguments); try { persist(); } catch(e){} return r; }; }
  if (typeof clearUndo === "function"){ var cu0 = clearUndo; clearUndo = function(){ var r = cu0.apply(this, arguments); try { persist(); } catch(e){} return r; }; }
  document.addEventListener("visibilitychange", function(){ if (document.visibilityState === "hidden" && curPid != null && !restoring) stashNow(curPid); });
  window.addEventListener("pagehide", function(){ if (curPid != null && !restoring) stashNow(curPid); });

  /* 起動時：今開いている現場の履歴を戻す（起動時の loadProject は本体側で終わっているため、ここで入れる） */
  try { if (typeof PJ !== "undefined" && PJ.cur){ curPid = PJ.cur; install(PJ.cur); } } catch(e){}
})();
