/* CAD-776：前の画面に戻した人（walk2-v1 の on が 0）には幕を出さない。新しい図面が開いた・最初の選ぶ画面が出た・15秒たった、のどれかで幕を外す */
(function(){ try { var o = JSON.parse(localStorage.getItem("walk2-v1") || "null"); if (o && o.on === 0) return; } catch(e){}
  var h = document.documentElement, t0 = Date.now(), iv = 0; h.classList.add("boot776");
  function done(){ h.classList.remove("boot776"); if (iv) clearInterval(iv); }
  function soon(){ if (iv){ clearInterval(iv); iv = 0; } setTimeout(done, 250); }   /* 開いた直後は描き終わっていないので、少し待ってから外す */
  iv = setInterval(function(){ try { if (window.ZUMEN && ZUMEN.isOpen && ZUMEN.isOpen()){ soon(); return; } var kb = document.getElementById("kindBox"); if (kb && kb.offsetParent){ done(); return; } } catch(e){} if (Date.now() - t0 > 15000) done(); }, 80);
  window.addEventListener("load", function(){ setTimeout(done, 5000); });
  window.__boot776done = soon; })();