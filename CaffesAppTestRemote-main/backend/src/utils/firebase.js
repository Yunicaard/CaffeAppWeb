// src/utils/firebase.js
const admin = require('firebase-admin');
const path  = require('path');

let app;

const getFirebaseApp = () => {
    if (app) return app;

    // En producción (Railway) → variable de entorno con el JSON en string
    // En desarrollo → archivo local firebase-service-account.json
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        let serviceAccount;
        try {
            serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        } catch (e) {
            throw new Error('FIREBASE_SERVICE_ACCOUNT no es un JSON válido: ' + e.message);
        }
        app = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } else {
        const serviceAccountPath = path.join(__dirname, '../../firebase-service-account.json');
        app = admin.initializeApp({
            credential: admin.credential.cert(serviceAccountPath)
        });
    }

    return app;
};

const getMessaging = () => {
    getFirebaseApp();
    return admin.messaging();
};

module.exports = { getFirebaseApp, getMessaging };
