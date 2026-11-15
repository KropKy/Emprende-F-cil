# Fórmulas y criterios

## Periodos (día, semana, mes)
- Cada movimiento tiene un periodo: día, semana o mes. Las unidades de cada producto también.
- Equivalencias con d = días que abre a la semana y 52 semanas al año: 1 mes = 52/12 ≈ 4.33 semanas = d × 4.33 días; 1 semana = d días.
- Factor de conversión de un periodo A a una vista B = (veces que cabe A en un mes) / (veces que cabe B en un mes).
- Promedio: los registros de cada periodo se suman y se dividen entre el número de días, semanas o meses distintos con registro (semana de lunes a domingo). El resultado se multiplica por el factor hacia la vista.
- Ejemplo (d = 6): ventas diarias de $1,100 y $1,300 → $1,200 por día → $7,200 por semana → $31,200 al mes.

## Resultado
- Ventas netas = ventas − devoluciones.
- Contribución = ventas netas − costo de lo vendido − gastos variables.
- Tasa de contribución = contribución / ventas netas.
- Ganancia real (resultado) = contribución − gastos fijos − otros gastos.
- Punto de equilibrio aproximado = (gastos fijos + otros gastos) / tasa de contribución. Supone que la mezcla de productos y la proporción de costos se mantienen.
- «Otro ingreso», préstamos, aportaciones, compras de mercancía, compras de equipo, pagos de préstamo, impuestos pagados y retiros del dueño no forman parte del resultado.

## Efectivo
- Flujo = cobros − pagos.
- Entradas: venta, otro ingreso, aportación, préstamo recibido.
- Salidas: devolución, gasto variable, gasto fijo, otro gasto, compra de mercancía, compra de equipo, pago de préstamo, impuesto pagado, retiro personal del dueño.
- El costo de lo vendido **nunca** mueve efectivo: el dinero salió al comprar la mercancía.
- Efectivo de un movimiento: si no se indica, es el importe completo; si se indica un monto parcial (incluido 0), se usa ese monto (venta a crédito o deuda pendiente).
- Los movimientos se pueden filtrar por mes (AAAA-MM).

## Productos
- Costo detallado = Σ cantidad utilizada × costo unitario de cada componente.
- Precio sin IVA según el tratamiento del negocio (ver IVA).
- Te deja por pieza = precio sin IVA − costo unitario.
- Margen = te deja por pieza / precio sin IVA.
- Aporte al mes = te deja por pieza × unidades al mes.

## IVA
- Incluido: base = total / (1 + tasa); IVA = total − base.
- Agregado: IVA = base × tasa; total = base + IVA.
- Una tasa mayor que 1 se interpreta como porcentaje (16 → 0.16).
- IVA trasladado, acreditable, causado y pagado son conceptos distintos. Tasa 0 % no equivale a exento. La app no determina ISR, retenciones, acreditamientos ni declaraciones.

## Simulador
- Contribución antes = (precio sin IVA − costo) × unidades.
- Contribución después = (ingreso sin IVA de la oferta − costo de todo lo entregado) × ventas consideradas.
- 2x1 equivale a «compra 1 y llévate 1 de regalo»: cada venta entrega 2 piezas y las ventas consideradas son ⌊unidades / 2⌋.
- Regalo de n piezas: cada venta entrega 1 + n piezas; ventas = ⌊unidades / (1 + n)⌋.
- Paquete de k piezas: costo = k × costo unitario; paquetes = ⌊unidades / k⌋. Si no se forma ninguno se avisa.
- Cambio de precio: precio × (1 + cambio %); unidades × (1 + cambio supuesto %). El volumen es un supuesto manual.
- Reducir costo: costo × (1 − reducción %), con el mismo precio y las mismas unidades.
- Atraer más clientes: unidades × (1 + cambio %), con el mismo precio y el mismo costo.
- Ventas necesarias para conservar la contribución = ⌈contribución antes / contribución por venta después⌉, solo si la contribución antes es positiva y la de después también.
- El comparativo aplica el mismo porcentaje a: bajar costo, vender más, subir precio sin perder ventas, subir precio y perder el mismo % de ventas, descuento y 2x1.

## Proyección del negocio con una estrategia
- Se simula el producto en su propio periodo y el cambio se convierte a la vista elegida.
- Cambio en ventas = (ingreso sin IVA después − antes) × factor; cambio en costo = (costo de lo entregado después − antes) × factor.
- Ventas, costo de lo vendido y contribución proyectados = registros + cambios. Los gastos variables, fijos y otros no cambian.
- Ganancia real con la estrategia = ganancia real actual + cambio en ventas − cambio en costo.
- Flujo con la estrategia = flujo actual + cambio en ventas − cambio en costo. Supone que el producto ya está en los registros, venta de contado y reposición al mismo costo.

## Diagnóstico
- Ventas = clientes × gasto promedio (ticket).
- Efecto clientes = (clientes ahora − clientes antes) × ticket antes.
- Efecto ticket = (ticket ahora − ticket antes) × clientes ahora.
- La suma de ambos efectos es exactamente la diferencia de ventas.
- Causa: con tolerancia de 3 %, «llegan menos clientes», «compran menos por visita», «ambas», «sin caída» o «datos insuficientes».
- Se marca «precio no cubre el costo» cuando el precio sin IVA ≤ costo.
- Si la sensibilidad al precio es alta, se advierte riesgo al subir precio.
- Solo se sugiere evaluar un ajuste moderado cuando el precio está por debajo de la competencia, la sensibilidad es baja y el margen es menor a 30 %.
- La última recomendación siempre es «No subas precios en automático».
