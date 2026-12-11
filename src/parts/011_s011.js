
/* 段階1：受け渡し口の集約（HB）
   目的：ブロック間で受け渡してきた window.__名前（95種）の実体を、この HB 1か所に集める。
   （当初94種。__cleanZones187 は CAD-187 由来で、段階2・手順0で追加した。）
   内部コードは HB.__名前 を読み書きする。window.__名前 は互換ミラーとして残し、
   Object.defineProperty の get/set で HB と連動させる（外のテストや blk03・blk10 が
   window 経由で触っても従来通り動くための措置）。名前は従来のまま変えていない。 */
var HB = {};
(function () {
  var HB_NAMES = ["__FLN", "__TRIAL", "__ageLabel", "__applyRoomDim139", "__armedAny", "__aspM", "__bf129", "__bindBar157", "__cands", "__cleanZones187", "__closeAll", "__closeRoom176", "__coach", "__ctl", "__delMode", "__delSet", "__detNow141", "__dimShowAll", "__edgeDrag", "__edgeSel", "__elevStep", "__enclArmPend174", "__eraCancel153", "__eraOff", "__eraTool", "__flBlinkChip140", "__flFin138", "__floorArm", "__floorRows", "__floorTab", "__frameErr154", "__fsEnterWork", "__fsExit", "__fsState", "__g148", "__gest130", "__gest131", "__goseiEst", "__goseiIsPro143", "__goseiPrices", "__goseiShowCad", "__guideOff", "__henMode", "__hgDepth", "__hgMode", "__inkActive", "__inkT", "__isoRoom179", "__justPlaced", "__kouteiDays", "__kt120", "__landM128", "__lbl", "__ltAct", "__mcoach", "__nbQuitOpen", "__nbTutCompleted", "__nbTutDone", "__nbTutTarget", "__nbtut", "__noKind", "__pInkPend", "__padEdgeUI", "__pageM", "__partDraw", "__partDrawOff", "__partDrawOn", "__pdCancel153", "__pickSash", "__pinH", "__pinch153", "__pinch153State", "__planConfirm137", "__planT", "__pushFloor", "__put", "__putAt", "__putDir", "__putOff", "__roomDimsFor139", "__sashAct", "__setGuideOff", "__sheetFx", "__sview", "__sy", "__syncEncl185", "__syncLand159", "__trade", "__trimRows", "__tutAutoDone", "__v162", "__v165", "__wlRows", "__workFs150", "__zaActive138"];
  HB_NAMES.forEach(function (nm) {
    Object.defineProperty(window, nm, {
      get: function () { return HB[nm]; },
      set: function (v) { HB[nm] = v; },
      configurable: true,
      enumerable: true
    });
  });
})();
