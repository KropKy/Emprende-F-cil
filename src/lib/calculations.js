// Lógica financiera pura: sin React ni navegador, para poder probarla con `node --test`.

export const num = (v) => {
  if (v === null || v === undefined || v === "") return 0;
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const round2 = (x) => Math.round(x * 100) / 100;

/** Acepta 0.16 o 16 y devuelve siempre una proporción entre 0 y 1. */
export const normRate = (rate) => {
  const r = num(rate);
  return clamp(r > 1 ? r / 100 : r, 0, 1);
};

// ---------------------------------------------------------------------------
// Catálogos
// ---------------------------------------------------------------------------

/**
 * cash: "in" entra dinero, "out" sale dinero, null no mueve efectivo.
 * Cada tipo trae una ayuda corta para quien no sabe contabilidad.
 */
export const MOVE_TYPES = {
  sale: { label: "Venta", group: "Ingresos del negocio", cash: "in", hint: "Lo que vendiste en el periodo." },
  refund: { label: "Devolución a cliente", group: "Ingresos del negocio", cash: "out", hint: "Dinero que regresaste por una venta." },
  otherIncome: { label: "Otro ingreso", group: "Ingresos del negocio", cash: "in", hint: "Ingreso que no viene de vender tus productos (por ejemplo, rentar un espacio)." },
  cogs: { label: "Costo de la mercancía vendida", group: "Costos y gastos", cash: "out", merch: true, hint: "Lo que te costó lo que vendiste (lo que pagas al proveedor por esas piezas o los ingredientes que usaste)." },
  variable: { label: "Gasto variable", group: "Costos y gastos", cash: "out", hint: "Sube o baja según vendes: comisiones, bolsas, envíos." },
  fixed: { label: "Gasto fijo", group: "Costos y gastos", cash: "out", hint: "Se paga vendas o no: renta, luz, sueldos fijos, internet." },
  other: { label: "Otro gasto", group: "Costos y gastos", cash: "out", hint: "Gasto del negocio que no encaja en los anteriores." },
  purchase: { label: "Compra de mercancía para almacenar", group: "Movimientos de dinero (no son gasto)", cash: "out", hint: "Solo si compras mercancía para tener en bodega y todavía no la vendes. Si vendes y repones, usa «Costo de la mercancía vendida» y márcala como pagada." },
  asset: { label: "Compra de equipo", group: "Movimientos de dinero (no son gasto)", cash: "out", hint: "Refrigerador, horno, computadora. Sale dinero, pero dura varios años." },
  capital: { label: "Aportación del dueño", group: "Movimientos de dinero (no son gasto)", cash: "in", hint: "Dinero tuyo que metes al negocio. No es venta." },
  loan: { label: "Préstamo recibido", group: "Movimientos de dinero (no son gasto)", cash: "in", hint: "Entra dinero, pero se debe. No es venta ni ganancia." },
  loanPayment: { label: "Pago de préstamo", group: "Movimientos de dinero (no son gasto)", cash: "out", hint: "Abono a una deuda." },
  taxPaid: { label: "Impuesto pagado", group: "Movimientos de dinero (no son gasto)", cash: "out", hint: "Pago de impuestos al SAT u otra autoridad." },
  ownerDraw: { label: "Retiro personal del dueño", group: "Movimientos de dinero (no son gasto)", cash: "out", hint: "Dinero del negocio que usaste para ti o tu casa. Sepáralo: no es gasto del negocio." },
};

export const TAX_MODES = {
  none: "No considerar IVA",
  included: "Mis precios ya incluyen IVA",
  added: "Al precio le agrego IVA",
};

export const STRATEGIES = {
  discount: "Descuento",
  twoforone: "2x1",
  bundle: "Paquete",
  free: "Producto de regalo",
  price: "Cambio de precio",
  cost: "Reducir costo",
  volume: "Atraer más clientes",
};

/** Periodo que cubre un importe. */
export const SPANS = {
  day: { label: "Un día", badge: "Del día", word: "día", per: "por día", plural: "días" },
  week: { label: "Una semana", badge: "De la semana", word: "semana", per: "por semana", plural: "semanas" },
  month: { label: "Un mes", badge: "Del mes", word: "mes", per: "al mes", plural: "meses" },
};
/** Periodo sugerido según el tipo de movimiento (el usuario lo puede cambiar). */
export const DEFAULT_SPAN = { sale: "day", refund: "day", cogs: "day", variable: "week", purchase: "week", fixed: "month", other: "month" };
export const defaultSpan = (type) => DEFAULT_SPAN[type] ?? "month";

const WEEKS_PER_MONTH = 52 / 12;
export const clampDays = (v) => (v === undefined || v === null || v === "" || !Number.isFinite(Number(v)) ? 6 : clamp(Math.round(Number(v)), 1, 7));

/** Cuántas veces cabe un periodo `from` en el periodo `to`. */
export function spanFactor(from = "month", to = "month", daysOpen = 6) {
  const d = clampDays(daysOpen);
  const perMonth = { day: d * WEEKS_PER_MONTH, week: WEEKS_PER_MONTH, month: 1 };
  const a = perMonth[from] ?? 1;
  const b = perMonth[to] ?? 1;
  return a / b;
}

/** Clave del periodo al que pertenece una fecha: día, semana (lunes) o mes. */
function spanKey(date, span) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(date)) return "sin-fecha";
  if (span === "day") return date.slice(0, 10);
  if (span === "month") return date.slice(0, 7);
  const [y, m, dd] = date.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, dd));
  const dow = (dt.getUTCDay() + 6) % 7; // lunes = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

