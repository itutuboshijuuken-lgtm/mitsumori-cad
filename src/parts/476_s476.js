
(function(){
  function fit(){
    var root = document.getElementById('zumenRoot');
    var top = document.querySelector('.top');
    if (!root || !top) return false;
    var h = Math.ceil(top.getBoundingClientRect().height);
    if (h > 0) root.style.paddingTop = h + 'px';
    return false; /* 階の表示などで高さが変わる事があるので監視を続ける */
  }
  setInterval(fit, 500);
})();
