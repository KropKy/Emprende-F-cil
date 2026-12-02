import { metrics, SPANS } from "../lib/calculations.js";
import { money } from "../lib/format.js";
import { Title, Card, Stat, Line, Amount, Field, ViewBar, Notice } from "../components/ui.jsx";

/** Frase sencilla para cada razón por la que la ganancia y el dinero en caja no coinciden. */
const REASONS = {
  uncollected: "Ventas que todavía no te pagan (vendiste a crédito)",
  refundsPending: "Devoluciones que aún no regresas",
  otherIncome: "Otros ingresos que entraron (no son venta)",
  unpaidMerch: "Mercancía vendida que no pagaste en este periodo",
  purchases: "Mercancía que compraste para almacenar",
  unpaidExpenses: "Gastos que todavía debes",
  financing: "Préstamos y aportaciones (entra dinero, pero no es ganancia)",
  asset: "Equipo que compraste (sale dinero, pero dura años)",
  loanPayment: "Pagos de préstamos",
  taxPaid: "Impuestos pagados",
  ownerDraw: "Dinero que sacaste para ti o tu casa",
};

const Head = ({ children }) => <div className="line-head">{children}</div>;

export default function Home({ d, update, go }) {
  const m = metrics(d, d.period, d.view);
  const per = SPANS[m.view].per;
  const L = m.cashLines;
  const totalCosts = m.cogs + m.variable + m.fixed + m.other;
  const show = (v) => Math.abs(v) > 0.005;

  return (
    <>
      <Title title="Entiende cómo va tu negocio" sub="Dos preguntas distintas: ¿gané o perdí? y ¿cuánto dinero me quedó? Aquí ves las dos por separado." />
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

      <div className="stats three">
        <Stat label={`Lo que vendiste ${per}`} value={m.netSales} neutral hint="Ventas menos devoluciones." />
        <Stat label={`¿Gané o perdí? ${per}`} value={m.result} hint={m.result >= 0 ? "Ganancia real: lo que queda después de todos los gastos." : "Pérdida: tus gastos superan lo que te deja vender."} />
        <Stat label={`¿Cuánto dinero me quedó? ${per}`} value={m.cash} hint="Flujo de efectivo: lo que entró a tu caja menos lo que salió." />
      </div>

      <div className="cols">
        <Card title={`1. ¿Gané o perdí? (${per})`} className="statement">
          <p className="intro">Compara lo que vendiste contra todo lo que te costó vender y operar, ya lo hayas pagado o no.</p>
          <Line label="Lo que vendiste" value={m.netSales} signed />
          <Head>Costos que suben o bajan según vendes (costos variables)</Head>
          <Line label="Mercancía vendida" value={-m.cogs} />
          <Line label="Otros gastos variables (bolsas, comisiones, envíos)" value={-m.variable} />
          <Line label="= Te queda para pagar tus gastos fijos" value={m.contribution} strong />
          <Head>Gastos que pagas vendas o no (gastos fijos)</Head>
          <Line label="Renta, luz, sueldos, internet…" value={-m.fixed} />
          <Line label="Otros gastos" value={-m.other} />
          <Line label="= Ganancia real" value={m.result} strong />
          <p className="note">
            Tus gastos totales {per} son {money(totalCosts)}: {money(m.cogs + m.variable)} variables y {money(m.fixed + m.other)} fijos y otros.
          </p>
        </Card>

        <Card title={`2. ¿Cuánto dinero me quedó? (${per})`} className="statement">
          <p className="intro">Solo cuenta el dinero que de verdad entró a tu caja o salió de ella.</p>
          <Head>Entró</Head>
          <Line label="Ventas que te pagaron" value={L.salesIn} signed />
          {show(L.otherIn) && <Line label="Otros ingresos" value={L.otherIn} signed />}
          {show(L.financingIn) && <Line label="Préstamos y aportaciones" value={L.financingIn} signed />}
          <Head>Salió</Head>
          <Line label="Mercancía que pagaste" value={-L.merchOut} />
          <Line label="Gastos variables pagados" value={-L.variableOut} />
          <Line label="Gastos fijos pagados" value={-L.fixedOut} />
          <Line label="Otros gastos pagados" value={-L.otherOut} />
          {show(L.refundOut) && <Line label="Devoluciones a clientes" value={-L.refundOut} />}
          {show(L.assetOut) && <Line label="Compra de equipo" value={-L.assetOut} />}
          {show(L.loanPaymentOut) && <Line label="Pagos de préstamos" value={-L.loanPaymentOut} />}
          {show(L.taxOut) && <Line label="Impuestos pagados" value={-L.taxOut} />}
          {show(L.drawOut) && <Line label="Dinero que sacaste para ti" value={-L.drawOut} />}
          <Line label="= Dinero que te quedó (flujo de efectivo)" value={m.cash} strong />
        </Card>
      </div>

      <Card title="3. ¿Por qué no son iguales?" className="reconcile">
        {m.reconcile.length === 0 ? (
          <Notice tone="ok">Tu ganancia y tu dinero en caja son iguales porque cobraste todo lo que vendiste y pagaste todo lo que gastaste en el mismo periodo.</Notice>
        ) : (
          <>
            <p className="intro">Ganar no siempre significa tener el dinero en la mano. Esto explica la diferencia:</p>
            <Line label="Ganancia real" value={m.result} strong />
            {m.reconcile.map((x) => (
              <Line key={x.key} label={REASONS[x.key]} value={x.amount} signed />
            ))}
            <Line label="= Dinero que te quedó" value={m.cash} strong />
          </>
        )}
        {m.result > 0 && m.cash < 0 && <Notice tone="warn" title="Ganas, pero te falta dinero">Tu negocio sí deja ganancia, pero está saliendo más dinero del que entra. Revisa ventas a crédito, compras grandes y retiros personales.</Notice>}
        {m.result < 0 && m.cash > 0 && <Notice tone="warn" title="Tienes dinero, pero estás perdiendo">El dinero en caja viene de algo que no es ganancia (préstamos, aportaciones o pagos pendientes). Si nada cambia, se va a acabar.</Notice>}
        {m.doubleMerch && (
          <Notice tone="alert" title="Revisa tu mercancía: podría contarse dos veces">
            Registraste compras de mercancía y también marcaste mercancía vendida como pagada. Si es la misma mercancía, en <button className="link" onClick={() => go("moves")}>Movimientos</button> marca la mercancía vendida como «no la pagué en este periodo».
          </Notice>
        )}
      </Card>

      <Card title="¿Cuánto necesitas vender para no perder?">
        <p className="big">{m.breakEven === null ? <span className="amount neutral">No se puede calcular</span> : <Amount value={m.breakEven} neutral />}</p>
        <p>
          {m.breakEven === null
            ? "Necesitas ventas que dejen algo después de los costos variables para calcularlo."
            : `Necesitas vender alrededor de ${money(m.breakEven)} ${per} para quedar en cero. Supone que lo que te deja cada venta no cambia. No es una meta de ganancia.`}
        </p>
        {m.breakEven !== null && m.netSales > 0 && (
          <Notice tone={m.netSales >= m.breakEven ? "ok" : "warn"}>
            {m.netSales >= m.breakEven ? `Vas ${money(m.netSales - m.breakEven)} ${per} por encima de ese punto.` : `Te faltan ${money(m.breakEven - m.netSales)} ${per} en ventas para llegar a ese punto.`}
          </Notice>
        )}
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