/**
 * Peso de cada movimiento para expresarlo en la vista: se promedian los registros
 * de cada periodo (días, semanas o meses con registro) y se convierten a la vista.
 */
export function spanWeights(moves = [], view = "month", daysOpen = 6) {
  const keys = { day: new Set(), week: new Set(), month: new Set() };
  for (const m of moves) {
    const sp = SPANS[m.span] ? m.span : "month";
    keys[sp].add(spanKey(m.date, sp));
  }
  const counts = { day: keys.day.size, week: keys.week.size, month: keys.month.size };
  const weight = (m) => {
    const sp = SPANS[m.span] ? m.span : "month";
    return spanFactor(sp, view, daysOpen) / Math.max(1, counts[sp]);
  };
  return { weight, counts };
}

// ---------------------------------------------------------------------------
// IVA
// ---------------------------------------------------------------------------

export function taxSplit(amount, mode = "none", rate = 0.16) {
  const x = Math.max(0, num(amount));
  const r = normRate(rate);
  if (mode === "included") {
    const base = x / (1 + r);
    return { base, tax: x - base, total: x };
  }
  if (mode === "added") return { base: x, tax: x * r, total: x * (1 + r) };
  return { base: x, tax: 0, total: x };
}

// ---------------------------------------------------------------------------
// Resultado y efectivo
// ---------------------------------------------------------------------------

const periodOf = (date) => (typeof date === "string" && /^\d{4}-\d{2}/.test(date) ? date.slice(0, 7) : null);

export function periodsOf(moves = []) {
  return [...new Set(moves.map((m) => periodOf(m.date)).filter(Boolean))].sort().reverse();
}

export function filterByPeriod(moves = [], period = "all") {
  if (!period || period === "all") return moves;
  return moves.filter((m) => periodOf(m.date) === period);
}

/** Efectivo de un movimiento: vacío = importe completo; 0 explícito = a crédito. */
export function cashOf(move) {
  const t = MOVE_TYPES[move.type];
  if (!t || !t.cash) return 0;
  // Mercancía vendida: sale dinero solo si se marcó como pagada en el periodo.
  if (t.merch) return move.paid === true ? Math.max(0, num(move.amount)) : 0;
  const raw = move.cash;
  return raw === null || raw === undefined || raw === "" ? Math.max(0, num(move.amount)) : Math.max(0, num(raw));
}

