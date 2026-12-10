/**
 * 図郭の外の経緯度の目盛（DESIGN-SYSTEM §7）。間隔の選択と表記だけを持つ純粋な関数。
 * 値は浮動小数の誤差を避けるため、内部では分（′）の整数で扱う。
 */

/** 選べる間隔（分）。切りのよい度・分だけ */
const STEPS_MIN = [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 1200, 1800] as const;

/** span 度の範囲に、目盛が maxTicks 本以下になる最小の間隔（分） */
export function chooseStep(spanDeg: number, maxTicks: number): number {
  if (!(spanDeg > 0) || !(maxTicks >= 1)) throw new RangeError("spanDeg > 0 and maxTicks >= 1");
  const spanMin = spanDeg * 60;
  for (const step of STEPS_MIN) {
    if (spanMin / step <= maxTicks) return step;
  }
  return STEPS_MIN[STEPS_MIN.length - 1]!;
}

/** (min, max) の内側にある、stepMin 分の倍数の値（度）。端ちょうどは図郭の角と重なるので含めない */
export function tickValues(min: number, max: number, stepMin: number): number[] {
  const lo = Math.floor((min * 60) / stepMin) + 1;
  const hi = Math.ceil((max * 60) / stepMin) - 1;
  const values: number[] = [];
  for (let k = lo; k <= hi; k++) values.push((k * stepMin) / 60);
  return values;
}

function formatDegMin(abs: number): string {
  const totalMin = Math.round(abs * 60);
  const d = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${d}°` : `${d}°${String(m).padStart(2, "0")}′`;
}

/** 経度の表記。例: 138°30′E */
export function formatLon(deg: number): string {
  if (Math.round(deg * 60) === 0) return "0°";
  return formatDegMin(Math.abs(deg)) + (deg > 0 ? "E" : "W");
}

/** 緯度の表記。例: 36°N */
export function formatLat(deg: number): string {
  if (Math.round(deg * 60) === 0) return "0°";
  return formatDegMin(Math.abs(deg)) + (deg > 0 ? "N" : "S");
}
