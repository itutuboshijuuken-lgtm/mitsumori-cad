
(function () {
  var PANELS = ["toolCh", "toolCh2", "toolCh3", "partCh"];
  function sections(p) {
    var kids = Array.prototype.slice.call(p.children);
    var secs = [], cur = null;
    kids.forEach(function (el) {
      if (el.tagName === "SPAN" && el.textContent.trim() && !el.querySelector("button")) {
        cur = { name: el.textContent.trim(), head: el, items: [] };
        secs.push(cur);
      } else if (el.tagName === "BUTTON") {
        if (!cur) { cur = { name: "", head: null, items: [] }; secs.push(cur); }
        cur.items.push(el);
      }
    });
    return secs.filter(function (x) { return x.items.length > 0; });
  }
  function apply(p) {
    try {
      if (p.hidden) return;
      var btns = p.querySelectorAll("button.btn325i, button.chip, button");
      var secs = sections(p);
      var sig = secs.map(function (x) { return x.name + ":" + x.items.length; }).join("|") + "#" + btns.length;
      if (p.dataset.sig630 === sig) return;
      p.dataset.sig630 = sig;
      var old = p.querySelector(".branch630");
      if (old) old.remove();
      secs.forEach(function (x) { x.items.forEach(function (b) { b.style.display = ""; }); if (x.head) x.head.style.display = ""; });
      var named = secs.filter(function (x) { return x.name; });
      if (btns.length > 12 && named.length >= 2) {
        var bar = document.createElement("div");
        bar.className = "branch630";
        named.forEach(function (x, i) {
          var c = document.createElement("button");
          c.type = "button"; c.textContent = x.name;
          if (i === 0) c.className = "on630";
          c.addEventListener("click", function () {
            bar.querySelectorAll("button").forEach(function (b2) { b2.classList.remove("on630"); });
            c.classList.add("on630");
            secs.forEach(function (y) {
              var on = (y === x);
              y.items.forEach(function (b) { b.style.display = on ? "" : "none"; });
              if (y.head) y.head.style.display = "none";
            });
          });
          bar.appendChild(c);
        });
        p.insertBefore(bar, p.firstChild);
        secs.forEach(function (y, i) {
          var on = (i === 0);
          y.items.forEach(function (b) { b.style.display = on ? "" : "none"; });
          if (y.head) y.head.style.display = "none";
        });
      }
    } catch (e) {}
  }
  function tick() { PANELS.forEach(function (id) { var p = document.getElementById(id); if (p) apply(p); }); }
  setInterval(tick, 900);
  try { new MutationObserver(tick).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] }); } catch (e) {}
})();