export function metrics(data, period = "all", view) {
  view = SPANS[view] ? view : SPANS[data?.view] ? data.view : "month";
  const moves = filterByPeriod(data?.moves || [], period);
  const { weight, counts } = spanWeights(moves, view, data?.daysOpen ?? 6);
  const total = (type) => moves.filter((m) => m.type === type).reduce((s, m) => s + Math.max(0, num(m.amount)) * weight(m), 0);

  const sales = total("sale");
  const refunds = total("refund");
  const netSales = sales - refunds;
  const cogs = total("cogs");
  const variable = total("variable");
  const fixed = total("fixed");
  const other = total("other");
  const contribution = netSales - cogs - variable;
  const rate = netSales > 0 ? contribution / netSales : 0;
  const result = contribution - fixed - other;

  let cashIn = 0;
  let cashOut = 0;
  const cashBy = Object.fromEntries(Object.keys(MOVE_TYPES).map((k) => [k, 0]));
  for (const m of moves) {
    const dir = MOVE_TYPES[m.type]?.cash;
    const c = cashOf(m) * weight(m);
    cashBy[m.type] += c;
    if (dir === "in") cashIn += c;
    if (dir === "out") cashOut += c;
  }

  // Flujo desglosado: cada entrada y salida de dinero en su renglón.
  const cashLines = {
    salesIn: cashBy.sale,
    otherIn: cashBy.otherIncome,
    financingIn: cashBy.loan + cashBy.capital,
    merchOut: cashBy.cogs + cashBy.purchase,
    variableOut: cashBy.variable,
    fixedOut: cashBy.fixed,
    otherOut: cashBy.other,
    refundOut: cashBy.refund,
    assetOut: cashBy.asset,
    loanPaymentOut: cashBy.loanPayment,
    taxOut: cashBy.taxPaid,
    drawOut: cashBy.ownerDraw,
  };

  // Por qué la ganancia y el flujo no son iguales: la suma es exactamente flujo − ganancia.
  const reconcile = [
    { key: "uncollected", amount: -(sales - cashBy.sale) },
    { key: "refundsPending", amount: refunds - cashBy.refund },
    { key: "otherIncome", amount: cashBy.otherIncome },
    { key: "unpaidMerch", amount: total("cogs") - cashBy.cogs },
    { key: "purchases", amount: -cashBy.purchase },
    { key: "unpaidExpenses", amount: variable - cashBy.variable + (fixed - cashBy.fixed) + (other - cashBy.other) },
    { key: "financing", amount: cashBy.loan + cashBy.capital },
    { key: "asset", amount: -cashBy.asset },
    { key: "loanPayment", amount: -cashBy.loanPayment },
    { key: "taxPaid", amount: -cashBy.taxPaid },
    { key: "ownerDraw", amount: -cashBy.ownerDraw },
  ].filter((x) => Math.abs(x.amount) > 0.005);

  const doubleMerch = moves.some((m) => m.type === "purchase") && moves.some((m) => m.type === "cogs" && m.paid === true);

  return {
    view,
    basis: counts,
    cashLines,
    reconcile,
    doubleMerch,
    count: moves.length,
    sales,
    refunds,
    netSales,
    cogs,
    variable,
    fixed,
    other,
    contribution,
    rate,
    result,
    otherIncome: total("otherIncome"),
    purchases: total("purchase"),
    financing: total("loan") + total("capital"),
    ownerDraw: total("ownerDraw"),
    cashIn,
    cashOut,
    cash: cashIn - cashOut,
    breakEven: rate > 0 ? (fixed + other) / rate : null,
  };
}

// ---------------------------------------------------------------------------
// Simulador
// ---------------------------------------------------------------------------

