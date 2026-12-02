import test from "node:test";
import assert from "node:assert/strict";
import {
  taxSplit,
  metrics,
  simulate,
  compareStrategies,
  productStats,
  salesDrivers,
  diagnose,
  periodsOf,
  normalizeData,
  validateBackup,
  spanFactor,
  projectStrategy,
  sampleData,
} from "../src/lib/calculations.js";

const r2 = (x) => Math.round(x * 100) / 100;

// ---------- IVA ----------
test("IVA incluido 116 al 16% separa base 100 e IVA 16", () => {
  const x = taxSplit(116, "included", 0.16);
  assert.equal(r2(x.base), 100);
  assert.equal(r2(x.tax), 16);
});
test("IVA agregado 100 al 16% da total 116", () => {
  assert.equal(r2(taxSplit(100, "added", 0.16).total), 116);
});
test("sin IVA conserva el importe", () => {
  assert.equal(taxSplit(100).total, 100);
});
test("una tasa escrita como 16 se interpreta como 16 %, no como 1 600 %", () => {
  const x = taxSplit(116, "included", "16");
  assert.equal(r2(x.base), 100);
});

// ---------- Resultado y efectivo ----------
test("separa resultado de flujo de efectivo", () => {
  const x = metrics({
    moves: [
      { type: "sale", amount: 1000, cash: 1000 },
      { type: "cogs", amount: 300 },
      { type: "purchase", amount: 500, cash: 500 },
      { type: "fixed", amount: 200, cash: 200 },
    ],
  });
  assert.equal(x.result, 500);
  assert.equal(x.cash, 300);
});
test("el costo de lo vendido sin marcar como pagado no mueve efectivo", () => {
  const x = metrics({
    moves: [
      { type: "sale", amount: 1000 },
      { type: "purchase", amount: 500 },
      { type: "cogs", amount: 300 },
      { type: "cogs", amount: 100, cash: 100 },
    ],
  });
  assert.equal(x.cash, 500);
});
test("una devolución reduce ventas netas y efectivo", () => {
  const x = metrics({
    moves: [
      { type: "sale", amount: 1000, cash: 1000 },
      { type: "refund", amount: 200, cash: 200 },
    ],
  });
  assert.equal(x.netSales, 800);
  assert.equal(x.cash, 800);
});
test("efectivo vacío equivale al importe completo; 0 explícito significa venta a crédito", () => {
  const a = metrics({ moves: [{ type: "sale", amount: 500, cash: null }] });
  const b = metrics({ moves: [{ type: "sale", amount: 500, cash: 0 }] });
  assert.equal(a.cash, 500);
  assert.equal(b.cash, 0);
  assert.equal(b.netSales, 500);
});
test("préstamo y aportación suben efectivo pero no ventas ni resultado", () => {
  const x = metrics({
    moves: [
      { type: "loan", amount: 5000 },
      { type: "capital", amount: 2000 },
    ],
  });
  assert.equal(x.netSales, 0);
  assert.equal(x.result, 0);
  assert.equal(x.cash, 7000);
});
test("el retiro personal del dueño reduce efectivo pero no es gasto del negocio", () => {
  const x = metrics({
    moves: [
      { type: "sale", amount: 1000 },
      { type: "ownerDraw", amount: 300 },
    ],
  });
  assert.equal(x.result, 1000);
  assert.equal(x.cash, 700);
  assert.equal(x.ownerDraw, 300);
});
test("el punto de equilibrio se calcula con gastos fijos y otros", () => {
  const x = metrics({
    moves: [
      { type: "sale", amount: 1000 },
      { type: "cogs", amount: 600 },
      { type: "fixed", amount: 200 },
    ],
  });
  assert.equal(r2(x.breakEven), 500);
});
test("filtra movimientos por mes; con todos los meses usa el promedio mensual", () => {
  const moves = [
    { type: "sale", amount: 1000, date: "2026-10-05", span: "month" },
    { type: "sale", amount: 400, date: "2026-11-02", span: "month" },
  ];
  assert.equal(metrics({ moves }, "2026-11").netSales, 400);
  assert.equal(metrics({ moves }, "all").netSales, 700);
  assert.deepEqual(periodsOf(moves), ["2026-11", "2026-10"]);
});

