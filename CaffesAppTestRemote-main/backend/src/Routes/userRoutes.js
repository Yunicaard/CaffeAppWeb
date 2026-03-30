// src/Routes/userRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth, checkAdmin } = require('../Middlewares/auth.middleware');
const userController = require('../Controllers/user.controller');

// GET /api/users - Obtener todos (Admin)
router.get('/', checkAuth, checkAdmin, userController.getAllUsers);

// GET /api/users/employees - Obtener empleados, filtrable por ?institution_id= (Admin)
router.get('/employees', checkAuth, checkAdmin, userController.getEmployees);

// GET /api/users/role/:role - Obtener por rol (Admin)
router.get('/role/:role', checkAuth, checkAdmin, userController.getUsersByRole);

// GET /api/users/institution/:institutionId - Obtener por institución (Admin)
router.get('/institution/:institutionId', checkAuth, checkAdmin, userController.getUsersByInstitution);

// POST /api/users/employee - Crear empleado (Admin)
router.post('/employee', checkAuth, checkAdmin, [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('apellidos').trim().notEmpty().withMessage('Los apellidos son obligatorios'),
    body('email').isEmail().withMessage('Email no válido'),
    body('password').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
    body('institution_id').notEmpty().withMessage('La institución es obligatoria')
], verifyErrors, userController.createEmployee);

// PUT /api/users/:id - Actualizar empleado (Admin)
router.put('/:id', checkAuth, checkAdmin, [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('apellidos').trim().notEmpty().withMessage('Los apellidos son obligatorios'),
    body('email').isEmail().withMessage('Email no válido'),
    body('institution_id').notEmpty().withMessage('La institución es obligatoria')
], verifyErrors, userController.updateEmployee);

// PATCH /api/users/:id/toggle - Activar / desactivar (Admin)
router.patch('/:id/toggle', checkAuth, checkAdmin, userController.toggleUserActive);

// PUT /api/users/:id/shift - Cambiar turno
router.put('/:id/shift', checkAuth, [
    body('turno').isIn(['morning', 'afternoon', 'night']).withMessage('Turno no válido')
], verifyErrors, userController.changeShift);

// PUT /api/users/:id/icon - Cambiar icono de perfil
router.put('/:id/icon', checkAuth, [
    body('profileIcon').notEmpty().withMessage('El icono es obligatorio')
], verifyErrors, userController.changeProfileIcon);

// PUT /api/users/:id/allergens - Actualizar alérgenos
router.put('/:id/allergens', checkAuth, [
    body('alergenos').isArray().withMessage('Los alérgenos deben ser un array')
], verifyErrors, userController.updateAllergens);

// POST /api/users/:id/redeem - Canjear código profesor
router.post('/:id/redeem', checkAuth, [
    body('codigo').notEmpty().withMessage('El código es obligatorio')
], verifyErrors, userController.redeemCode);

// DELETE /api/users/:id - Eliminar usuario (Admin)
router.delete('/:id', checkAuth, checkAdmin, userController.deleteUser);

module.exports = router;
