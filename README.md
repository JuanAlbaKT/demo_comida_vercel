# Kopius Food

Prototipo web de pedidos internos de almuerzo. Incluye cuentas de demostración, ocho platos ilustrados, pedidos actuales e históricos y envíos simulados.

## Iniciar la aplicación

Abrí **index.html** con Chrome o Edge. Para mantener una dirección fija y habilitar el portapapeles de forma confiable, podés servir la app localmente con Node.js.

    npm start

Abrí **http://127.0.0.1:4173**. El servidor escucha únicamente en tu equipo y entrega los archivos estáticos. Podés detenerlo con **Ctrl+C**. No hay dependencias para instalar y los platos demo tienen sus fotos incluidas.

| Perfil | Usuario | Contraseña |
| --- | --- | --- |
| Administración | admin | 1234 |
| Empleado (Juan Pérez) | empleado | 4321 |

## Probar el circuito completo

1. Iniciá sesión como administrador y elegí la **fecha de entrega** en el tablero. Por defecto, el plazo vence a las **13:00 del día anterior**, hora de Buenos Aires. Por ejemplo, para una entrega el martes se carga hasta el lunes a las 13:00. Para practicar con la entrega seleccionada, abrí **Simular tiempo** y fijá la fecha del día anterior a las **09:00**. Los envíos registrados se conservan al retroceder el reloj.
2. Cerrá sesión e ingresá como empleado. Elegí un plato en **Mi pedido**, agregá una aclaración y revisá el resumen antes de confirmar. Podés modificar o cancelar el pedido. En **Próximos pedidos**, elegí una fecha futura y comprobá el resultado en **Mi historial**.
3. Volvé al perfil administrador. En **Pedidos**, buscá empleados, revisá pendientes o cargá un pedido en nombre de otra persona. En el día límite, avanzá el reloj a **12:01**, a **12:46** y finalmente a **13:01** para ejecutar los recordatorios y el cierre de la configuración inicial. El cierre bloquea cambios del empleado y, con el envío automático activo, registra el listado para el catering si corresponde a una versión nueva.
4. Desde **Pedidos**, modificá un pedido después del cierre. Si ya hubo un envío, el listado queda **Desactualizado**. En **Catering**, revisá el correo, descargá el TXT o el XLSX y confirmá el reenvío simulado. En **Historial de envíos** podés abrir cada copia original.
5. Para dar de alta una entrega o cambiar su plazo, elegí la fecha de entrega en **Calendario y horarios** y usá **Agregar jornada** o **Configurar jornada**. Por ejemplo, seleccioná el **jueves 26/11/2026**, indicá **miércoles 25/11/2026** como fecha límite y **13:00** como hora límite. Podés reabrir una jornada con un nuevo límite anterior al día de entrega. En **Configuración**, podés volver a la hora real o restablecer los datos demo con confirmación.

Para probar un primer envío sin conservar registros previos, elegí una próxima jornada habilitada en el simulador.

El botón de tema está en la cabecera. La app usa el modo del dispositivo hasta que elijas uno y guarda tu elección en el navegador. Podés recorrerla con teclado, saltar al contenido principal y cerrar el menú móvil con **Esc**. Los estados del calendario tienen texto o símbolos además del color.

## Verificación reproducible

    npm test

Las pruebas usan Node.js 22 o superior y Chrome o Edge en un perfil temporal. Si el navegador está en una ubicación distinta de la habitual, indicá su ruta en la variable de entorno **KOPIUS_BROWSER**. Las pruebas ejecutan los flujos de ambos roles, verifican descargas y comprueban el diseño en tamaños de escritorio, notebook, tablet y teléfono. La salida incluye la ubicación del XLSX producido por la prueba.

## Arquitectura y limitaciones

- **core.js** contiene las reglas de pedidos, calendario, cierre, recordatorios y envíos. **views.js** genera las pantallas. **app.js** controla acciones, rutas, sesión y persistencia. **xlsx.js** genera una planilla Open XML con las hojas **Pedidos** y **Resumen**.
- Se eligieron JavaScript, HTML y CSS sin dependencias. El servidor local es opcional. La lógica corre en el navegador y guarda los datos en LocalStorage, por navegador y dirección de la app. Usá siempre el mismo navegador y la misma dirección para recuperar tus datos.
- Las cuentas y contraseñas de demostración se pueden inspeccionar desde el navegador. Usá solo datos ficticios. Para producción se necesita autenticación, autorización y persistencia del lado servidor.
- Los envíos y recordatorios son simulados. Los cierres pendientes se procesan en la app abierta o al volver a abrirla. El reloj puede retroceder para probar situaciones anteriores y los registros de envío se conservan.
- Borrar el almacenamiento del navegador o confirmar el restablecimiento reemplaza los cambios locales. Las imágenes que agregues desde un archivo ocupan ese mismo almacenamiento. Las imágenes agregadas por URL dependen de su proveedor.
- Las fotos iniciales son ilustrativas. Sus autores y licencias están en **CREDITOS-FOTOS.md**.
- La interfaz usa el logo provisto y Poppins como aproximación a la tipografía de la referencia. La fuente y su licencia están incluidas en **assets**.