// ---------- Simulador ----------
test("descuento: precio 100, costo 48, 200 unidades y 10 %", () => {
  const x = simulate({ price: 100, cost: 48, units: 200, discount: 10 });
  assert.equal(x.beforeTotal, 10400);
  assert.equal(x.afterTotal, 8400);
  assert.equal(x.required, 248);
  assert.equal(x.requiredReason, "ok");
});
test("2x1 incorpora el costo de dos unidades y cuenta pares", () => {
  const x = simulate({ kind: "twoforone", price: 100, cost: 30, units: 100 });
  assert.equal(x.afterUnit, 40);
  assert.equal(x.qty, 50);
  assert.equal(x.afterTotal, 2000);
});
test("2x1 y 'compra 1 y llévate 1 gratis' dan exactamente el mismo resultado", () => {
  const a = simulate({ kind: "twoforone", price: 100, cost: 30, units: 100 });
  const b = simulate({ kind: "free", price: 100, cost: 30, units: 100, freeCount: 1 });
  assert.equal(b.qty, a.qty);
  assert.equal(b.afterTotal, a.afterTotal);
});
test("paquete considera el costo de todas sus unidades y cuenta paquetes", () => {
  const x = simulate({ kind: "bundle", price: 100, cost: 30, units: 10, bundlePrice: 50, bundleCount: 2 });
  assert.equal(x.afterUnit, -10);
  assert.equal(x.qty, 5);
  assert.equal(x.afterTotal, -50);
  assert.equal(x.viable, false);
});
test("paquete con más piezas que las unidades habituales avisa que no se forma ninguno", () => {
  const x = simulate({ kind: "bundle", price: 100, cost: 30, units: 3, bundlePrice: 350, bundleCount: 4 });
  assert.equal(x.qty, 0);
  assert.equal(x.notEnoughUnits, true);
});
test("cambio de precio con volumen supuesto", () => {
  const x = simulate({ kind: "price", price: 100, cost: 40, units: 100, priceChange: 10, volumeChange: -5 });
  assert.equal(x.qty, 95);
  assert.equal(r2(x.gross), 110);
});
test("acepta cambios de precio negativos (bajar precio)", () => {
  const x = simulate({ kind: "price", price: 100, cost: 40, units: 100, priceChange: -10, volumeChange: 0 });
  assert.equal(r2(x.gross), 90);
});
test("si antes ya había pérdida, no pide vender unidades negativas", () => {
  const x = simulate({ kind: "price", price: 40, cost: 50, units: 100, priceChange: 50 });
  assert.equal(x.beforeTotal, -1000);
  assert.equal(x.required, null);
  assert.equal(x.requiredReason, "noPrevious");
});
test("si la oferta deja margen nulo o negativo, no calcula unidades requeridas", () => {
  const x = simulate({ price: 100, cost: 95, units: 10, discount: 10 });
  assert.equal(x.required, null);
  assert.equal(x.requiredReason, "noMargin");
});
test("reducir costo mejora la contribución sin tocar el precio", () => {
  const x = simulate({ kind: "cost", price: 100, cost: 48, units: 200, costCut: 5 });
  assert.equal(r2(x.afterTotal), 10880);
  assert.equal(r2(x.gross), 100);
});
test("más clientes al mismo precio", () => {
  const x = simulate({ kind: "volume", price: 100, cost: 48, units: 200, volumeChange: 5 });
  assert.equal(r2(x.afterTotal), 10920);
});
test("el simulador respeta el IVA incluido al calcular contribución", () => {
  const x = simulate({ price: 116, cost: 50, units: 10, discount: 0, taxMode: "included", rate: 0.16 });
  assert.equal(r2(x.beforeTotal), 500);
});
test("el comparador pone lado a lado subir precio, bajar costo y atraer clientes", () => {
  const list = compareStrategies({ price: 100, cost: 48, units: 200 }, { pct: 5 });
  const by = Object.fromEntries(list.map((s) => [s.kind, s]));
  assert.equal(r2(by.price.delta), 1000);
  assert.equal(r2(by.cost.delta), 480);
  assert.equal(r2(by.volume.delta), 520);
  assert.ok(by.discount.delta < 0);
  assert.ok(list.length >= 5);
});