export function simulate({
  kind = "discount",
  price,
  cost,
  units,
  discount = 0,
  rate = 0.16,
  taxMode = "none",
  priceChange = 0,
  volumeChange = 0,
  costCut = 0,
  bundlePrice = 0,
  bundleCount = 2,
  freeCount = 1,
} = {}) {
  price = Math.max(0, num(price));
  cost = Math.max(0, num(cost));
  units = Math.max(0, num(units));

  let gross = price;
  let costPerOffer = cost;
  let offerUnits = 1;
  let qty = units;
  let notEnoughUnits = false;
  let desc = "";

  if (kind === "twoforone" || kind === "free") {
    const extra = kind === "twoforone" ? 1 : Math.max(0, Math.round(num(freeCount)));
    offerUnits = 1 + extra;
    costPerOffer = cost * offerUnits;
    qty = Math.floor(units / offerUnits);
    notEnoughUnits = qty === 0 && units > 0;
    desc =
      kind === "twoforone"
        ? "Cobras una unidad y entregas dos. Con las mismas unidades que vendes hoy se forman la mitad de ventas, porque cada venta lleva dos piezas."
        : `Cobras una unidad y regalas ${extra}. Cada venta entrega ${offerUnits} piezas, y todas cuestan.`;
  } else if (kind === "bundle") {
    offerUnits = Math.max(1, Math.round(num(bundleCount)));
    gross = Math.max(0, num(bundlePrice));
    costPerOffer = cost * offerUnits;
    qty = Math.floor(units / offerUnits);
    notEnoughUnits = qty === 0 && units > 0;
    desc = `El paquete trae ${offerUnits} piezas. Se compara su precio con el costo de todas ellas.`;
  } else if (kind === "price") {
    gross = Math.max(0, price * (1 + num(priceChange) / 100));
    qty = units * Math.max(0, 1 + num(volumeChange) / 100);
    desc = "El cambio en unidades lo supones tú. La app no adivina cómo reaccionarán tus clientes.";
  } else if (kind === "cost") {
    costPerOffer = cost * (1 - clamp(num(costCut), 0, 100) / 100);
    desc = "Mismo precio y mismos clientes, pero cada unidad te cuesta menos (mejor proveedor, menos merma, otro empaque).";
  } else if (kind === "volume") {
    qty = units * Math.max(0, 1 + num(volumeChange) / 100);
    desc = "Mismo precio y mismo costo, con más (o menos) unidades vendidas. El cambio lo supones tú.";
  } else {
    gross = price * (1 - clamp(num(discount), 0, 100) / 100);
    desc = "Se aplica el descuento al precio de lista. Cada unidad sigue costando lo mismo.";
  }

  qty = round2(qty);
  const after = taxSplit(gross, taxMode, rate);
  const before = taxSplit(price, taxMode, rate);
  const beforeTotal = (before.base - cost) * units;
  const afterUnit = after.base - costPerOffer;
  const afterTotal = afterUnit * qty;

  let required = null;
  let requiredReason = "ok";
  if (beforeTotal <= 0) requiredReason = "noPrevious";
  else if (afterUnit <= 0) requiredReason = "noMargin";
  else required = Math.ceil(beforeTotal / afterUnit - 1e-9);

  return {
    kind,
    beforeRevenue: before.base * units,
    afterRevenue: after.base * qty,
    beforeCost: cost * units,
    afterCost: costPerOffer * qty,
    gross,
    base: after.base,
    tax: after.tax,
    qty,
    offerUnits,
    costPerOffer,
    beforeTotal,
    afterUnit,
    afterTotal,
    delta: afterTotal - beforeTotal,
    required,
    requiredReason,
    viable: afterUnit > 0,
    notEnoughUnits,
    desc,
  };
}

/** Compara, con el mismo porcentaje, estrategias distintas para un producto. */
export function compareStrategies(product, { pct = 5, taxMode = "none", rate } = {}) {
  const p = Math.abs(num(pct)) || 5;
  const common = { price: product.price, cost: product.cost, units: product.units, taxMode, rate: rate ?? product.rate ?? 0.16 };
  const options = [
    { key: "cost", label: `Bajar el costo ${p} %`, params: { kind: "cost", costCut: p } },
    { key: "volume", label: `Vender ${p} % más unidades`, params: { kind: "volume", volumeChange: p } },
    { key: "price", label: `Subir el precio ${p} % sin perder clientes`, params: { kind: "price", priceChange: p, volumeChange: 0 } },
    { key: "priceLoss", label: `Subir el precio ${p} % y perder ${p} % de ventas`, params: { kind: "price", priceChange: p, volumeChange: -p } },
    { key: "discount", label: `Descuento de ${p} % con las mismas ventas`, params: { kind: "discount", discount: p } },
    { key: "twoforone", label: "2x1 con las mismas piezas", params: { kind: "twoforone" } },
  ];
  return options.map((o) => ({ ...simulate({ ...common, ...o.params }), kind: o.key, label: o.label }));
}

/**
 * Cómo quedaría el negocio completo (según sus registros) si aplica la estrategia
 * a un producto. Supone que el producto ya forma parte de las ventas registradas,
 * que se cobra de contado y que lo vendido se repone al mismo costo.
 */
