// src/Routes/allergenRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth, checkAdmin } = require('../Middlewares/auth.middleware');
const allergenController = require('../Controllers/allergen.controller');

// GET /api/allergens - Obtener todos (Público)
router.get('/', allergenController.getAllAllergens);

// GET /api/allergens/:id - Obtener por ID
router.get('/:id', allergenController.getAllergenById);

// POST /api/allergens - Crear (Admin)
router.post('/', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('icon').notEmpty().withMessage('El icono es obligatorio')
], verifyErrors, allergenController.createAllergen);

// PUT /api/allergens/:id - Actualizar (Admin)
router.put('/:id', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio')
], verifyErrors, allergenController.updateAllergen);

// DELETE /api/allergens/:id - Eliminar (Admin)
router.delete('/:id', checkAuth, checkAdmin, allergenController.deleteAllergen);

module.exports = router;