// ---------- Productos ----------
test("ordena productos por contribución total y marca precios que no cubren el costo", () => {
  const list = productStats(
    [
      { id: 1, name: "A", price: 100, cost: 48, units: 200, rate: 0.16 },
      { id: 2, name: "B", price: 30, cost: 35, units: 50, rate: 0.16 },
      { id: 3, name: "C", price: 200, cost: 80, units: 100, rate: 0.16 },
    ],
    "none"
  );
  assert.deepEqual(list.map((p) => p.name), ["C", "A", "B"]);
  assert.equal(list[2].coversCost, false);
  assert.equal(r2(list[0].marginPct), 60);
});

// ---------- Por qué bajaron las ventas ----------
test("ventas = clientes × ticket: detecta que llegan menos clientes", () => {
  const x = salesDrivers({ prevCustomers: 100, prevTicket: 200, currCustomers: 80, currTicket: 200 });
  assert.equal(x.cause, "customers");
  assert.equal(x.customerEffect, -4000);
  assert.equal(x.ticketEffect, 0);
  assert.equal(r2(x.salesChangePct), -20);
});
test("detecta que los clientes compran menos por visita", () => {
  const x = salesDrivers({ prevCustomers: 100, prevTicket: 200, currCustomers: 100, currTicket: 150 });
  assert.equal(x.cause, "ticket");
});
test("los efectos suman exactamente la diferencia de ventas", () => {
  const x = salesDrivers({ prevCustomers: 120, prevTicket: 180, currCustomers: 90, currTicket: 160 });
  assert.equal(x.cause, "both");
  assert.equal(r2(x.customerEffect + x.ticketEffect), r2(x.currSales - x.prevSales));
});
test("sin datos suficientes no inventa causas", () => {
  assert.equal(salesDrivers({ prevCustomers: 0, prevTicket: 0, currCustomers: 10, currTicket: 5 }).cause, "insufficient");
});

// ---------- Diagnóstico ----------
const base = (over = {}) =>
  normalizeData({
    moves: [{ type: "sale", amount: 1000 }, { type: "cogs", amount: 400 }],
    products: [{ id: 1, name: "A", price: 100, cost: 40, units: 10 }],
    ...over,
  });
test("el diagnóstico siempre cierra con la regla de no subir precios en automático", () => {
  const list = diagnose(base());
  assert.match(list.at(-1).title, /No subas precios/i);
});
test("si el precio no cubre el costo, lo dice con honestidad", () => {
  const list = diagnose(base({ products: [{ id: 1, name: "Pan", price: 8, cost: 10, units: 100 }] }));
  assert.ok(list.some((x) => /no cubre/i.test(x.title)));
});
test("clientes muy sensibles y competencia más barata: advierte riesgo de subir precio", () => {
  const list = diagnose(base({ diagnostic: { sensitivity: "high", competitor: "cheaper" } }));
  assert.ok(list.some((x) => /riesgo/i.test(x.title)));
});
test("'la gente no tiene dinero' recibe una respuesta basada en datos", () => {
  const list = diagnose(base({ diagnostic: { trend: "down", belief: "noMoney" } }));
  assert.ok(list.some((x) => /no tiene dinero/i.test(x.title)));
});
test("usa clientes y ticket para explicar la caída", () => {
  const list = diagnose(
    base({ diagnostic: { trend: "down", prevCustomers: 100, prevTicket: 200, currCustomers: 70, currTicket: 200 } })
  );
  assert.ok(list.some((x) => /llegan menos clientes/i.test(x.title)));
});

