// Small number and date helpers shared by Food & weight (fitness.js) and Workouts
// (/workouts/workouts.js).

export const r0 = (v) => Math.round(Number(v) || 0);
export const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
export const fmt = (v) => r0(v).toLocaleString("en-US");
export const num = (v) => {
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : NaN;
};
export const shiftDay = (iso, by) => new Date(Date.parse(iso + "T00:00:00Z") + by * 86400000).toISOString().slice(0, 10);
export const monthAdd = (ym, n) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
export const sum = (list, k) => list.reduce((s, x) => s + (Number(x[k]) || 0), 0);
