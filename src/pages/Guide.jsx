import { Title, Card } from "../components/ui.jsx";

export default function Guide({ go, reset }) {
  return (
    <>
      <Title title="Guía y límites" sub="La herramienta te ayuda a analizar. No sustituye la contabilidad ni la asesoría de un profesional." />

      <Card title="Cómo usarla en 5 pasos">
        <ol className="steps">
          <li>
            En <button className="link" onClick={() => go("moves")}>Movimientos</button>, registra ventas, costos y gastos. En cada uno indica si el importe es de un día, una semana o un mes.
          </li>
          <li>
            En <button className="link" onClick={() => go("products")}>Productos y costos</button>, calcula cuánto te cuesta cada producto.
          </li>
          <li>
            Revisa el <button className="link" onClick={() => go("home")}>Resumen</button>: ganancia y dinero en caja por separado.
          </li>
          <li>
            Responde el <button className="link" onClick={() => go("diag")}>Diagnóstico</button> si tus ventas bajaron o tus costos subieron.
          </li>
          <li>
            Compara caminos en el <button className="link" onClick={() => go("sim")}>Simulador</button> antes de decidir.
          </li>
        </ol>
      </Card>

      <Card title="Día, semana o mes: cómo se juntan tus registros">
        <ul className="plain">
          <li>Arriba de cada sección eliges cómo quieres ver tus números: por día, por semana o por mes.</li>
          <li>Cada registro dice de qué periodo es. La venta de hoy es «de un día»; la renta es «de un mes».</li>
          <li>Para convertir, la app usa los días que abres a la semana y 52 semanas al año (un mes ≈ 4.33 semanas).</li>
          <li>Si registraste varios días, se toma el promedio de un día. Lo mismo con semanas y meses.</li>
          <li>Ejemplo: abres 6 días. Vendes $1,200 al día y pagas $6,500 de renta al mes. Al mes vendes ≈ $31,200; por día, la renta equivale a ≈ $250.</li>
        </ul>
      </Card>

      <Card title="Palabras clave, en sencillo">
        <dl className="defs">
          <dt>Ventas netas</dt>
          <dd>Lo que vendiste menos las devoluciones.</dd>
          <dt>Mercancía vendida (costo de ventas)</dt>
          <dd>Lo que te costaron los productos que sí vendiste.</dd>
          <dt>Costos variables</dt>
          <dd>Los que suben o bajan según vendes: la mercancía vendida y otros gastos como bolsas, comisiones o envíos.</dd>
          <dt>Gastos fijos</dt>
          <dd>Los que pagas vendas o no: renta, luz, sueldos, internet.</dd>
          <dt>Gastos totales</dt>
          <dd>Costos variables más gastos fijos.</dd>
          <dt>Contribución</dt>
          <dd>Ventas menos costos variables. Es lo que te queda para pagar tus gastos fijos; si sobra, ganas.</dd>
          <dt>Ganancia real</dt>
          <dd>Ventas menos gastos totales. Responde «¿gané o perdí?», aunque algo esté pendiente de cobro o de pago. Es una estimación, no la utilidad fiscal.</dd>
          <dt>Punto de equilibrio</dt>
          <dd>Lo que necesitas vender para no ganar ni perder.</dd>
          <dt>Flujo de efectivo</dt>
          <dd>Dinero que de verdad entró a tu caja menos el que de verdad salió. Responde «¿cuánto dinero me quedó?». Si vendes a crédito, debes gastos, pides prestado o sacas dinero para ti, no será igual a tu ganancia.</dd>
          <dt>Ticket o gasto promedio</dt>
          <dd>Lo que gasta en promedio cada cliente en una compra: ventas entre número de clientes.</dd>
        </dl>
      </Card>

      <Card title="Alcance y limitaciones">
        <ul className="plain">
          <li>Tus datos se guardan solo en este navegador y en este dispositivo. Exporta respaldos con frecuencia.</li>
          <li>No hay usuarios, nube ni sincronización entre dispositivos.</li>
          <li>No hay control de inventario ni cálculo automático de la mercancía vendida.</li>
          <li>No calcula ISR, retenciones, declaraciones ni CFDI.</li>
          <li>No predice la demanda. Los cambios en clientes del simulador son supuestos tuyos.</li>
          <li>El punto de equilibrio supone que tus márgenes y tu mezcla de productos no cambian.</li>
          <li>Las conversiones entre día, semana y mes son promedios: un mes real puede tener más o menos días de venta.</li>
          <li>El resultado no incluye depreciación, intereses ni ajustes contables.</li>
          <li>No captures datos personales de tus clientes, contraseñas ni números de cuenta.</li>
        </ul>
        <button className="btn danger" onClick={reset}>
          Borrar mis datos y cargar el ejemplo
        </button>
      </Card>
    </>
  );
}
