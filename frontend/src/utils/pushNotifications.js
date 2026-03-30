// src/utils/pushNotifications.js
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

const isNative = () => Capacitor.isNativePlatform();

/**
 * Crea el canal de notificación necesario para Android 8+.
 * Sin canal, las notificaciones se descartan silenciosamente.
 */
const createNotificationChannel = async () => {
    try {
        await PushNotifications.createChannel({
            id: 'default',
            name: 'CaffeApp Notificaciones',
            description: 'Estado de tus pedidos en tiempo real',
            importance: 5,      // IMPORTANCE_HIGH — muestra banner
            sound: 'default',
            vibration: true,
            visibility: 1       // VISIBILITY_PUBLIC
        });
    } catch (_) {
        // createChannel puede no existir en versiones antiguas — ignorar
    }
};

/**
 * Registra el dispositivo para recibir notificaciones push.
 * Llama a esta función después de que el usuario haya iniciado sesión.
 * @param {function} onToken - callback con el token FCM
 */
export const registerPushNotifications = async (onToken) => {
    if (!isNative()) return; // Solo funciona en dispositivo real / emulador

    // Crear canal antes de registrar (Android 8+ obligatorio)
    await createNotificationChannel();

    // Pedir permisos
    let permission = await PushNotifications.checkPermissions();

    if (permission.receive === 'prompt') {
        permission = await PushNotifications.requestPermissions();
    }

    if (permission.receive !== 'granted') {
        console.warn('Permisos de notificación denegados');
        return;
    }

    // Registrar en FCM
    await PushNotifications.register();

    // Recibir token FCM
    PushNotifications.addListener('registration', (token) => {
        console.log('FCM Token registrado:', token.value);
        if (onToken) onToken(token.value);
    });

    // Error de registro
    PushNotifications.addListener('registrationError', (err) => {
        console.error('Error de registro FCM:', err.error);
    });

    // Notificación recibida con app en PRIMER PLANO
    // Android no muestra banner automáticamente → lo mostramos nosotros
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Notificación en primer plano:', notification);
        // Emitir evento global que App.jsx captura y muestra como banner
        window.dispatchEvent(
            new CustomEvent('caffeapp:notification', {
                detail: {
                    title: notification.title,
                    body:  notification.body
                }
            })
        );
    });

    // Usuario toca la notificación (app en segundo plano o cerrada)
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        console.log('Notificación tocada:', action);
        // Navegar a mis pedidos al tocar la notificación
        window.dispatchEvent(new CustomEvent('caffeapp:notification-tapped'));
    });
};

/**
 * Elimina todos los listeners de notificaciones.
 * Llama a esta función cuando el usuario cierra sesión.
 */
export const removePushListeners = async () => {
    if (!isNative()) return;
    await PushNotifications.removeAllListeners();
};