export function projectStrategy(data, product, params = {}, period = "all", view) {
  const m = metrics(data, period, view);
  const f = spanFactor(product.unitsSpan ?? "month", m.view, data?.daysOpen ?? 6);
  const sim = simulate({ ...params, price: product.price, cost: product.cost, units: product.units, rate: product.rate ?? 0.16, taxMode: data?.taxMode ?? "none" });
  const dSales = (sim.afterRevenue - sim.beforeRevenue) * f;
  const dCost = (sim.afterCost - sim.beforeCost) * f;
  const pack = (sales, cogs, cash) => {
    const contribution = sales - cogs - m.variable;
    return { sales, cogs, variable: m.variable, contribution, fixedOther: m.fixed + m.other, result: contribution - m.fixed - m.other, cash };
  };
  const before = pack(m.netSales, m.cogs, m.cash);
  const after = pack(m.netSales + dSales, m.cogs + dCost, m.cash + dSales - dCost);
  return { view: m.view, factor: f, sim, before, after, delta: dSales - dCost, hasRecords: m.count > 0 };
}

// ---------------------------------------------------------------------------
// Productos
// ---------------------------------------------------------------------------

export function productStats(products = [], taxMode = "none", view, daysOpen = 6) {
  return products
    .map((p) => {
      const f = view ? spanFactor(p.unitsSpan ?? "month", view, daysOpen) : 1;
      const base = taxSplit(p.price, taxMode, p.rate ?? 0.16).base;
      const unitContribution = base - Math.max(0, num(p.cost));
      return {
        ...p,
        base,
        unitContribution,
        marginPct: base > 0 ? (unitContribution / base) * 100 : 0,
        totalContribution: unitContribution * Math.max(0, num(p.units)) * f,
        coversCost: unitContribution > 0,
      };
    })
    .sort((a, b) => b.totalContribution - a.totalContribution);
}

// ---------------------------------------------------------------------------
// Por qué cambian las ventas: ventas = clientes × ticket promedio
// ---------------------------------------------------------------------------

export function salesDrivers({ prevCustomers, prevTicket, currCustomers, currTicket } = {}) {
  const pC = num(prevCustomers);
  const pT = num(prevTicket);
  const cC = num(currCustomers);
  const cT = num(currTicket);
  if (pC <= 0 || pT <= 0 || cC < 0 || cT < 0 || (cC === 0 && cT === 0)) {
    return { cause: "insufficient" };
  }
  const prevSales = pC * pT;
  const currSales = cC * cT;
  const pct = (a, b) => ((a - b) / b) * 100;
  const salesChangePct = pct(currSales, prevSales);
  const customersChangePct = pct(cC, pC);
  const ticketChangePct = pct(cT, pT);
  const customerEffect = (cC - pC) * pT;
  const ticketEffect = (cT - pT) * cC;

  const T = 3; // tolerancia en %
  let cause;
  if (salesChangePct > T) cause = "up";
  else if (salesChangePct >= -T) cause = "stable";
  else if (customersChangePct <= -T && ticketChangePct <= -T) cause = "both";
  else if (customersChangePct <= -T) cause = "customers";
  else if (ticketChangePct <= -T) cause = "ticket";
  else cause = "both";

  return { cause, prevSales, currSales, salesChangePct, customersChangePct, ticketChangePct, customerEffect, ticketEffect };
}

// ---------------------------------------------------------------------------
// Diagnóstico
// ---------------------------------------------------------------------------

const fmt = (v) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(v);
const fmtPct = (v) => `${Math.abs(v).toFixed(0)} %`;

