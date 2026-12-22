export const money = (v) =>
  (v < -0.5 ? "−" : "") + "$" + Math.round(Math.abs(v)).toLocaleString("en-CA");

export const percent = (v, digits = 1) =>
  (+(v * 100).toFixed(digits) < 0 ? "−" : "") + Math.abs(v * 100).toFixed(digits) + "%";
