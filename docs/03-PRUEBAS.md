# Pruebas

## Automáticas
`npm test` ejecuta 63 pruebas (`tests/calculations.test.js`). `npm run build` también las corre y no genera la app si alguna falla. GitHub Actions las corre en cada push.

Cubren: IVA incluido y agregado; tasas escritas como porcentaje; separación de resultado y efectivo; costo de lo vendido sin efectivo; devoluciones; ventas a crédito; préstamos, aportaciones y retiros del dueño; punto de equilibrio; filtro por mes; descuento (precio 100, costo 48, 200 unidades, 10 % → 10 400, 8 400 y 248 unidades); 2x1 igual a regalo; paquetes; precios negativos; sin unidades requeridas negativas; reducir costo; más clientes; comparativo de estrategias; ranking de productos; descomposición clientes × ticket; diagnóstico (precio bajo el costo, sensibilidad, «la gente no tiene dinero»); migración de respaldos v1.0; rechazo de archivos inválidos; conversiones día/semana/mes; promedio de registros por periodo; mezcla de periodos; proyección de ganancia real y flujo con cada estrategia; migración a v1.2; mercancía pagada o no; flujo desglosado; explicación de la diferencia entre ganancia y flujo; aviso de doble registro; migración a v1.3.

## En navegador (realizadas antes de la entrega)
Escritorio de 1366 px y celular de 390 px en Chrome: autoguardado tras recargar; selector día/semana/mes y días que abre; periodo sugerido por tipo de movimiento; equivalencias; unidades de producto por periodo; proyección del negocio en el simulador; Resumen en dos estados con explicación de diferencias; pregunta de pago de mercancía; aviso de doble registro; alta, edición y eliminación de movimientos; pago parcial; costo de lo vendido sin efectivo; varios productos; simulador y comparativo; diagnóstico completo; IVA global; importación de un respaldo v1.0 y de un archivo dañado; exportación; filtro por mes; restablecer; sin errores en consola; sin desplazamiento horizontal en celular; letra mínima de 13 px.

## Manuales sugeridas antes de cada sesión del piloto
1. Abrir en el celular de la persona participante y en una computadora.
2. Registrar una venta, un gasto y una compra de mercancía; confirmar que la compra no cambia el resultado.
3. Recargar la página y confirmar que los datos siguen ahí.
4. Exportar un respaldo e importarlo.
5. Revisar que el diagnóstico no sugiera subir precios en automático.

No usar para decisiones críticas si falla una prueba de fórmula, guardado o respaldo.