/** Devuelve recomendaciones ordenadas. tone: alert | warn | tip | ok | rule */
export function diagnose(data, period = "all", view) {
  const d = normalizeData(data);
  const m = metrics(d, period, view);
  const per = SPANS[m.view].per;
  const g = d.diagnostic;
  const out = [];
  const add = (tone, title, text) => out.push({ tone, title, text });

  if (!m.count) {
    add("warn", "Captura movimientos del mismo periodo", "Sin ventas, costos y gastos del mismo mes no se puede evaluar el negocio. Empieza por tus ventas y tus gastos fijos.");
  }

  // 1. Precios que no cubren el costo: única situación en que revisar el precio es obligatorio.
  const losing = productStats(d.products, d.taxMode).filter((p) => num(p.price) > 0 && !p.coversCost);
  for (const p of losing) {
    add(
      "alert",
      `El precio de «${p.name}» no cubre su costo`,
      `Sin IVA recibes ${fmt(p.base)} y te cuesta ${fmt(num(p.cost))}: pierdes en cada pieza. Primero confirma que el costo esté bien calculado y busca cómo bajarlo. Si aun así no alcanza, aquí sí es necesario ajustar el precio o rediseñar el producto.`
    );
  }

  if (m.netSales > 0 && m.contribution < 0) {
    add("alert", "Tus costos directos superan tus ventas", "Revisa que en «Costo de la mercancía vendida» solo esté lo que ya vendiste, no mercancía que compraste para almacenar.");
  }

  if (m.result < 0 && m.count) {
    const parts = [
      ["la mercancía vendida", m.cogs],
      ["gastos variables", m.variable],
      ["gastos fijos", m.fixed],
      ["otros gastos", m.other],
    ].sort((a, b) => b[1] - a[1]);
    add("alert", `Con tus registros, el negocio pierde ${fmt(Math.abs(m.result))} ${per}`, `Lo que más pesa es: ${parts[0][0]} (${fmt(parts[0][1])} ${per}). Empieza a revisar por ahí antes de tocar precios.`);
  }

  if (m.ownerDraw > 0 && m.ownerDraw > Math.max(0, m.result)) {
    add("warn", "Tus retiros personales superan lo que genera el negocio", `Retiras ${fmt(m.ownerDraw)} ${per} y el negocio genera ${fmt(m.result)} ${per}. Aunque las ventas estén bien, el negocio se queda sin dinero. Fija un sueldo para ti y respétalo.`);
  }

  // 2. Ventas a la baja: separar clientes y ticket promedio.
  const drv = salesDrivers(g);
  if (g.trend === "down" || ["customers", "ticket", "both"].includes(drv.cause)) {
    if (drv.cause === "customers" || drv.cause === "both") {
      add(
        "warn",
        "Llegan menos clientes",
        `Tus clientes bajaron ${fmtPct(drv.customersChangePct)} y eso explica ${fmt(Math.abs(drv.customerEffect))} de la caída. No es que gasten menos: vienen menos. Revisa visibilidad, horarios, ubicación, redes sociales, atención y qué ofrece tu competencia. Contacta a clientes que dejaron de venir.`
      );
    }
    if (drv.cause === "ticket" || drv.cause === "both") {
      add(
        "warn",
        "Tus clientes compran menos en cada visita",
        `Tu venta promedio bajó ${fmtPct(drv.ticketChangePct)} y eso explica ${fmt(Math.abs(drv.ticketEffect))} de la caída. Prueba paquetes, productos complementarios, recomendar al cobrar y presentaciones más pequeñas que quepan en el bolsillo de tus clientes.`
      );
    }
    if (drv.cause === "insufficient") {
      add("tip", "Mide antes de decidir", "Cuenta cuántos clientes atendiste y cuánto gastó cada uno en promedio, este periodo y el anterior. Con eso sabrás si llegan menos clientes o si compran menos cada vez.");
    }
    if (drv.cause === "up" || drv.cause === "stable") {
      add("ok", "Tus datos no muestran una caída de ventas", `Con los clientes y la venta promedio que capturaste, las ventas ${drv.cause === "up" ? "subieron" : "se mantienen"}. Revisa si el problema está en costos o gastos.`);
    }

    if (g.belief === "noMoney") {
      let text = "Puede ser parte de la explicación, pero no lo resuelve subir precios: eso aleja a quien cuida su dinero. ";
      if (drv.cause === "ticket") text += "Tus números lo apoyan: vienen los mismos clientes pero gastan menos. Ofrece opciones accesibles (porciones o presentaciones chicas, paquetes económicos) y cuida tu costo para no perder margen.";
      else if (drv.cause === "customers" || drv.cause === "both") text += "Tus números dicen otra cosa: llegan menos clientes. Si otros negocios parecidos sí venden, tus clientes están comprando en otro lado. Averigua dónde y por qué.";
      else text += "Comprueba con datos: cuenta clientes y venta promedio. Observa si tus competidores también venden menos.";
      add("tip", "«La gente no tiene dinero»: revisa qué dicen tus números", text);
    }
    if (g.belief === "competition") {
      add("tip", "Hay más competencia: diferénciate antes de bajar o subir precio", "Identifica qué te distingue (calidad, trato, rapidez, ubicación, entrega). Una guerra de precios reduce tu contribución en cada venta.");
    }
  }

  if (g.costs === "up") {
    add("warn", "Busca el origen del aumento de costos", "Compara proveedores, cantidades de compra, desperdicio, empaques, energía y comisiones. En el simulador, «Reducir costo» muestra cuánto ganas sin tocar el precio.");
  }

  // 3. Sensibilidad al precio y competencia.
  if (g.sensitivity === "high") {
    add(
      "warn",
      "Subir el precio tiene riesgo alto",
      g.competitor === "higher"
        ? "Tus clientes comparan precios y ya estás por encima de la competencia. Un aumento puede hacer que se vayan. Trabaja en costo, valor y servicio."
        : "Tus clientes comparan y dejan de comprar cuando el precio sube. Si necesitas mejorar tu margen, empieza por costos y paquetes."
    );
  } else if (g.sensitivity === "low" && g.competitor === "lower" && !losing.length) {
    const stats = productStats(d.products, d.taxMode);
    const thin = stats.filter((p) => p.marginPct > 0 && p.marginPct < 30);
    if (thin.length) {
      add("tip", "Un ajuste moderado de precio podría evaluarse", `Estás por debajo de la competencia, tus clientes no son muy sensibles al precio y el margen de «${thin[0].name}» es bajo (${thin[0].marginPct.toFixed(0)} %). Si decides ajustar, simúlalo con pérdida de clientes y pruébalo con pocos productos antes de generalizar.`);
    }
  }

  if (!out.some((x) => x.tone !== "ok")) {
    const best = productStats(d.products, d.taxMode, m.view, d.daysOpen)[0];
    add("ok", "Compara periodos y productos", best ? `Tu producto que más aporta es «${best.name}». Cuida su costo y su disponibilidad, y registra datos cada mes para detectar cambios a tiempo.` : "Registra datos consistentes cada mes.");
  }

  add("rule", "No subas precios en automático", "Antes revisa costos, gastos, competencia, valor percibido y cómo reaccionan tus clientes. Si el aumento es necesario, simúlalo con pérdida de clientes y valídalo poco a poco.");
  return out;
}

