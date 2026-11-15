import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { MOVE_TYPES, SPANS, defaultSpan, spanFactor, filterByPeriod, cashOf, metrics, newId, today, num } from "../lib/calculations.js";
import { money } from "../lib/format.js";
import { Title, Card, Field, Select, Amount, ViewBar, Notice, SpanPicker } from "../components/ui.jsx";

const SPAN_HELP = {
  day: "Ej.: lo que vendiste hoy, el costo de lo que vendiste hoy.",
  week: "Ej.: lo que compras de bolsas o insumos cada semana, el sueldo semanal.",
  month: "Ej.: la renta, la luz, el internet, una cuota mensual.",
};

const INCOME = new Set(["sale", "otherIncome", "capital", "loan"]);

const typeGroups = Object.entries(MOVE_TYPES).reduce((acc, [value, t]) => {
  (acc[t.group] ||= []).push({ value, label: t.label });
  return acc;
}, {});

const emptyForm = () => ({ id: null, date: today(), type: "sale", span: defaultSpan("sale"), spanTouched: false, description: "", amount: "", full: true, cash: "" });

export default function Moves({ d, update, notify }) {
  const [form, setForm] = useState(null);
  const per = SPANS[d.view].per;
  const list = [...filterByPeriod(d.moves, d.period)].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const m = metrics(d, d.period, d.view);
  const type = form ? MOVE_TYPES[form.type] : null;

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setType = (t) => setForm((f) => ({ ...f, type: t, span: f.spanTouched ? f.span : defaultSpan(t) }));
  const setSpan = (sp) => setForm((f) => ({ ...f, span: sp, spanTouched: true }));

  const edit = (mv) =>
    setForm({ id: mv.id, date: mv.date, type: mv.type, span: mv.span, spanTouched: true, description: mv.description, amount: String(mv.amount), full: mv.cash === null, cash: mv.cash === null ? "" : String(mv.cash) });

  const submit = (e) => {
    e.preventDefault();
    const amount = num(form.amount);
    if (!form.description.trim()) return notify("Escribe una descripción breve.", "error");
    if (!(amount > 0)) return notify("El importe debe ser mayor que cero.", "error");
    if (!form.full && type.cash && num(form.cash) > amount) return notify("Lo cobrado o pagado no puede ser mayor que el importe.", "error");
    const mv = {
      id: form.id ?? newId(),
      date: form.date || today(),
      type: form.type,
      span: form.span,
      description: form.description.trim(),
      amount,
      cash: !type.cash || form.full ? null : Math.max(0, num(form.cash)),
    };
    update((v) => ({ moves: form.id ? v.moves.map((x) => (x.id === form.id ? mv : x)) : [mv, ...v.moves] }));
    notify(form.id ? "Movimiento actualizado." : "Movimiento agregado.");
    setForm(null);
  };

  const remove = (mv) => {
    if (!confirm(`¿Eliminar «${mv.description}»?`)) return;
    update((v) => ({ moves: v.moves.filter((x) => x.id !== mv.id) }));
    notify("Movimiento eliminado.");
  };

  return (
    <>
      <Title title="Movimientos del negocio" sub="Anota cada importe y di si es de un día, una semana o un mes. La app los junta en la vista que elijas.">
      </Title>
      <ViewBar d={d} update={update} />

      <Card>
        {!form && (
          <button className="btn primary" onClick={() => setForm(emptyForm())}>
            <Plus size={18} aria-hidden="true" /> Nuevo movimiento
          </button>
        )}

        {form && (
          <form className="move-form" onSubmit={submit}>
            <h2>{form.id ? "Editar movimiento" : "Nuevo movimiento"}</h2>
            <div className="form">
              <Field label="Fecha" type="date" value={form.date} onChange={set("date")} />
              <Select label="¿Qué fue?" value={form.type} onChange={setType} groups={typeGroups} help={type.hint} />
              <Field label="Descripción" type="text" value={form.description} onChange={set("description")} placeholder="Ej. Ventas de hoy" maxLength={200} />
              <Field label="Importe" value={form.amount} onChange={set("amount")} min={0} placeholder="0.00" />
            </div>
            <SpanPicker label="¿Este importe es de…?" value={form.span} onChange={setSpan} help={SPAN_HELP[form.span]} name="form" />
            {num(form.amount) > 0 && form.span !== d.view && (
              <p className="equiv">
                {money(num(form.amount))} {SPANS[form.span].badge.toLowerCase()} equivale a <b>{money(num(form.amount) * spanFactor(form.span, d.view, d.daysOpen))} {per}</b> (abres {d.daysOpen} días a la semana).
              </p>
            )}
            {type.cash ? (
              <div className="cash-box">
                <label className="check">
                  <input type="checkbox" checked={form.full} onChange={(e) => set("full")(e.target.checked)} />
                  {type.cash === "in" ? "Ya cobré todo este importe" : "Ya pagué todo este importe"}
                </label>
                {!form.full && (
                  <Field
                    label={type.cash === "in" ? "¿Cuánto cobraste hasta hoy?" : "¿Cuánto pagaste hasta hoy?"}
                    value={form.cash}
                    onChange={set("cash")}
                    min={0}
                    help="El resto queda como venta a crédito o deuda pendiente."
                  />
                )}
              </div>
            ) : (
              <Notice tone="info">Este movimiento no mueve dinero: solo cuenta para saber cuánto ganaste.</Notice>
            )}
            <div className="btn-row">
              <button className="btn primary" type="submit">
                {form.id ? "Guardar cambios" : "Agregar"}
              </button>
              <button className="btn" type="button" onClick={() => setForm(null)}>
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="move-summary">
          <span>{list.length} movimientos</span>
          <span>
            Ganancia real {per}: <Amount value={m.result} />
          </span>
          <span>
            Flujo {per}: <Amount value={m.cash} />
          </span>
        </div>

        {list.length === 0 ? (
          <p className="empty">No hay movimientos en este periodo.</p>
        ) : (
          <ul className="move-list">
            {list.map((mv) => {
              const t = MOVE_TYPES[mv.type];
              const sign = INCOME.has(mv.type) ? 1 : -1;
              const cash = cashOf(mv);
              return (
                <li key={mv.id}>
                  <div className="mv-main">
                    <span className="mv-type">
                      {t.label} · <span className={`span-badge ${mv.span}`}>{SPANS[mv.span].badge}</span>
                    </span>
                    <b>{mv.description}</b>
                    <small>{mv.date}</small>
                  </div>
                  <div className="mv-amounts">
                    <Amount value={sign * mv.amount} />
                    <small>
                      {t.cash ? (
                        <>
                          Efectivo: <Amount value={(t.cash === "in" ? 1 : -1) * cash} />
                          {cash < mv.amount && <em> (pendiente {(mv.amount - cash).toLocaleString("es-MX", { style: "currency", currency: "MXN" })})</em>}
                        </>
                      ) : (
                        "No mueve efectivo"
                      )}
                    </small>
                    {mv.span !== d.view && (
                      <small className="equiv-line">
                        ≈ {money(mv.amount * spanFactor(mv.span, d.view, d.daysOpen))} {per}
                      </small>
                    )}
                  </div>
                  <div className="mv-actions">
                    <button className="icon-btn" onClick={() => edit(mv)} aria-label={`Editar ${mv.description}`}>
                      <Pencil size={17} />
                    </button>
                    <button className="icon-btn danger" onClick={() => remove(mv)} aria-label={`Eliminar ${mv.description}`}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <p className="note">Los totales usan el promedio de tus registros: si anotaste ventas de 3 días, se toma la venta promedio de un día y se convierte a la vista elegida. Comprar mercancía saca dinero, pero se vuelve «costo de lo vendido» hasta que vendes. Registra cada importe una sola vez en el tipo que le corresponde.</p>
      </Card>
    </>
  );
}
