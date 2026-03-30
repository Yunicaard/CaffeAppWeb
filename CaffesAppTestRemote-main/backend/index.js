// index.js - Punto de entrada principal
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const xss = require('xss-clean');

const app = express();

// ============================================
// MIDDLEWARES DE SEGURIDAD
// ============================================

// Helmet - Headers HTTP seguros
app.use(helmet());

// CORS — soporta múltiples orígenes (separados por coma en FRONTEND_URL)
// Incluye capacitor://localhost para la app Android con Capacitor
const ALLOWED_ORIGINS = [
    'capacitor://localhost',      // App Android (Capacitor)
    'http://localhost',           // App Android en desarrollo
    ...(process.env.FRONTEND_URL || 'http://localhost:5173')
        .split(',')
        .map(o => o.trim())
        .filter(Boolean)
];

app.use(cors({
    origin: (origin, callback) => {
        // Permitir peticiones sin origin (Postman, apps móviles nativas, curl)
        if (!origin) return callback(null, true);
        if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
        callback(new Error(`CORS: origen no permitido — ${origin}`));
    },
    credentials: true
}));

// Limitar tamaño de JSON
app.use(express.json({ limit: '10kb' }));

// Protección XSS
app.use(xss());

// Rate limiting general
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // 100 peticiones por ventana
    message: { success: false, error: 'Demasiadas peticiones. Intenta de nuevo en 15 minutos.' }
});
app.use('/api', generalLimiter);

// Rate limiting estricto para login
// En desarrollo se permite más margen; en producción bajar a 5-10
const loginLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: process.env.NODE_ENV === 'production' ? 5 : 50,
    message: { success: false, error: 'Demasiados intentos de login. Intenta de nuevo en 1 hora.' }
});
app.use('/api/auth/login', loginLimiter);

// ============================================
// RUTAS
// ============================================

const authRoutes = require('./src/Routes/authRoutes');
const userRoutes = require('./src/Routes/userRoutes');
const institutionRoutes = require('./src/Routes/institutionRoutes');
const productRoutes = require('./src/Routes/productRoutes');
const orderRoutes = require('./src/Routes/orderRoutes');
const allergenRoutes = require('./src/Routes/allergenRoutes');
const categoryRoutes = require('./src/Routes/categoryRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/institutions', institutionRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/allergens', allergenRoutes);
app.use('/api/categories', categoryRoutes);

// Ruta de estado
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'CaffeApp API funcionando correctamente' });
});

// Manejo de errores 404
app.use((req, res) => {
    res.status(404).json({ success: false, error: 'Ruta no encontrada' });
});

// Manejo de errores global
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
});

// ============================================
// SERVIDOR
// ============================================

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 CaffeApp API corriendo en puerto ${PORT}`);

    // Iniciar tareas programadas (cron jobs)
    const { initCron } = require('./src/utils/cron');
    initCron();
});