// ---------- Datos y respaldos ----------
test("normaliza un respaldo sin diagnóstico sin romperse", () => {
  const d = normalizeData({ moves: [{ id: 1, type: "sale", amount: 100 }], products: [] });
  assert.equal(d.diagnostic.trend, "stable");
  assert.equal(d.products.length, 1);
  assert.doesNotThrow(() => diagnose(d));
});
test("migra respaldos de la versión 1.0 (IVA por producto)", () => {
  const d = normalizeData({
    business: "Tienda",
    moves: [],
    products: [{ id: 1, name: "A", price: "100", cost: "48", units: "200", taxMode: "included", rate: 0.16 }],
    taxMode: "none",
    rate: 0.16,
  });
  assert.equal(d.version, 4);
  assert.equal(d.taxMode, "included");
  assert.equal(d.products[0].price, 100);
});
test("rechaza archivos que no son respaldos", () => {
  assert.throws(() => validateBackup(null));
  assert.throws(() => validateBackup({ hola: 1 }));
  assert.throws(() => validateBackup({ moves: "x", products: [] }));
});
test("asigna identificadores únicos a movimientos sin id", () => {
  const d = normalizeData({ moves: [{ type: "sale", amount: 1 }, { type: "sale", amount: 2 }], products: [] });
  assert.notEqual(d.moves[0].id, d.moves[1].id);
});
test("descarta tipos de movimiento desconocidos", () => {
  const d = normalizeData({ moves: [{ type: "hackeo", amount: 1 }, { type: "sale", amount: 2 }], products: [] });
  assert.equal(d.moves.length, 1);
});

// ---------- Periodicidad: día, semana o mes ----------
test("convierte entre periodos según los días que abre el negocio", () => {
  assert.equal(r2(spanFactor("day", "week", 6)), 6);
  assert.equal(r2(spanFactor("day", "month", 6)), 26);
  assert.equal(r2(spanFactor("week", "month", 6)), 4.33);
  assert.equal(r2(spanFactor("month", "week", 6) * 6000), 1384.62);
  assert.equal(r2(spanFactor("day", "week", 5)), 5);
  assert.equal(spanFactor("month", "month"), 1);
});
const daily = [
  { type: "sale", amount: 1100, date: "2026-11-09", span: "day" },
  { type: "sale", amount: 1300, date: "2026-11-10", span: "day" },
];
test("promedia los registros diarios por día con registro", () => {
  assert.equal(metrics({ moves: daily, daysOpen: 6 }, "all", "day").netSales, 1200);
  assert.equal(metrics({ moves: daily, daysOpen: 6 }, "all", "week").netSales, 7200);
  assert.equal(metrics({ moves: daily, daysOpen: 6 }, "all", "month").netSales, 31200);
});
test("varios registros del mismo día se suman como un solo día", () => {
  const moves = [
    { type: "sale", amount: 500, date: "2026-11-10", span: "day" },
    { type: "sale", amount: 700, date: "2026-11-10", span: "day" },
  ];
  assert.equal(metrics({ moves }, "all", "day").netSales, 1200);
});
test("registros semanales de la misma semana cuentan como una semana", () => {
  const moves = [
    { type: "variable", amount: 200, date: "2026-11-09", span: "week" },
    { type: "variable", amount: 100, date: "2026-11-11", span: "week" },
    { type: "variable", amount: 300, date: "2026-11-16", span: "week" },
  ];
  assert.equal(metrics({ moves }, "all", "week").variable, 300);
});
test("mezcla ventas diarias, gasto semanal y renta mensual en una misma vista", () => {
  const data = {
    daysOpen: 6,
    moves: [
      ...daily,
      { type: "cogs", amount: 520, date: "2026-11-09", span: "day" },
      { type: "cogs", amount: 600, date: "2026-11-10", span: "day" },
      { type: "variable", amount: 300, date: "2026-11-09", span: "week" },
      { type: "fixed", amount: 6500, date: "2026-11-01", span: "month" },
      { type: "other", amount: 1200, date: "2026-11-01", span: "month" },
    ],
  };
  const m = metrics(data, "all", "month");
  assert.equal(r2(m.result), 7640);
  const w = metrics(data, "all", "week");
  assert.equal(r2(w.result), r2(7640 * 12 / 52));
});
test("los movimientos sin periodo (respaldos anteriores) se toman como mensuales", () => {
  const m = metrics({ moves: [{ type: "fixed", amount: 2600 }], daysOpen: 6 }, "all", "day");
  assert.equal(m.fixed, 100);
});
test("el ejemplo inicial deja una ganancia mensual de 7 640", () => {
  assert.equal(r2(metrics(sampleData(), "all", "month").result), 7640);
});
test("el aporte de cada producto se expresa en la vista elegida", () => {
  const [p] = productStats([{ id: 1, name: "A", price: 100, cost: 48, units: 200, unitsSpan: "month" }], "none", "week", 6);
  assert.equal(r2(p.totalContribution), r2(10400 * 12 / 52));
});

