import { useState } from "react";
import { compareStrategies, projectStrategy, STRATEGIES, SPANS, num } from "../lib/calculations.js";
import { money, qty as fmtQty } from "../lib/format.js";
import { Title, Card, Field, Select, Line, Amount, Notice, ViewBar, opts } from "../components/ui.jsx";

export default function Simulator({ d, update, go }) {
  const [selId, setSelId] = useState(d.products[0]?.id);
  const p = d.products.find((x) => x.id === selId) ?? d.products[0];
  const [s, setS] = useState({ kind: "discount", discount: 10, priceChange: 5, volumeChange: -5, costCut: 5, bundlePrice: "", bundleCount: 2, freeCount: 1 });
  const [cmpPct, setCmpPct] = useState(5);
  const set = (k) => (v) => setS((x) => ({ ...x, [k]: v }));

  const per = SPANS[d.view].per;
  const bundlePrice = s.bundlePrice === "" ? num(p.price) * num(s.bundleCount) * 0.9 : s.bundlePrice;
  const params = { ...s, bundlePrice };
  const proj = projectStrategy(d, p, params, d.period, d.view);
  const sim = proj.sim;
  const f = proj.factor; // de las unidades del producto a la vista elegida

  const cmp = compareStrategies(p, { pct: cmpPct, taxMode: d.taxMode, rate: p.rate }).map((c) => ({ ...c, deltaView: c.delta * f, resultAfter: proj.before.result + c.delta * f }));
  const best = cmp.reduce((a, b) => (b.delta > a.delta ? b : a), cmp[0]);
  const costRow = cmp.find((x) => x.kind === "cost");
  const lossRow = cmp.find((x) => x.kind === "priceLoss");

  const unitWord = sim.offerUnits > 1 ? (s.kind === "bundle" ? "paquetes" : "ventas de la promoción") : "unidades";
  const missing = !(num(p.price) > 0) || !(num(p.units) > 0);
  const B = proj.before;
  const A = proj.after;

  return (
    <>
      <Title title="Simulador: ¿qué pasa si cambio mi oferta?" sub="Cada cifra es un escenario hipotético basado en tus registros. No es una predicción de ventas." />
      <ViewBar d={d} update={update} />

      {missing && (
        <Notice tone="warn" title="Faltan datos del producto">
          Captura precio, costo y unidades en <button className="link" onClick={() => go("products")}>Productos y costos</button>.
        </Notice>
      )}

      <div className="cols">
        <Card title="1. Elige producto y estrategia">
          <Select label="Producto" value={p.id} onChange={setSelId} options={d.products.map((x) => ({ value: x.id, label: x.name }))} />
          <Select label="Estrategia" value={s.kind} onChange={set("kind")} options={opts(Object.entries(STRATEGIES))} />
          <div className="facts">
            <span>
              Precio <b className="amount neutral">{money(p.price)}</b>
            </span>
            <span>
              Costo <b className="amount neutral">{money(p.cost)}</b>
            </span>
            <span>
              Vendes <b>{fmtQty(p.units)}</b> {SPANS[p.unitsSpan ?? "month"].per}
              {(p.unitsSpan ?? "month") !== d.view && <> (≈ {fmtQty(num(p.units) * f)} {per})</>}
            </span>
          </div>

          {s.kind === "discount" && <Field label="Descuento" value={s.discount} onChange={set("discount")} min={0} max={100} suffix="%" />}
          {s.kind === "price" && (
            <>
              <Field label="Cambio de precio" value={s.priceChange} onChange={set("priceChange")} suffix="%" help="Usa negativo para bajar el precio (ej. -10)." />
              <Field label="Cambio que supones en unidades vendidas" value={s.volumeChange} onChange={set("volumeChange")} suffix="%" help="Supuesto tuyo, no pronóstico. Si subes el precio, normalmente pierdes algo de ventas." />
            </>
          )}
          {s.kind === "cost" && <Field label="¿Cuánto bajaría tu costo por unidad?" value={s.costCut} onChange={set("costCut")} min={0} max={100} suffix="%" help="Otro proveedor, comprar por volumen, menos merma, otro empaque." />}
          {s.kind === "volume" && <Field label="Cambio que supones en unidades vendidas" value={s.volumeChange} onChange={set("volumeChange")} suffix="%" help="Ej. 10 si atraes 10 % más clientes con mejor visibilidad o atención." />}
          {s.kind === "bundle" && (
            <>
              <Field label="Piezas dentro del paquete" value={s.bundleCount} onChange={set("bundleCount")} min={1} step={1} />
              <Field label="Precio total del paquete" value={s.bundlePrice === "" ? Math.round(bundlePrice * 100) / 100 : s.bundlePrice} onChange={set("bundlePrice")} min={0} />
            </>
          )}
          {s.kind === "free" && <Field label="Piezas de regalo por cada compra" value={s.freeCount} onChange={set("freeCount")} min={0} step={1} />}
          <p className="note">Se usa el costo registrado y el tratamiento de IVA del negocio. Si el costo está incompleto, el resultado también.</p>
        </Card>

        <Card className="result" title={`2. Lo que pasa con «${p.name}» ${per}`}>
          <span className="tag">Escenario hipotético</span>
          <p className="big">
            <Amount value={sim.gross} neutral />
          </p>
          <small className="sub">Precio al cliente por {sim.offerUnits > 1 ? `promoción (${sim.offerUnits} piezas)` : "unidad"}</small>
          <div className="rows">
            <Line label="Ingreso sin IVA" value={sim.base} neutral />
            {d.taxMode !== "none" && <Line label="IVA (no es tuyo)" value={sim.tax} neutral />}
            <Line label={`Costo de lo que entregas (${sim.offerUnits} pz)`} value={-sim.costPerOffer} />
            <Line label="Te deja cada venta" value={sim.afterUnit} />
            <Line label={`Ventas consideradas ${per} (${unitWord})`}>
              <b className="qty">{fmtQty(sim.qty * f)}</b>
            </Line>
            <Line label={`Contribución antes ${per}`} value={sim.beforeTotal * f} />
            <Line label={`Contribución después ${per}`} value={sim.afterTotal * f} />
            <Line label={`Diferencia ${per}`} value={sim.delta * f} signed strong />
          </div>
          <div className="explain">
            <p className="what">
              <b>¿Qué es contribución?</b> Lo que queda de la venta sin IVA después del costo de lo que entregas. Con eso pagas renta, luz y sueldos; lo que sobra es tu ganancia real.
            </p>
            <b className="req">
              {sim.requiredReason === "ok" && `Para quedar igual que antes necesitarías ${fmtQty(sim.required * f)} ${unitWord} ${per}${sim.offerUnits === 1 ? ` (hoy vendes ${fmtQty(num(p.units) * f)})` : ""}.`}
              {sim.requiredReason === "noMargin" && "Con esta oferta no ganas nada por venta: ningún volumen recupera la contribución."}
              {sim.requiredReason === "noPrevious" && "Antes de la estrategia ya no había contribución positiva: primero corrige el costo o el precio base."}
            </b>
            <p>{sim.desc}</p>
          </div>
          {sim.notEnoughUnits && <Notice tone="warn">Con las unidades que vendes no alcanza para formar ni una promoción. Revisa las piezas por paquete.</Notice>}
          {!sim.viable && <Notice tone="alert">Esta estrategia deja contribución cero o negativa en cada venta. No la apliques sin rediseñarla.</Notice>}
        </Card>
      </div>

      <Card title={`3. Así quedaría tu negocio ${per}`} className="proj-card">
        {!proj.hasRecords ? (
          <Notice tone="warn" title="Faltan tus registros">
            Para ver tu ganancia real y tu flujo de efectivo con esta estrategia, registra tus ventas y gastos en <button className="link" onClick={() => go("moves")}>Movimientos</button>.
          </Notice>
        ) : (
          <>
            <p>Parte de tus registros (ventas, costos y gastos) y les suma el cambio que provoca la estrategia en «{p.name}».</p>
            <div className="proj" role="table" aria-label={`Negocio ${per} antes y con la estrategia`}>
              <div className="proj-row head" role="row">
                <span role="columnheader">Concepto</span>
                <span role="columnheader">Hoy</span>
                <span role="columnheader">Con la estrategia</span>
              </div>
              {[
                ["Ventas", B.sales, A.sales, true],
                ["Costo de lo vendido", -B.cogs, -A.cogs],
                ["Gastos variables", -B.variable, -A.variable],
                ["Contribución", B.contribution, A.contribution],
                ["Gastos fijos y otros", -B.fixedOther, -A.fixedOther],
              ].map(([label, b, a, neutral]) => (
                <div className="proj-row" role="row" key={label}>
                  <span role="cell">{label}</span>
                  <Amount value={b} round neutral={neutral} />
                  <Amount value={a} round neutral={neutral} />
                </div>
              ))}
              <div className="proj-row key" role="row">
                <span role="cell">Ganancia real</span>
                <Amount value={B.result} round />
                <Amount value={A.result} round />
              </div>
              <div className="proj-row key" role="row">
                <span role="cell">Flujo de efectivo</span>
                <Amount value={B.cash} round />
                <Amount value={A.cash} round />
              </div>
            </div>
            <div className="proj-summary">
              <div>
                <small>Tu ganancia real {per} cambiaría</small>
                <Amount value={A.result - B.result} signed />
              </div>
              <div>
                <small>Tu flujo de efectivo {per} cambiaría</small>
                <Amount value={A.cash - B.cash} signed />
              </div>
            </div>
            {A.result < 0 && B.result >= 0 && <Notice tone="alert">Con esta estrategia tu negocio pasaría a perder dinero {per}.</Notice>}
            {A.cash < 0 && B.cash >= 0 && <Notice tone="alert">Con esta estrategia saldría más dinero del que entra {per}: podrías quedarte sin efectivo para pagar.</Notice>}
            <p className="note">Supone que las ventas de «{p.name}» ya están en tus registros, que cobras de contado y que repones lo vendido al mismo costo. Si das crédito o compras por adelantado, tu flujo real puede ser distinto.</p>
          </>
        )}
      </Card>

      <Card title={`Comparativo rápido ${per}: mismo porcentaje, distintas decisiones`}>
        <div className="cmp-head">
          <p>¿Qué te conviene más: subir precio, bajar costo o atraer clientes? Mira cuánto cambia tu ganancia con «{p.name}».</p>
          <Field label="Porcentaje a comparar" value={cmpPct} onChange={setCmpPct} min={1} max={50} suffix="%" />
        </div>
        <ul className="cmp">
          {cmp.map((c) => (
            <li key={c.kind} className={c.kind === best.kind && c.delta > 0 ? "best" : ""}>
              <span>
                <span className="cmp-label">{c.label}</span>
                {proj.hasRecords && (
                  <small>
                    Ganancia real {per}: <Amount value={c.resultAfter} round />
                  </small>
                )}
              </span>
              <Amount value={c.deltaView} signed />
            </li>
          ))}
        </ul>
        {costRow && lossRow && (
          <Notice tone="info" title="Lo que muestran estos números">
            {costRow.delta >= lossRow.delta
              ? `Bajar tu costo ${num(cmpPct)} % te deja ${money(costRow.deltaView)} más ${per}, sin arriesgar clientes. Subir el precio ${num(cmpPct)} % y perder ${num(cmpPct)} % de ventas te dejaría ${money(lossRow.deltaView)}.`
              : `Subir el precio solo conviene si de verdad no pierdes clientes. Si pierdes ${num(cmpPct)} % de ventas, el cambio sería de ${money(lossRow.deltaView)} ${per}; bajar costo te daría ${money(costRow.deltaView)} sin ese riesgo.`}
          </Notice>
        )}
        <p className="note">Los cambios en clientes son supuestos tuyos. Úsalos para comparar caminos, no como promesa de resultados.</p>
      </Card>
    </>
  );
}
