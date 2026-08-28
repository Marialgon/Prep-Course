# Organizador de Comidas

App web sencilla (sin backend) para planificar comidas y cenas, e ir marcando lo que ya te has tomado.

## Cómo usarla

Abre `index.html` en el navegador (doble clic, o `npx serve organizador-comidas`). Los datos se guardan en el `localStorage` del navegador, así que quedan aunque cierres la pestaña (pero son locales a ese navegador/dispositivo).

- **Añadir plato**: escribe el nombre, elige si es de Comida, Cena o Ambas, y opcionalmente ponle fecha y notas. Si no le pones fecha, cae en el "Banco sin asignar".
- **Organizar varias comidas a la vez**: pega toda la comida que tengas, una por línea, y la app la reparte sola por días alternando comida/cena de forma equilibrada. Si quieres forzar que un plato concreto sea de comida o de cena, empieza la línea con `comida:` o `cena:`. Respeta lo que ya tengas planificado (no pisa días ya ocupados) y puedes indicar una fecha de inicio si no quieres que empiece hoy.
- **Planificador**: muestra los platos con fecha asignada, agrupados por día.
- **Banco sin asignar**: platos que aún no tienen día. Puedes asignarles fecha en cualquier momento con el selector de fecha de cada tarjeta.
- **Marcar como tomada**: marca el checkbox de un plato cuando te lo comas; pasa automáticamente al Historial con la fecha en que lo marcaste.
- **Historial**: todo lo que ya te has tomado.

## Ideas para el futuro (no implementadas)

- Repetir un plato varios días (sobras).
- Lista de la compra automática según lo planificado.
- Exportar/importar datos (hoy en día son solo locales al navegador).
