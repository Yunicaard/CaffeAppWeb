// src/Routes/productRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth, checkAdmin } = require('../Middlewares/auth.middleware');
const productController = require('../Controllers/product.controller');

// GET /api/products - Obtener todos los disponibles (Público)
router.get('/', productController.getAllProducts);

// GET /api/products/admin - Obtener todos (Admin)
router.get('/admin', checkAuth, checkAdmin, productController.getAllProductsAdmin);

// GET /api/products/:id - Obtener por ID (Público)
router.get('/:id', productController.getProductById);

// POST /api/products - Crear producto (Admin)
router.post('/', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('price').isFloat({ min: 0 }).withMessage('El precio debe ser un número positivo'),
    body('category').notEmpty().withMessage('La categoría es obligatoria')
], verifyErrors, productController.createProduct);

// PUT /api/products/:id - Actualizar producto (Admin)
router.put('/:id', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('price').isFloat({ min: 0 }).withMessage('El precio debe ser un número positivo')
], verifyErrors, productController.updateProduct);

// PATCH /api/products/:id/availability - Cambiar disponibilidad (Admin)
router.patch('/:id/availability', checkAuth, checkAdmin, [
    body('available').isBoolean().withMessage('Valor no válido')
], verifyErrors, productController.toggleAvailability);

// POST /api/products/reset-stock - Resetear stock diario (Admin)
router.post('/reset-stock', checkAuth, checkAdmin, productController.resetDailyStock);

// DELETE /api/products/:id - Eliminar producto (Admin)
router.delete('/:id', checkAuth, checkAdmin, productController.deleteProduct);

module.exports = router;
