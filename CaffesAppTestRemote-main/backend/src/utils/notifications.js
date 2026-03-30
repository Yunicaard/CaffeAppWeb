// src/utils/notifications.js
const { getMessaging } = require('./firebase');

/**
 * Envía una notificación push a un token FCM concreto.
 * @param {string} fcmToken  - Token FCM del dispositivo
 * @param {object} payload   - { title, body, data? }
 */
const sendPushNotification = async (fcmToken, { title, body, data = {} }) => {
    if (!fcmToken) return;

    try {
        const messaging = getMessaging();
        const message = {
            token: fcmToken,
            notification: { title, body },
            data: Object.fromEntries(
                Object.entries(data).map(([k, v]) => [k, String(v)])
            ),
            android: {
                priority: 'high',
                notification: {
                    sound: 'default',
                    channelId: 'default'
                }
            }
        };

        const response = await messaging.send(message);
        console.log(`✅ Notificación enviada: ${response}`);
        return response;
    } catch (err) {
        // Token inválido/expirado — no lanzar error, solo loguear
        console.warn(`⚠️  Error enviando notificación push: ${err.message}`);
    }
};

/**
 * Notifica al usuario que su pedido está listo.
 */
const notifyOrderReady = async (fcmToken, orderNumber) => {
    return sendPushNotification(fcmToken, {
        title: '☕ ¡Tu pedido está listo!',
        body:  `Pedido #${orderNumber} — ¡ya puedes recogerlo!`,
        data:  { orderNumber: String(orderNumber), type: 'ORDER_READY' }
    });
};

/**
 * Notifica al usuario que su pedido está en preparación.
 */
const notifyOrderPreparing = async (fcmToken, orderNumber) => {
    return sendPushNotification(fcmToken, {
        title: '👨‍🍳 Preparando tu pedido',
        body:  `Pedido #${orderNumber} — en preparación.`,
        data:  { orderNumber: String(orderNumber), type: 'ORDER_PREPARING' }
    });
};

module.exports = { sendPushNotification, notifyOrderReady, notifyOrderPreparing };
