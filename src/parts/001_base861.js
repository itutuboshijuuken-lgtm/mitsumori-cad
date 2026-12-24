/* CAD-1212：カタログ・絵の読み先は、ここ1か所で決める（ほかの部材に、置き場の住所を直に書かない。見回り 網1「外への通信」が見張る）。
   アプリのページには data 枝の中身が data/ として一緒に配られている（.github/workflows/haifu.yml）ので、そこから読む。
   前は置き場（raw.githubusercontent.com）から直に読んでいて、置き場を非公開にするとカタログ53分類と床の写真が全部読めなくなる所だった（12/24 の点検）。
   ファイルのまま開いた時（file:）だけ、置き場から直に読む */
window.DATA1212 = (function(){ try { if (/^https?:$/.test(location.protocol)) return new URL("data/", document.baseURI).href; } catch(e){} return "https://raw.githubusercontent.com/itutuboshijuuken-lgtm/mitsumori-cad/data/data/"; })();
window.CAT705_BASE = window.DATA1212 + "catalog/";
/* CAD-861：Claudeの中（GitHub以外の https）で開いた時は、カタログをページと一緒に置いた1つのまとめファイル（catalog-bundle.json）から読む。
   CAD-1212：まとめファイルが無い所（自分の住所に移した時など）では、ふつうに data/ から読む */
try { if (location.protocol === "https:" && !/github\.io$/.test(location.hostname)){ var of861 = window.fetch.bind(window), B861 = null; window.fetch = function(u, o){ var s = String(u && u.url || u), m = s.match(/(?:^|\/)data\/catalog\/([^?#]+)/); if (!m) return of861(u, o); B861 = B861 || of861("catalog-bundle.json").then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); return B861.then(function(b){ if (!b) return of861(u, o); var t = b[decodeURIComponent(m[1])]; return t == null ? new Response("", { status: 404 }) : new Response(t, { status: 200, headers: { "Content-Type": "application/json" } }); }); }; } } catch(e){}
