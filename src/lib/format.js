import { num } from "./calculations.js";

const moneyFmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const intFmt = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

export const money = (v) => {
  const x = num(v);
  return moneyFmt.format(Math.abs(x) < 0.005 ? 0 : x); // evita «-$0.00»
};
const money0Fmt = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
export const money0 = (v) => {
  const x = num(v);
  return money0Fmt.format(Math.abs(x) < 0.5 ? 0 : x);
};
export const qty = (v) => intFmt.format(num(v));
export const pct = (v, digits = 1) => `${num(v).toFixed(digits)} %`;

/** Tono por signo: positivo verde, negativo rojo, cero neutro. */
export const toneOf = (v) => {
  const x = num(v);
  if (x > 0.004) return "pos";
  if (x < -0.004) return "neg";
  return "zero";
};

export const monthLabel = (period) => {
  if (!period || period === "all") return "Todo";
  const [y, m] = period.split("-").map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const slug = (s) =>
  String(s || "negocio")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "negocio";