// ---------- Ganancia real y flujo con una estrategia ----------
const biz = () =>
  normalizeData({
    version: 3,
    daysOpen: 6,
    moves: [
      { type: "sale", amount: 28000, span: "month", date: "2026-11-01" },
      { type: "cogs", amount: 13200, span: "month", date: "2026-11-01" },
      { type: "fixed", amount: 6500, span: "month", date: "2026-11-01" },
    ],
    products: [{ id: "p", name: "A", price: 100, cost: 48, units: 200, unitsSpan: "month" }],
  });
test("proyecta ganancia real y flujo del negocio con un descuento", () => {
  const d = biz();
  const x = projectStrategy(d, d.products[0], { kind: "discount", discount: 10 }, "all", "month");
  assert.equal(x.before.result, 8300);
  assert.equal(x.after.sales, 26000);
  assert.equal(x.after.cogs, 13200);
  assert.equal(x.after.result, 6300);
  assert.equal(x.after.cash, x.before.cash - 2000);
  assert.equal(x.delta, -2000);
});
test("en 2x1 la proyección sube el costo y baja las ventas", () => {
  const d = biz();
  const x = projectStrategy(d, d.products[0], { kind: "twoforone" }, "all", "month");
  assert.equal(x.after.sales, 28000 - 10000);
  assert.equal(x.after.cogs, 13200);
  assert.equal(x.after.result, 8300 - 10000);
});
test("la proyección se expresa en la vista elegida", () => {
  const d = biz();
  const x = projectStrategy(d, d.products[0], { kind: "cost", costCut: 5 }, "all", "week");
  assert.equal(r2(x.delta), r2(480 * 12 / 52));
  assert.equal(r2(x.after.result - x.before.result), r2(x.delta));
});
test("unidades del producto por semana se convierten a la vista mensual", () => {
  const d = biz();
  d.products[0].units = 50;
  d.products[0].unitsSpan = "week";
  const x = projectStrategy(d, d.products[0], { kind: "discount", discount: 10 }, "all", "month");
  assert.equal(r2(x.delta), r2(-500 * 52 / 12));
});
test("migra respaldos v1.1 a periodos: movimientos y unidades mensuales, abre 6 días", () => {
  const d = normalizeData({ version: 2, moves: [{ type: "sale", amount: 1 }], products: [{ name: "A", units: 5 }] });
  assert.equal(d.version, 4);
  assert.equal(d.moves[0].span, "month");
  assert.equal(d.products[0].unitsSpan, "month");
  assert.equal(d.view, "month");
  assert.equal(d.daysOpen, 6);
});
test("valida días que abre entre 1 y 7", () => {
  assert.equal(normalizeData({ moves: [], products: [], daysOpen: 12 }).daysOpen, 7);
  assert.equal(normalizeData({ moves: [], products: [], daysOpen: 0 }).daysOpen, 1);
});

