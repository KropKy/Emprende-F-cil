import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { blankProduct, productStats, newId, num, TAX_MODES, SPANS } from "../lib/calculations.js";
import { money, pct } from "../lib/format.js";
import { Title, Card, Field, Select, Amount, Notice, SpanPicker, opts } from "../components/ui.jsx";

export const RATE_OPTIONS = opts([
  [0.16, "16 % (general)"],
  [0.08, "8 % (región fronteriza)"],
  [0, "0 % (revisa si es tasa 0 o exento)"],
]);

export function priceLabel(taxMode) {
  if (taxMode === "included") return "Precio al cliente (con IVA incluido)";
  if (taxMode === "added") return "Precio antes de IVA";
  return "Precio al cliente";
}

export default function Products({ d, update, go, notify }) {
  const [selId, setSelId] = useState(d.products[0]?.id);
  const p = d.products.find((x) => x.id === selId) ?? d.products[0];
  const per = SPANS[d.view].per;
  const stats = productStats(d.products, d.taxMode, d.view, d.daysOpen);
  const parts = p.parts ?? [];
  const partsTotal = parts.reduce((s, x) => s + num(x.qty) * num(x.cost), 0);

  const patch = (changes) => update((v) => ({ products: v.products.map((x) => (x.id === p.id ? { ...x, ...changes } : x)) }));
  const setField = (k) => (val) => patch({ [k]: val });
  const setPart = (id, k, val) => patch({ parts: parts.map((x) => (x.id === id ? { ...x, [k]: val } : x)) });

  const add = () => {
    const np = blankProduct({ name: `Producto ${d.products.length + 1}` });
    update((v) => ({ products: [...v.products, np] }));
    setSelId(np.id);
  };
  const remove = () => {
    if (d.products.length < 2) return notify("Debe quedar al menos un producto.", "error");
    if (!confirm(`¿Eliminar «${p.name}»?`)) return;
    const rest = d.products.filter((x) => x.id !== p.id);
    update({ products: rest });
    setSelId(rest[0].id);
  };

  return (
    <>
      <Title title="Productos y costos" sub="Saber cuánto te cuesta cada producto es el primer paso para decidir su precio." />

      <Card>
        <div className="chips" role="tablist" aria-label="Productos">
          {d.products.map((x) => (
            <button key={x.id} role="tab" aria-selected={x.id === p.id} className={`chip ${x.id === p.id ? "on" : ""}`} onClick={() => setSelId(x.id)}>
              {x.name || "Sin nombre"}
            </button>
          ))}
          <button className="chip add" onClick={add}>
            <Plus size={16} aria-hidden="true" /> Agregar producto
          </button>
        </div>

        <div className="form">
          <Field label="Nombre" type="text" value={p.name} onChange={setField("name")} maxLength={80} />
          <Field label={priceLabel(d.taxMode)} value={p.price} onChange={setField("price")} min={0} />
          <Field label="Costo por unidad" value={p.cost} onChange={setField("cost")} min={0} help="Sin IVA. Usa la calculadora de abajo si no lo sabes." />
          <Field label={`Unidades que vendes ${SPANS[p.unitsSpan ?? "month"].per}`} value={p.units} onChange={setField("units")} min={0} help="Lo que vendes normalmente de este producto." />
          <Select label="Tasa de IVA de este producto" value={p.rate} onChange={(v) => patch({ rate: Number(v) })} options={RATE_OPTIONS} help={`Tratamiento general: ${TAX_MODES[d.taxMode]}. Se cambia en la sección IVA.`} />
        </div>
        <SpanPicker label="¿Esas unidades son de…?" value={p.unitsSpan ?? "month"} onChange={(v) => patch({ unitsSpan: v })} help="Elige el periodo que te sea más fácil de contar. La app lo convierte." name="units" />
        <div className="btn-row">
          <button className="btn danger" onClick={remove} disabled={d.products.length < 2}>
            <Trash2 size={16} aria-hidden="true" /> Eliminar producto
          </button>
          <button className="btn" onClick={() => go("sim")}>
            Simular con este producto
          </button>
        </div>
      </Card>

      <Card title={`¿Cuánto te cuesta «${p.name}»?`}>
        <p>Anota cada cosa que lleva una unidad: cantidad y costo de cada una. Incluye materia prima, empaque, mano de obra directa y merma.</p>
        <div className="parts-head" aria-hidden="true">
          <span>Componente</span>
          <span>Cantidad</span>
          <span>Costo c/u</span>
          <span>Subtotal</span>
          <span />
        </div>
        {parts.map((x) => (
          <div className="part" key={x.id}>
            <input aria-label="Componente" value={x.name} onChange={(e) => setPart(x.id, "name", e.target.value)} />
            <label className="pl">
              <span>Cantidad</span>
              <input type="number" inputMode="decimal" min={0} step="any" value={x.qty} onChange={(e) => setPart(x.id, "qty", e.target.value)} />
            </label>
            <label className="pl">
              <span>Costo c/u</span>
              <input type="number" inputMode="decimal" min={0} step="any" value={x.cost} onChange={(e) => setPart(x.id, "cost", e.target.value)} />
            </label>
            <b className="amount neutral">{money(num(x.qty) * num(x.cost))}</b>
            <button className="icon-btn danger" onClick={() => patch({ parts: parts.filter((z) => z.id !== x.id) })} aria-label={`Quitar ${x.name}`}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <div className="btn-row">
          <button className="btn" onClick={() => patch({ parts: [...parts, { id: newId(), name: "Componente", qty: 1, cost: 0 }] })}>
            <Plus size={16} aria-hidden="true" /> Componente
          </button>
          <button className="btn primary" onClick={() => (patch({ cost: Math.round(partsTotal * 100) / 100 }), notify(`Costo actualizado a ${money(partsTotal)}.`))} disabled={!parts.length}>
            Usar este costo ({money(partsTotal)})
          </button>
        </div>
        <p className="note">No repartas aquí la renta ni la luz: esos son gastos fijos y se cubren con la contribución de todas tus ventas.</p>
      </Card>

      <Card title={`¿Qué producto te deja más? (${per})`}>
        <div className="table-wrap">
          <table className="stack">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio sin IVA</th>
                <th>Costo</th>
                <th>Te deja por pieza</th>
                <th>Margen</th>
                <th>Aporte {per}</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.id}>
                  <td data-label="Producto">{s.name}</td>
                  <td data-label="Precio sin IVA">
                    <Amount value={s.base} neutral />
                  </td>
                  <td data-label="Costo">
                    <Amount value={num(s.cost)} neutral />
                  </td>
                  <td data-label="Te deja por pieza">
                    <Amount value={s.unitContribution} />
                  </td>
                  <td data-label="Margen">
                    <span className={`amount ${s.marginPct > 0 ? "pos" : s.marginPct < 0 ? "neg" : "zero"}`}>{pct(s.marginPct, 0)}</span>
                  </td>
                  <td data-label={`Aporte ${per}`}>
                    <Amount value={s.totalContribution} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {stats.some((s) => num(s.price) > 0 && !s.coversCost) && (
          <Notice tone="alert" title="Hay productos que no cubren su costo">
            Pierdes dinero en cada pieza. Revisa primero el costo; si aun así no alcanza, ese precio sí necesita ajuste o el producto debe rediseñarse.
          </Notice>
        )}
        <p className="note">El margen es lo que te queda de cada peso de venta después del costo directo. El producto con más aporte merece que cuides su costo y que nunca te falte.</p>
      </Card>
    </>
  );
}
