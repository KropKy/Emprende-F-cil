# Cambios

## 1.3.0 · diciembre 2026 (más claro para quien no sabe de finanzas)

### Resumen en dos preguntas
- **«¿Gané o perdí?»**: lo vendido, menos costos variables (mercancía vendida y otros gastos variables), igual a lo que queda para gastos fijos; menos gastos fijos y otros, igual a **ganancia real**. Incluye los gastos totales (variables + fijos).
- **«¿Cuánto dinero me quedó?»**: flujo de efectivo **desglosado** en lo que entró y lo que salió (mercancía pagada, gastos variables, fijos y otros pagados, préstamos, equipo, impuestos, retiros).
- **«¿Por qué no son iguales?»**: explica en palabras sencillas, renglón por renglón, la diferencia entre ganancia y dinero en caja (ventas a crédito, mercancía o gastos pendientes de pago, préstamos, retiros…). La suma cuadra exactamente.
- Avisos «Ganas, pero te falta dinero» y «Tienes dinero, pero estás perdiendo».

### Mercancía vendida
- Al registrar la mercancía vendida se pregunta **«¿Pagaste esta mercancía en este periodo?»** (Sí por omisión). Si se pagó, sale del dinero en caja; si no, solo cuenta para la ganancia.
- «Compra de mercancía» pasa a «Compra de mercancía para almacenar» y se avisa si la misma mercancía podría contarse dos veces.
- Los datos de ejemplo ahora tienen ganancia y flujo coherentes (iguales, porque todo se cobra y paga en el periodo).

### Datos
- Los respaldos anteriores se migran: la mercancía vendida se toma como pagada, salvo que el negocio ya registrara compras de mercancía.
- 63 pruebas de cálculo y 56 pruebas en navegador.

## 1.2.0 · noviembre 2026 (tras las primeras pruebas)

### Periodos claros: día, semana o mes
- Cada movimiento indica si su importe es **de un día, de una semana o de un mes**, con botones y ejemplos. La app sugiere el periodo según el tipo (venta → día, renta → mes) y respeta el que elijas.
- Selector **«Ver mis números por: Día · Semana · Mes»** en Resumen, Movimientos, Simulador y Diagnóstico. Todas las cifras dicen «por día», «por semana» o «al mes».
- Nuevo dato: **días que abre el negocio a la semana**, usado para convertir entre periodos.
- Si hay varios registros del mismo periodo se promedian: con ventas de 3 días se toma la venta promedio de un día.
- Al capturar y en la lista se muestra la equivalencia («$6,500 del mes ≈ $1,500 por semana»).
- Las unidades de cada producto también se capturan por día, semana o mes.

### Ganancia real y flujo con cada estrategia
- El simulador muestra **cómo quedaría todo el negocio**: ventas, costos, gastos, **ganancia real** y **flujo de efectivo**, hoy y con la estrategia, a partir de los registros.
- Avisos si la estrategia lleva el negocio a pérdida o a quedarse sin efectivo.
- El comparativo muestra la ganancia real resultante de cada estrategia.
- «Resultado del periodo» ahora se llama **«Ganancia real»**.

### Datos
- Los respaldos anteriores se migran: sus movimientos y unidades se toman como mensuales y el negocio abre 6 días.
- 54 pruebas de cálculo y 47 pruebas en navegador.

## 1.1.0 · noviembre 2026 (previa al piloto)

### Errores corregidos
- **Pérdida de datos:** solo se guardaba con el botón «Guardar». Ahora todo se guarda automáticamente y se indica en el encabezado.
- **Flujo de efectivo:** el costo de lo vendido restaba efectivo (se contaba dos veces junto con la compra de mercancía); las devoluciones no restaban efectivo; y una venta nueva quedaba con $0 cobrados si no se llenaba el campo. Ahora el efectivo es el importe completo salvo que se indique un cobro o pago parcial.
- **2x1 y producto de regalo** daban resultados distintos para la misma promoción. Ahora ambos cuentan ventas de promoción, no piezas.
- **Unidades negativas:** el simulador pedía vender «−100 unidades» cuando ya había pérdida. Ahora explica que primero se debe corregir el costo o el precio base.
- **Unidades con formato de dinero** («$200.00»). Ahora se muestran como cantidades.
- **Pantalla en blanco** al importar respaldos sin diagnóstico. Los respaldos se validan y se completan; los archivos dañados muestran un aviso.
- **Productos invisibles:** el segundo producto no se podía ver ni simular. Ahora hay pestañas por producto, eliminación y selector en el simulador.
- Logotipo con «₱» (peso filipino) cambiado por «$».
- El IVA tenía dos configuraciones desconectadas. Ahora hay un tratamiento para todo el negocio y una tasa por producto.
- Las respuestas de competencia y sensibilidad al precio no se usaban; ahora cambian las recomendaciones.
- Los movimientos se sumaban sin importar la fecha; ahora hay filtro por mes.
- Los campos de porcentaje no aceptaban negativos.
- Texto de 9 a 11 px; ahora 16 px base y mínimo 13 px.
- Tasas escritas como «16» se interpretaban como 1 600 %.
- Advertencias de React por listas sin `key`; clases de tarjetas que no se aplicaban; nombre del negocio fijo en el encabezado.
- `App.jsx` comprimido en 31 líneas, dividido en módulos legibles.

### Nuevo
- Nombre de la obra: **Decisiones Financieras** (subtítulo «Finanzas para emprendedores») y aviso de derechos de autor.
- Diagnóstico «ventas = clientes × gasto promedio», que separa el efecto de cada factor en pesos.
- Respuesta basada en datos a «la gente no tiene dinero» y a «hay más competencia».
- Aviso honesto cuando un precio no cubre su costo (la única situación en que el ajuste de precio es obligatorio).
- Estrategias «Reducir costo» y «Atraer más clientes», y comparativo con el mismo porcentaje, incluido «subir precio y perder clientes».
- Tabla «¿Qué producto te deja más?» con margen y aporte mensual.
- Calculadora de costo guardada por producto.
- Tipo de movimiento «Retiro personal del dueño», separado de los gastos del negocio.
- Edición de movimientos, confirmación antes de eliminar, pagos y cobros parciales.
- Tema oscuro: verde para cifras positivas y rojo para negativas; tipografía Figtree incluida en el paquete (no depende de Google Fonts).
- Navegación por enlace (`#sim`, `#diag`…), accesibilidad (etiquetas, foco visible, salto al contenido).
- 40 pruebas automáticas y flujos de GitHub Actions para pruebas y publicación en GitHub Pages.

## 1.0.0 · piloto
Versión inicial.