// ---------- v1.3: mercancía pagada y flujo desglosado ----------
test("mercancía vendida y pagada sale del efectivo; la ganancia no cambia", () => {
  const a = metrics({ moves: [{ type: "sale", amount: 1000 }, { type: "cogs", amount: 400, paid: true }] });
  const b = metrics({ moves: [{ type: "sale", amount: 1000 }, { type: "cogs", amount: 400, paid: false }] });
  assert.equal(a.result, 600);
  assert.equal(b.result, 600);
  assert.equal(a.cash, 600);
  assert.equal(b.cash, 1000);
});
const mixed = {
  moves: [
    { type: "sale", amount: 10000, cash: 8000 },
    { type: "refund", amount: 200 },
    { type: "otherIncome", amount: 300 },
    { type: "cogs", amount: 4000, paid: true },
    { type: "cogs", amount: 500, paid: false },
    { type: "purchase", amount: 700 },
    { type: "variable", amount: 600 },
    { type: "fixed", amount: 2000, cash: 1500 },
    { type: "other", amount: 100 },
    { type: "loan", amount: 3000 },
    { type: "capital", amount: 1000 },
    { type: "asset", amount: 2500 },
    { type: "loanPayment", amount: 400 },
    { type: "taxPaid", amount: 250 },
    { type: "ownerDraw", amount: 900 },
  ],
};
test("el flujo se desglosa en entradas y salidas que suman el total", () => {
  const m = metrics(mixed);
  const L = m.cashLines;
  assert.equal(L.salesIn, 8000);
  assert.equal(L.otherIn, 300);
  assert.equal(L.financingIn, 4000);
  assert.equal(L.merchOut, 4700);
  assert.equal(L.variableOut, 600);
  assert.equal(L.fixedOut, 1500);
  assert.equal(L.otherOut, 100);
  assert.equal(L.refundOut, 200);
  assert.equal(L.assetOut, 2500);
  assert.equal(L.loanPaymentOut, 400);
  assert.equal(L.taxOut, 250);
  assert.equal(L.drawOut, 900);
  const ins = L.salesIn + L.otherIn + L.financingIn;
  const outs = L.merchOut + L.variableOut + L.fixedOut + L.otherOut + L.refundOut + L.assetOut + L.loanPaymentOut + L.taxOut + L.drawOut;
  assert.equal(ins, m.cashIn);
  assert.equal(outs, m.cashOut);
});
test("las razones de la diferencia entre ganancia y flujo suman exactamente la diferencia", () => {
  const m = metrics(mixed);
  const total = m.reconcile.reduce((s, x) => s + x.amount, 0);
  assert.equal(Math.round(total * 100) / 100, Math.round((m.cash - m.result) * 100) / 100);
  const by = Object.fromEntries(m.reconcile.map((x) => [x.key, x.amount]));
  assert.equal(by.uncollected, -2000);
  assert.equal(by.unpaidMerch, 500);
  assert.equal(by.purchases, -700);
  assert.equal(by.unpaidExpenses, 500);
  assert.equal(by.financing, 4000);
  assert.equal(by.ownerDraw, -900);
});
test("si todo se cobra y se paga en el periodo, ganancia y flujo son iguales y no hay razones", () => {
  const m = metrics({ moves: [{ type: "sale", amount: 1000 }, { type: "cogs", amount: 400, paid: true }, { type: "fixed", amount: 100 }] });
  assert.equal(m.cash, m.result);
  assert.equal(m.reconcile.length, 0);
});
test("avisa si la mercancía podría contarse dos veces", () => {
  assert.equal(metrics({ moves: [{ type: "purchase", amount: 500 }, { type: "cogs", amount: 400, paid: true }] }).doubleMerch, true);
  assert.equal(metrics({ moves: [{ type: "purchase", amount: 500 }, { type: "cogs", amount: 400, paid: false }] }).doubleMerch, false);
});
test("migración: sin compras registradas, el costo de lo vendido se toma como pagado", () => {
  const d = normalizeData({ version: 3, moves: [{ type: "sale", amount: 1 }, { type: "cogs", amount: 1 }], products: [] });
  assert.equal(d.moves[1].paid, true);
});
test("migración: con compras registradas, el costo de lo vendido se toma como no pagado (evita contarlo dos veces)", () => {
  const d = normalizeData({ version: 3, moves: [{ type: "purchase", amount: 1 }, { type: "cogs", amount: 1 }], products: [] });
  assert.equal(d.moves[1].paid, false);
});
test("en datos nuevos, el costo de lo vendido es pagado salvo que se indique lo contrario", () => {
  const d = normalizeData({ version: 4, moves: [{ type: "cogs", amount: 1 }, { type: "cogs", amount: 1, paid: false }], products: [] });
  assert.equal(d.moves[0].paid, true);
  assert.equal(d.moves[1].paid, false);
});
test("el ejemplo inicial tiene ganancia y flujo iguales (7 640 al mes)", () => {
  const m = metrics(sampleData(), "all", "month");
  assert.equal(Math.round(m.result), 7640);
  assert.equal(Math.round(m.cash), 7640);
});
