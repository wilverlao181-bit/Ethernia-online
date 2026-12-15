# Ethernia Online — prototipo multijugador 2D

## Incluye
- Servidor Node.js con WebSocket.
- Presencia de jugadores en tiempo real y contador de conectados.
- Movimiento sincronizado entre clientes.
- Chat global básico.
- Mundo 2D, combate local, enemigos, misión y progresión de demo.

## Probar localmente
1. Instala Node.js 18 o superior.
2. En esta carpeta ejecuta `npm install`.
3. Ejecuta `npm start`.
4. Abre `http://localhost:10000` en dos ventanas/navegadores para probar la presencia y el chat.

## Desplegar en Render
Crea un **Web Service** desde el repositorio que contenga estos archivos:
- Build Command: `npm install`
- Start Command: `npm start`
- Environment: Node
Render asignará `PORT` automáticamente. Abre la URL HTTPS que Render entregue; el cliente usará WSS automáticamente.

## Limitaciones importantes de esta versión
Este es un primer prototipo multijugador: sincroniza posiciones y chat. El combate, los monstruos, el inventario y la experiencia siguen siendo locales en cada navegador. No hay cuentas, guardado persistente, protección anti-trampas, zonas, grupos ni economía compartida todavía. No debe usarse como servidor público de producción sin añadir autenticación, validación autoritativa del juego, límites de frecuencia, persistencia y moderación del chat.
