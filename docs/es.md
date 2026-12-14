# CAME Connect

Puertas, barreras y persianas motorizadas CAME, controladas con la nube CAME Connect.

## Instalación

1. En Gladys, abra **Integraciones** y la tienda de integraciones externas.
2. Busque **CAME Connect** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Usuario** y **Contraseña**: su cuenta CAME Connect.
- **Id de cliente** y **Secreto de cliente**: los valores públicos `clientId` y `clientSecret` de la aplicación web CAME Connect (están en el JavaScript de la página de inicio de sesión de cameconnect.net; CAME no los publica). Son necesarios para iniciar sesión.
- **Intervalo de actualización**: frecuencia de lectura del estado de las puertas (mínimo un minuto).
- **Ids de comandos** (avanzado): los comandos CAME enviados para abrir, cerrar y detener. Por defecto: 2, 5 y 129. Los clientes de la comunidad no coinciden en el par abrir/cerrar: si su puerta hace lo contrario, intercámbielos.

Guarde y pulse **Probar la conexión**. La integración usa solo la nube: necesita Internet y los servidores de CAME. No es oficial y se basa en la API no documentada de la aplicación web CAME Connect, que CAME puede cambiar en cualquier momento. Funciona en todos los países.

## Uso

Abra la pestaña **Descubrimiento** y añada sus puertas. Cada puerta tiene una función **Puerta** (abrir, cerrar, detener) y una **Posición** de solo lectura (0 a 100 %). El estado se lee en cada intervalo de sondeo. CAME solo informa de cambios en tiempo real mientras la puerta se mueve.

## Escenas y paneles

- **Disparador «Estado de la puerta cambiado»**: se emite cuando una puerta pasa a abierta, cerrada, abriéndose, cerrándose o detenida. Filtre por puerta y nuevo estado. Variables: `state`, `position`.
- **Acción «Abrir, cerrar o detener una puerta»**: envía un comando. Salida: `sent`.
- **Acción «Leer el estado de una puerta»**: lee la puerta ahora. Salidas: `state`, `position`.
- **Widget «Puertas»**: el estado de cada puerta (cuatro como máximo) con botones abrir y cerrar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-came-connect-gates-and-automation/issues).
