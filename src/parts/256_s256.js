
/* ===== CAD-391：大工手間（基本）＝基本坪単価 × 延床（ハウスメーカー方式） =====
   翔伍の決定（2026-11-19）：基本坪単価には仮単価を置かない。使う人が単価表で
   自分で入れる項目にし、初期状態は未入力。未入力の時は study
   （study-daiku-tema-housemaker-2026-11-19.md）の推奨どおり、0円の行に
   「未入力」と表示して見積書にも残す。
   換算人工（nin391）は応援大工の原価計算と工程表の大工日数のためだけに持つ
   （金額には使わない）。
   CAD-398：販売までの間、初期値として翔伍の単価（棟上げ込み 坪¥45,000）を
   WORK の既定値に入れた（本人の決定 2026-11-19）。未設定の間は workP が
   45,000 を返すため、下の未入力（mu391）の分岐には通常入らない。
   ⚠️販売時には初期値を外す事（WORK の daikuTsubo 既定値を 0 に戻す）。 */
function daikuBaseRows391(nobeT){
  const w = workP("daikuTsubo");
  const np = workP("ninku").p;
  const nin = w.p > 0 && np > 0 ? (w.p * nobeT) / np : 0;
  if (w.p > 0) return [{name: "大工手間（基本）", spec: `${fmt(nobeT, 2)}坪 × ${fmt(w.p)}円/坪（基本の坪単価 × 延床）`, qty: `${fmt(nobeT, 2)}坪`, cost: w.p * nobeT, avg: false, fix: {kind: "daikuBase391"}, nin391: nin}];
  return [{name: "大工手間（基本）", spec: "坪単価 未入力（単価表で自分の坪単価を入れてください）", qty: `${fmt(nobeT, 2)}坪（単価未入力）`, cost: 0, avg: false, mu391: true, fix: {kind: "daikuBase391"}, nin391: 0}];
}
