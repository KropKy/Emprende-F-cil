import { metrics, SPANS } from "../lib/calculations.js";
import { money, pct } from "../lib/format.js";
import { Title, Card, Stat, Line, Amount, Field, ViewBar, Notice } from "../components/ui.jsx";

export default function Home({ d, update, go }) {
  const m = metrics(d, d.period, d.view);
  const per = SPANS[m.view].per;

  return (
    <>
      <Title title="Entiende cómo va tu negocio" sub="Ventas, ganancia y dinero en caja no son lo mismo. Aquí los ves por separado." />
      <ViewBar d={d} update={update} />

      <Card className="banner">
        <div className="form">
          <Field label="Nombre del negocio" type="text" value={d.business} onChange={(v) => update({ business: v })} maxLength={80} />
          <Field
            label="¿Cuántos días a la semana abres?"
            value={d.daysOpen}
            onChange={(v) => update({ daysOpen: v === "" ? "" : Math.min(7, Math.max(1, Math.round(Number(v)) || 1)) })}
            onBlur={() => d.daysOpen === "" && update({ daysOpen: 6 })}
            min={1}
            max={7}
            step={1}
            help="Sirve para convertir tus registros: lo de un día a una semana o a un mes."
          />
        </div>
        <p>Si ves datos de ejemplo, cámbialos por tus cifras reales en «Movimientos». En cada registro indicas si el importe es de un día, una semana o un mes.</p>
      </Card>

      <div className="stats">
        <Stat label={`Ventas netas ${per}`} value={m.netSales} hint="Lo que vendes menos devoluciones." />
        <Stat label={`Contribución ${per}`} value={m.contribution} hint={m.netSales > 0 ? `Te queda ${pct(m.rate * 100, 0)} de cada venta para cubrir gastos fijos.` : "Lo que queda después de costos directos."} />
        <Stat label={`Ganancia real ${per}`} value={m.result} hint={m.result >= 0 ? "Lo que queda después de todos los gastos." : "Estás perdiendo dinero con la operación."} />
        <Stat label={`Flujo de efectivo ${per}`} value={m.cash} hint="Dinero que entra menos el que sale." />
      </div>

      <div className="cols">
        <Card title={`¿Qué queda de tus ventas ${per}?`}>
          <Line label="Ventas netas" value={m.netSales} signed />
          <Line label="Costo de lo vendido" value={-m.cogs} />
          <Line label="Gastos variables" value={-m.variable} />
          <Line label="= Contribución" value={m.contribution} strong />
          <Line label="Gastos fijos" value={-m.fixed} />
          <Line label="Otros gastos" value={-m.other} />
          <Line label="= Ganancia real" value={m.result} strong />
        </Card>

        <Card title="¿Cuánto necesitas vender para no perder?">
          <p className="big">{m.breakEven === null ? <span className="amount neutral">No se puede calcular</span> : <Amount value={m.breakEven} neutral />}</p>
          <p>
            {m.breakEven === null
              ? "Necesitas ventas con contribución positiva para calcularlo."
              : `Necesitas vender alrededor de ${money(m.breakEven)} ${per} para quedar en cero. Supone que tus márgenes no cambian. No es una meta de ganancia.`}
          </p>
          {m.breakEven !== null && m.netSales > 0 && (
            <Notice tone={m.netSales >= m.breakEven ? "ok" : "warn"}>
              {m.netSales >= m.breakEven ? `Vas ${money(m.netSales - m.breakEven)} ${per} por encima de ese punto.` : `Te faltan ${money(m.breakEven - m.netSales)} ${per} en ventas para llegar a ese punto.`}
            </Notice>
          )}
        </Card>
      </div>

      <Card title={`Ganancia no es lo mismo que dinero en caja (${per})`}>
        <div className="cols tight">
          <div>
            <Line label="Ganancia real" value={m.result} />
            <Line label="Dinero que entra" value={m.cashIn} />
            <Line label="Dinero que sale" value={-m.cashOut} />
            <Line label="= Flujo de efectivo" value={m.cash} strong />
          </div>
          <div className="explain">
            <p>Un préstamo o una aportación tuya meten dinero, pero no son ventas ni ganancia. Comprar mercancía saca dinero, pero se vuelve costo hasta que la vendes.</p>
            {m.financing > 0 && <p>Entran {money(m.financing)} {per} por préstamos o aportaciones.</p>}
            {m.ownerDraw > 0 && <p>Retiras {money(m.ownerDraw)} {per} para gastos personales. Ese dinero sale del negocio aunque no sea gasto.</p>}
          </div>
        </div>
      </Card>

      <Card title="Antes de subir precios" className="cta">
        <p>Cuando las ventas bajan, subir el precio parece la salida rápida. Muchas veces empeora las cosas: se van los clientes que cuidan su dinero. Primero revisa por qué bajaron y qué pasa con tus costos.</p>
        <div className="btn-row">
          <button className="btn primary" onClick={() => go("diag")}>
            Hacer el diagnóstico
          </button>
          <button className="btn" onClick={() => go("sim")}>
            Comparar estrategias
          </button>
        </div>
      </Card>
    </>
  );
}