// ---------------------------------------------------------------------------
// Datos, migración y respaldos
// ---------------------------------------------------------------------------

export const DATA_VERSION = 4;

let seq = 0;
export const newId = () => `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const DIAGNOSTIC_DEFAULTS = {
  trend: "stable",
  costs: "unknown",
  competitor: "unknown",
  sensitivity: "unknown",
  belief: "unknown",
  prevCustomers: "",
  prevTicket: "",
  currCustomers: "",
  currTicket: "",
};

export const blankProduct = (over = {}) => ({ id: newId(), name: "Nuevo producto", price: 0, cost: 0, units: 0, unitsSpan: "month", rate: 0.16, parts: [], ...over });

const shiftDate = (iso, days) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
};

export function sampleData() {
  const t = today();
  const y = shiftDate(t, -1);
  return {
    version: DATA_VERSION,
    business: "Mi negocio",
    period: "all",
    view: "month",
    daysOpen: 6,
    taxMode: "none",
    moves: [
      { id: newId(), date: y, span: "day", type: "sale", description: "Ventas de ayer (ejemplo)", amount: 1100, cash: null },
      { id: newId(), date: t, span: "day", type: "sale", description: "Ventas de hoy (ejemplo)", amount: 1300, cash: null },
      { id: newId(), date: y, span: "day", type: "cogs", description: "Mercancía vendida ayer", amount: 520, cash: null, paid: true },
      { id: newId(), date: t, span: "day", type: "cogs", description: "Mercancía vendida hoy", amount: 600, cash: null, paid: true },
      { id: newId(), date: t, span: "week", type: "variable", description: "Bolsas y empaques de la semana", amount: 300, cash: null },
      { id: newId(), date: t, span: "month", type: "fixed", description: "Renta y servicios del mes", amount: 6500, cash: null },
      { id: newId(), date: t, span: "month", type: "other", description: "Otros gastos del mes", amount: 1200, cash: null },
    ],
    products: [
      blankProduct({
        name: "Producto de ejemplo",
        price: 100,
        cost: 48,
        units: 200,
        parts: [
          { id: newId(), name: "Materia prima", qty: 1, cost: 38 },
          { id: newId(), name: "Empaque", qty: 1, cost: 10 },
        ],
      }),
    ],
    diagnostic: { ...DIAGNOSTIC_DEFAULTS },
  };
}

const oneOf = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);

export function normalizeData(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const isV1 = !(num(src.version) >= 2);
  const ids = new Set();
  const uniq = (id) => {
    let x = id !== undefined && id !== null && id !== "" ? String(id) : newId();
    while (ids.has(x)) x = newId();
    ids.add(x);
    return x;
  };

  // Antes de la v1.3 el costo de lo vendido nunca movía efectivo. Al migrar se toma como pagado,
  // salvo que el negocio ya registrara compras de mercancía (así no se cuenta dos veces).
  const rawMoves = Array.isArray(src.moves) ? src.moves : [];
  const legacyPaid = num(src.version) >= 4 ? null : !rawMoves.some((m) => m && m.type === "purchase");
  const moves = rawMoves
    .filter((m) => m && MOVE_TYPES[m.type])
    .map((m) => ({
      id: uniq(m.id),
      date: periodOf(m.date) ? String(m.date).slice(0, 10) : today(),
      type: m.type,
      span: SPANS[m.span] ? m.span : "month",
      description: String(m.description ?? "").slice(0, 200),
      amount: Math.max(0, num(m.amount)),
      cash: m.cash === null || m.cash === undefined || m.cash === "" ? null : Math.max(0, num(m.cash)),
      ...(m.type === "cogs" ? { paid: legacyPaid === null ? m.paid !== false : legacyPaid } : {}),
    }));

  const rawProducts = Array.isArray(src.products) ? src.products : [];
  const products = rawProducts
    .filter((p) => p && typeof p === "object")
    .map((p) => ({
      id: uniq(p.id),
      name: String(p.name ?? "Producto").slice(0, 80) || "Producto",
      price: Math.max(0, num(p.price)),
      cost: Math.max(0, num(p.cost)),
      units: Math.max(0, num(p.units)),
      unitsSpan: SPANS[p.unitsSpan] ? p.unitsSpan : "month",
      rate: normRate(p.rate ?? 0.16),
      parts: (Array.isArray(p.parts) ? p.parts : []).map((x) => ({
        id: uniq(x?.id),
        name: String(x?.name ?? "Componente").slice(0, 60),
        qty: Math.max(0, num(x?.qty)),
        cost: Math.max(0, num(x?.cost)),
      })),
    }));
  if (!products.length) products.push(blankProduct({ id: uniq() }));

  // v1 guardaba el tratamiento de IVA en cada producto y otro distinto en la pestaña de IVA.
  const legacyMode = isV1 ? rawProducts[0]?.taxMode ?? src.taxMode : src.taxMode;
  const taxMode = oneOf(legacyMode, Object.keys(TAX_MODES), "none");

  const dg = { ...DIAGNOSTIC_DEFAULTS, ...(src.diagnostic && typeof src.diagnostic === "object" ? src.diagnostic : {}) };
  if (dg.competitor === "cheaper") dg.competitor = "lower"; // v1: «Más bajo»
  const diagnostic = {
    trend: oneOf(dg.trend, ["stable", "down", "up", "unknown"], "stable"),
    costs: oneOf(dg.costs, ["up", "stable", "down", "unknown"], "unknown"),
    competitor: oneOf(dg.competitor, ["lower", "similar", "higher", "unknown"], "unknown"),
    sensitivity: oneOf(dg.sensitivity, ["high", "medium", "low", "unknown"], "unknown"),
    belief: oneOf(dg.belief, ["noMoney", "competition", "season", "unknown"], "unknown"),
    prevCustomers: dg.prevCustomers ?? "",
    prevTicket: dg.prevTicket ?? "",
    currCustomers: dg.currCustomers ?? "",
    currTicket: dg.currTicket ?? "",
  };

  const periods = periodsOf(moves);
  return {
    version: DATA_VERSION,
    business: String(src.business ?? "Mi negocio").slice(0, 80) || "Mi negocio",
    period: src.period === "all" || periods.includes(src.period) ? src.period : "all",
    view: SPANS[src.view] ? src.view : "month",
    daysOpen: src.daysOpen === undefined ? 6 : clampDays(src.daysOpen),
    taxMode,
    moves,
    products,
    diagnostic,
  };
}

export function validateBackup(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("El archivo no contiene un respaldo de esta aplicación.");
  if (!Array.isArray(raw.moves) || !Array.isArray(raw.products)) throw new Error("Al respaldo le faltan movimientos o productos.");
  return normalizeData(raw);
}
