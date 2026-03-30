// src/Routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth } = require('../Middlewares/auth.middleware');
const authController = require('../Controllers/auth.controller');

// Validaciones para registro
const registerValidation = [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('apellidos').trim().notEmpty().withMessage('Los apellidos son obligatorios'),
    body('email').isEmail().withMessage('Email no válido'),
    body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener mínimo 6 caracteres'),
    body('institucion').notEmpty().withMessage('La institución es obligatoria'),
    body('turno').isIn(['morning', 'afternoon', 'night']).withMessage('Turno no válido')
];

// Validaciones para login
const loginValidation = [
    body('email').isEmail().withMessage('Email no válido'),
    body('password').notEmpty().withMessage('La contraseña es obligatoria')
];

// POST /api/auth/register
router.post('/register', registerValidation, verifyErrors, authController.register);

// POST /api/auth/login
router.post('/login', loginValidation, verifyErrors, authController.login);

// GET /api/auth/profile
router.get('/profile', checkAuth, authController.getProfile);

// PUT /api/auth/password
router.put('/password', checkAuth, [
    body('currentPassword').notEmpty().withMessage('La contraseña actual es obligatoria'),
    body('newPassword').isLength({ min: 6 }).withMessage('La nueva contraseña debe tener mínimo 6 caracteres')
], verifyErrors, authController.changePassword);

// POST /api/auth/forgot-password — solicitar enlace de recuperación
router.post('/forgot-password', [
    body('email').isEmail().withMessage('Email no válido')
], verifyErrors, authController.forgotPassword);

// POST /api/auth/reset-password — restablecer contraseña con token
router.post('/reset-password', [
    body('token').notEmpty().withMessage('Token requerido'),
    body('newPassword').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres')
], verifyErrors, authController.resetPassword);

// POST /api/auth/verify-email — verificar cuenta con token
router.post('/verify-email', [
    body('token').notEmpty().withMessage('Token requerido')
], verifyErrors, authController.verifyEmail);

// POST /api/auth/fcm-token — guardar token FCM del dispositivo
router.post('/fcm-token', checkAuth, [
    body('fcmToken').notEmpty().withMessage('fcmToken requerido')
], verifyErrors, authController.saveFcmToken);

module.exports = router;
