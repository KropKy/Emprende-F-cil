import { useState } from "react";
import { taxSplit, TAX_MODES } from "../lib/calculations.js";
import { Title, Card, Field, Select, Line, Notice, opts } from "../components/ui.jsx";
import { RATE_OPTIONS } from "./Products.jsx";

export default function Tax({ d, update }) {
  const [amount, setAmount] = useState(116);
  const [dir, setDir] = useState("included");
  const [rate, setRate] = useState(0.16);
  const x = taxSplit(amount, dir, rate);

  return (
    <>
      <Title title="IVA: explicación de referencia" sub="No es una determinación fiscal. La tasa depende de lo que vendes y de dónde lo vendes. Confírmalo con tu contador." />

      <div className="cols">
        <Card title="¿Cómo manejas el IVA en tus precios?">
          <Select label="Tratamiento para todo el negocio" value={d.taxMode} onChange={(v) => update({ taxMode: v })} options={opts(Object.entries(TAX_MODES))} />
          <p>Este ajuste lo usan el resumen de productos y el simulador. La tasa de cada producto se elige en «Productos y costos».</p>
          <Notice tone="warn">Tasa 0 % no es lo mismo que exento. No todos los productos y servicios tienen el mismo tratamiento.</Notice>
        </Card>

        <Card title="Calculadora rápida">
          <Field label="Importe" value={amount} onChange={setAmount} min={0} />
          <Select label="Ese importe es…" value={dir} onChange={setDir} options={opts([["included", "Total con IVA incluido"], ["added", "Precio antes de IVA"], ["none", "Sin IVA"]])} />
          <Select label="Tasa" value={rate} onChange={(v) => setRate(Number(v))} options={RATE_OPTIONS} />
          <div className="rows">
            <Line label="Base sin IVA (lo que es tuyo)" value={x.base} neutral />
            <Line label="IVA (lo cobras para el SAT)" value={x.tax} neutral />
            <Line label="Total que paga el cliente" value={x.total} neutral strong />
          </div>
        </Card>
      </div>

      <Card title="Conceptos que no debes mezclar">
        <dl className="defs">
          <dt>IVA trasladado</dt>
          <dd>El que cobras a tu cliente, cuando corresponde. No es ingreso tuyo.</dd>
          <dt>IVA acreditable</dt>
          <dd>El que pagas en compras y gastos del negocio, y que podrías restar si cumples los requisitos.</dd>
          <dt>Impuesto causado</dt>
          <dd>La obligación que se determina conforme a la ley.</dd>
          <dt>Impuesto pagado</dt>
          <dd>El dinero que efectivamente sale de tu negocio para pagarlo.</dd>
        </dl>
        <p className="note">Esta aplicación no calcula ISR, retenciones, saldo a cargo, CFDI ni declaraciones.</p>
      </Card>
    </>
  );
}
