import { useId } from "react";
import { money, money0, toneOf, monthLabel } from "../lib/format.js";
import { SPANS, periodsOf, metrics } from "../lib/calculations.js";

export function Title({ title, sub, children }) {
  return (
    <div className="title">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="title-side">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "", title, ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

/** Importe con color por signo. neutral=true lo muestra sin color (precios, IVA). */
export function Amount({ value, neutral = false, signed = false, round = false, className = "" }) {
  const tone = neutral ? "neutral" : toneOf(value);
  const text = round ? money0(value) : money(value);
  const shown = signed && toneOf(value) === "pos" ? `+${text}` : text;
  return <span className={`amount ${tone} ${className}`}>{shown}</span>;
}

export function Line({ label, value, neutral, signed, strong, children }) {
  return (
    <div className={`line ${strong ? "strong" : ""}`}>
      <span>{label}</span>
      {children ?? <Amount value={value} neutral={neutral} signed={signed} />}
    </div>
  );
}

export function Stat({ label, value, hint, neutral }) {
  return (
    <article className="stat">
      <small>{label}</small>
      <Amount value={value} neutral={neutral} />
      {hint && <p>{hint}</p>}
    </article>
  );
}

export function Field({ label, value, onChange, type = "number", min, suffix, help, placeholder, step = "any", ...rest }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input
          id={id}
          type={type}
          inputMode={type === "number" ? "decimal" : undefined}
          min={min}
          step={type === "number" ? step : undefined}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
        {suffix && <i>{suffix}</i>}
      </div>
      {help && <small>{help}</small>}
    </div>
  );
}

export function Select({ label, value, onChange, options, groups, help }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {groups
          ? Object.entries(groups).map(([g, opts]) => (
              <optgroup key={g} label={g}>
                {opts.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ))
          : options.map((o) => (
              <option key={String(o.value)} value={o.value}>
                {o.label}
              </option>
            ))}
      </select>
      {help && <small>{help}</small>}
    </div>
  );
}

export function Notice({ tone = "info", title, children }) {
  return (
    <div className={`notice ${tone}`} role={tone === "alert" ? "alert" : undefined}>
      {title && <b>{title}</b>}
      <div>{children}</div>
    </div>
  );
}

/** Botones segmentados: Día | Semana | Mes. */
export function SpanPicker({ label, value, onChange, help, name }) {
  return (
    <fieldset className="field span-picker">
      <legend>{label}</legend>
      <div className="seg" role="radiogroup" aria-label={label}>
        {Object.entries(SPANS).map(([k, s]) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? "on" : ""} onClick={() => onChange(k)} data-span={name ? `${name}-${k}` : k}>
            {s.label}
          </button>
        ))}
      </div>
      {help && <small>{help}</small>}
    </fieldset>
  );
}

const basisText = (b) => {
  const parts = ["day", "week", "month"].filter((k) => b[k] > 0).map((k) => `${b[k]} ${b[k] === 1 ? SPANS[k].word : SPANS[k].plural}`);
  return parts.length ? parts.join(", ") : "sin registros";
};

/** Barra de vista: cómo quiere ver sus números (día, semana o mes) y qué registros usar. */
export function ViewBar({ d, update }) {
  const periods = periodsOf(d.moves);
  const m = metrics(d, d.period, d.view);
  return (
    <div className="viewbar">
      <div className="seg big-seg" role="radiogroup" aria-label="Ver mis números por">
        <span className="seg-label">Ver mis números por</span>
        {Object.entries(SPANS).map(([k, s]) => (
          <button key={k} type="button" role="radio" aria-checked={d.view === k} className={d.view === k ? "on" : ""} onClick={() => update({ view: k })} data-view={k}>
            {s.word.charAt(0).toUpperCase() + s.word.slice(1)}
          </button>
        ))}
      </div>
      <div className="viewbar-sub">
        <label>
          Registros:
          <select value={d.period} onChange={(e) => update({ period: e.target.value })} aria-label="Registros a usar">
            <option value="all">todos</option>
            {periods.map((p) => (
              <option key={p} value={p}>
                {monthLabel(p)}
              </option>
            ))}
          </select>
        </label>
        <span>
          Promedio de {basisText(m.basis)} · abres {d.daysOpen} {d.daysOpen === 1 ? "día" : "días"} a la semana
        </span>
      </div>
    </div>
  );
}

export const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));
