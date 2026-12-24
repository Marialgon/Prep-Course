# Mi 2027: widgets para iPhone

Contadores de libros, pelis y series, y un calendario de recuerdos con fotos.
Funciona con [Scriptable](https://apps.apple.com/app/scriptable/id1405459188), gratis en la App Store.

## Instalar

1. Instala Scriptable y ábrela una vez.
2. Guarda `Mi2027.js` en la app Archivos, en **iCloud Drive → Scriptable**.
   (Otra opción: en Scriptable toca **+**, pega el código y llama al script `Mi2027`.)
3. En Scriptable, toca `Mi2027` para comprobar que se abre.

## Poner los widgets

1. Mantén pulsada la pantalla de inicio → **Editar** → **Añadir widget** → **Scriptable**, y elige tamaño.
2. Mantén pulsado el widget → **Editar widget**.
3. En **Script** elige `Mi2027` y en **Parameter** escribe uno de estos:

| Parameter | Qué muestra | Tamaño recomendado |
| --- | --- | --- |
| `libros` | Contador de libros | Pequeño |
| `pelis` | Contador de pelis | Pequeño |
| `series` | Contador de series | Pequeño |
| `recuerdos` | Calendario del mes | Grande (es el único que enseña las fotos) |
| `todo` | Resumen de los cuatro | Mediano |

## Usarlo

Toca un widget para añadir, editar o borrar. En recuerdos, toca un día del calendario.
iOS decide cuándo refresca los widgets, así que el número nuevo puede tardar unos minutos en verse.

Los datos se guardan en la carpeta `Mi2027` de Scriptable (en iCloud si el script está en iCloud).
Los colores y los tipos de recuerdo se cambian al principio de `Mi2027.js`.
