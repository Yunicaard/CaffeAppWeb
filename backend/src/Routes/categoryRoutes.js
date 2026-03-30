// src/Routes/categoryRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth, checkAdmin } = require('../Middlewares/auth.middleware');
const categoryController = require('../Controllers/category.controller');

// GET /api/categories - Obtener todas (Público)
router.get('/', categoryController.getAllCategories);

// POST /api/categories - Crear (Admin)
router.post('/', checkAuth, checkAdmin, [
    body('id').trim().notEmpty().withMessage('El ID es obligatorio'),
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('icon').notEmpty().withMessage('El icono es obligatorio')
], verifyErrors, categoryController.createCategory);

// PUT /api/categories/:id - Actualizar (Admin)
router.put('/:id', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio')
], verifyErrors, categoryController.updateCategory);

// DELETE /api/categories/:id - Eliminar (Admin)
router.delete('/:id', checkAuth, checkAdmin, categoryController.deleteCategory);

module.exports = router;
