
/* ---------- ご注意：増築の既存の解体は含まない／基礎はベタ基礎だけ ---------- */
const ZO_KAITAI_NOTE = "※増築で、既存の建物の解体工事（外壁の開口・樋・庇・設備の撤去など）が必要な場合は、この見積に含まれていません。別途お見積りします。";
const ZO_BETA_NOTE = "※基礎は、ベタ基礎として見積もっています（布基礎・独立基礎は含みません）。";
function zoAttached(){ try { return S.mode === "zo" && typeof S.house === "number" && S.house >= 0; } catch(e){ return false; } }
function zoBeta(){ try { return S.mode === "zo" && !!S.kisoNew; } catch(e){ return false; } }
function zoNotesText(){ return [zoAttached() ? ZO_KAITAI_NOTE : "", zoBeta() ? ZO_BETA_NOTE : ""].filter(Boolean); }
(function(){
  /* calc の旧ラッパー（別名 c0）は段階1で blk02 の統合 calc へ移設済み（後段：増築のご注意行）。ここでは除去のみ。相方の zoAttached/zoBeta/zoNotesText はこのブロックに残る。 */
  /* 旧 dodaiNote ラッパー（別名 dn・後段で zoNotesText() の行を足す）は段階2で blk02 の統合 dodaiNote へ畳み込み済み（後段は原文の式を統合側へ移設）。
     zoNotesText はこのブロックのトップレベル関数（全局）のため残置・無変更。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__dnSeg27 = true;
  /* 旧 pdfPages ラッパー（別名 pp・前段で o.note へ未含有の注意行を足した o に差し替える）は段階2で blk02 の統合 pdfPages へ畳み込み済み（前段は原文 verbatim を統合側の冒頭へ移設）。
     このブロックが読み込まれた事を統合側が判別できるよう、印だけを残す（HB 内部専用の印。registry の95種には含めない）。 */
  HB.__ppSeg27 = true;
  // 仕様の画面：基礎の所にも、はっきり書く
  function mark(){
    try {
      const ch = document.getElementById("kisoCh"); if (!ch) return;
      let n = document.getElementById("kisoBeta");
      if (!n){ n = document.createElement("p"); n.id = "kisoBeta"; n.className = "hint"; n.style.cssText = "margin:4px 0 8px;background:#FFF8DC;border:1px solid #F0D27A;border-radius:8px;padding:6px 8px"; n.textContent = "基礎は、ベタ基礎だけで見積もります（布基礎・独立基礎は入りません）。"; ch.after(n); }
    } catch(e){}
  }
  setInterval(mark, 1000); mark();
})();
