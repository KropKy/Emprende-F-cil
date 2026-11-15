import { AlertOctagon, AlertTriangle, Lightbulb, CheckCircle2, ShieldCheck } from "lucide-react";
import { diagnose, salesDrivers } from "../lib/calculations.js";
import { pct } from "../lib/format.js";
import { Title, Card, Field, Select, Line, ViewBar, opts } from "../components/ui.jsx";

const ICONS = { alert: AlertOctagon, warn: AlertTriangle, tip: Lightbulb, ok: CheckCircle2, rule: ShieldCheck };

export default function Diagnosis({ d, update, go }) {
  const g = d.diagnostic;
  const set = (k) => (v) => update((x) => ({ diagnostic: { ...x.diagnostic, [k]: v } }));
  const list = diagnose(d, d.period, d.view);
  const drv = salesDrivers(g);

  return (
    <>
      <Title title="Diagnóstico antes de cambiar precios" sub="Responde con lo que sabes. Si no sabes algo, elige «No lo sé»: también es información.">
      </Title>
      <ViewBar d={d} update={update} />

      <div className="cols">
        <Card title="1. Cuéntanos qué está pasando">
          <Select label="¿Cómo van tus ventas comparadas con antes?" value={g.trend} onChange={set("trend")} options={opts([["stable", "Más o menos igual"], ["down", "Han bajado"], ["up", "Han subido"], ["unknown", "No lo sé"]])} />
          {g.trend === "down" && (
            <Select
              label="¿Por qué crees que bajaron?"
              value={g.belief}
              onChange={set("belief")}
              options={opts([["noMoney", "La gente no tiene dinero / no sale a gastar"], ["competition", "Hay más competencia"], ["season", "Es temporada baja"], ["unknown", "No lo sé"]])}
            />
          )}
          <Select label="¿Qué pasó con tus costos?" value={g.costs} onChange={set("costs")} options={opts([["up", "Subieron"], ["stable", "Están igual"], ["down", "Bajaron"], ["unknown", "No lo sé"]])} />
          <Select label="Tu precio comparado con la competencia" value={g.competitor} onChange={set("competitor")} options={opts([["lower", "Más bajo"], ["similar", "Parecido"], ["higher", "Más alto"], ["unknown", "No lo sé"]])} />
          <Select
            label="¿Qué tanto les importa el precio a tus clientes?"
            value={g.sensitivity}
            onChange={set("sensitivity")}
            options={opts([["high", "Mucho: comparan y se van si sube"], ["medium", "Algo"], ["low", "Poco: vienen por otras razones"], ["unknown", "No lo he observado"]])}
          />
        </Card>

        <Card title="2. ¿Bajaron los clientes o lo que gasta cada uno?">
          <p>Tus ventas = número de clientes × lo que gasta cada uno en promedio. Anota los dos datos de un periodo anterior y del actual, del mismo tamaño: un día contra otro día parecido, una semana contra otra o un mes contra otro.</p>
          <div className="form compact">
            <Field label="Clientes antes" value={g.prevCustomers} onChange={set("prevCustomers")} min={0} step={1} />
            <Field label="Gasto promedio antes" value={g.prevTicket} onChange={set("prevTicket")} min={0} />
            <Field label="Clientes ahora" value={g.currCustomers} onChange={set("currCustomers")} min={0} step={1} />
            <Field label="Gasto promedio ahora" value={g.currTicket} onChange={set("currTicket")} min={0} />
          </div>
          {drv.cause === "insufficient" ? (
            <p className="note">Si no los tienes, cuenta los tickets o notas de venta de cada periodo y divide lo vendido entre ese número.</p>
          ) : (
            <div className="rows">
              <Line label="Ventas antes" value={drv.prevSales} neutral />
              <Line label="Ventas ahora" value={drv.currSales} neutral />
              <Line label={`Por cambio en clientes (${pct(drv.customersChangePct, 0)})`} value={drv.customerEffect} signed />
              <Line label={`Por cambio en gasto promedio (${pct(drv.ticketChangePct, 0)})`} value={drv.ticketEffect} signed />
              <Line label="Diferencia total" value={drv.currSales - drv.prevSales} signed strong />
            </div>
          )}
        </Card>
      </div>

      <h2 className="section">Qué conviene revisar, en este orden</h2>
      <div className="dx-list">
        {list.map((x, i) => {
          const Icon = ICONS[x.tone] ?? Lightbulb;
          return (
            <article key={i} className={`dx ${x.tone}`}>
              <Icon size={22} aria-hidden="true" />
              <div>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            </article>
          );
        })}
      </div>

      <Card title="Secuencia para decidir">
        <ol className="steps">
          <li>Revisa costos, proveedores, desperdicio y gastos.</li>
          <li>Separa si bajaron los clientes o lo que gasta cada uno.</li>
          <li>Identifica qué productos te dejan más y cuídalos.</li>
          <li>Prueba paquetes, complementos o promociones selectivas, siempre simuladas.</li>
          <li>Mejora lo que te distingue: atención, calidad, rapidez, presentación.</li>
          <li>Si después de todo el precio debe cambiar, simúlalo con pérdida de clientes y pruébalo poco a poco.</li>
        </ol>
        <p className="note">No es una regla rígida: si un precio no cubre su costo, ajustarlo es necesario. La decisión debe cuidar el negocio y a tus clientes.</p>
        <div className="btn-row">
          <button className="btn primary" onClick={() => go("sim")}>
            Ir al simulador
          </button>
          <button className="btn" onClick={() => go("products")}>
            Revisar costos de productos
          </button>
        </div>
      </Card>
    </>
  );
}

