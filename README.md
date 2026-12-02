# Decisiones Financieras · v1.3

*Finanzas para emprendedores*

Aplicación web para que personas emprendedoras sin formación contable entiendan sus ventas, costos, gastos y efectivo, y **tomen decisiones con base en sus números antes de recurrir a subir precios**.

Cuando un negocio dice «las ventas están bajas» o «la gente no tiene dinero», la app ayuda a separar qué está pasando: ¿llegan menos clientes o gastan menos por visita? ¿Subieron los costos? ¿Algún producto se vende por debajo de su costo? Después permite comparar caminos (bajar costos, atraer clientes, paquetes, promociones o cambio de precio) con el mismo porcentaje.

No es un sistema contable ni fiscal.

## Funciones

| Sección | Qué hace |
|---|---|
| Vista por periodo | Botones «Día · Semana · Mes» en cada sección. Cada registro indica si su importe es de un día, una semana o un mes, y la app los convierte usando los días que abre el negocio. |
| Resumen | Dos preguntas: «¿Gané o perdí?» (ganancia real con costos variables y fijos) y «¿Cuánto dinero me quedó?» (flujo de efectivo desglosado), más la explicación de por qué no son iguales; punto de equilibrio. |
| Movimientos | Alta, edición y eliminación; filtro por mes; ventas a crédito y pagos parciales; retiros personales del dueño separados de los gastos. |
| Productos y costos | Varios productos, calculadora de costo por componentes y tabla «¿Qué producto te deja más?». |
| Simulador | Descuento, 2x1, paquete, regalo, cambio de precio, reducción de costo y más clientes. Muestra cómo quedarían la ganancia real y el flujo de efectivo del negocio con la estrategia, y compara estrategias con el mismo porcentaje. |
| Diagnóstico | Ventas = clientes × gasto promedio; respuesta basada en datos a «la gente no tiene dinero»; usa competencia y sensibilidad al precio; siempre cierra con «No subas precios en automático». |
| IVA | Tratamiento único para el negocio, tasa por producto y calculadora de referencia. |
| Guía | Pasos de uso, glosario y limitaciones. |

Los datos se guardan automáticamente en el navegador. Se pueden exportar e importar respaldos en JSON (incluidos los de la versión 1.0).

## Ejecutar en tu computadora

Requiere Node.js 20 o superior.

```bash
npm install
npm test        # 63 pruebas de cálculo
npm run dev     # abre http://localhost:5173
npm run build   # corre pruebas y genera /dist
```

## Subir a GitHub

```bash
git init
git add .
git commit -m "Decisiones Financieras v1.2"
git branch -M main
git remote add origin https://github.com/USUARIO/finanzas-emprendedores.git
git push -u origin main
```

- **Pruebas automáticas:** `.github/workflows/ci.yml` corre las pruebas y el build en cada push y pull request.
- **Publicar en GitHub Pages:** en el repositorio ve a *Settings → Pages → Build and deployment → Source* y elige **GitHub Actions**. Con cada push a `main`, `.github/workflows/deploy-pages.yml` publica la app en `https://USUARIO.github.io/finanzas-emprendedores/`.

### Vercel o Netlify (opcional)

Framework: Vite · Build: `npm run build` · Output: `dist` · Install: `npm install`.

## Estructura

```
src/
  lib/calculations.js   Lógica financiera pura (probada con node:test)
  lib/format.js         Formato de moneda, unidades y colores por signo
  lib/storage.js        Autoguardado y migración desde v1.0
  components/ui.jsx     Componentes reutilizables
  pages/                Una página por sección
  styles.css            Tema oscuro; positivos en verde y negativos en rojo
tests/calculations.test.js
docs/                   Requisitos, fórmulas, pruebas, guía del piloto y ruta
```

## Datos y privacidad

Todo queda en el navegador del dispositivo: no hay cuentas, servidor ni base de datos. Exporta respaldos con frecuencia. No captures nombres de clientes, RFC, cuentas bancarias ni contraseñas.

## Limitaciones

Sin inventario perpetuo ni cálculo automático del costo de ventas. Sin facturación, CFDI, ISR, retenciones ni declaraciones. No predice la demanda: los cambios en clientes del simulador son supuestos del usuario. El IVA es ilustrativo. El resultado del periodo no equivale a la utilidad neta.

## Autor y derechos

© 2026 Jorge Luis Hernández Ulloa. Todos los derechos reservados.

El código se publica para consulta y uso de la aplicación. No se concede licencia para copiar, modificar, distribuir ni usar comercialmente el código sin autorización escrita del autor. Ver [LICENSE](LICENSE).
