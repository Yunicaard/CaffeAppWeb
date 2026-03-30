// src/Routes/orderRoutes.js
const express = require('express');
const router  = express.Router();
const { body } = require('express-validator');
const { verifyErrors }          = require('../Middlewares/validator');
const { checkAuth, checkEmpleadoOrAdmin } = require('../Middlewares/auth.middleware');
const orderController = require('../Controllers/order.controller');

// GET /api/orders/can-order — Verificar si puede pedir (horario)
router.get('/can-order', checkAuth, orderController.checkCanOrder);

// POST /api/orders/create-payment-intent — Paso 1: crear PaymentIntent en Stripe
// Verifica disponibilidad, calcula total y devuelve clientSecret al frontend
router.post('/create-payment-intent', checkAuth, [
    body('items').isArray({ min: 1 }).withMessage('El pedido debe tener al menos un producto'),
    body('items.*.productId').notEmpty().withMessage('El ID del producto es obligatorio'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('La cantidad debe ser al menos 1')
], verifyErrors, orderController.createPaymentIntent);

// POST /api/orders — Paso 2: verificar pago con Stripe y crear pedido
router.post('/', checkAuth, [
    body('items').isArray({ min: 1 }).withMessage('El pedido debe tener al menos un producto'),
    body('items.*.productId').notEmpty().withMessage('El ID del producto es obligatorio'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('La cantidad debe ser al menos 1')
], verifyErrors, orderController.createOrder);

// GET /api/orders/my-orders — Historial del usuario autenticado
router.get('/my-orders', checkAuth, orderController.getMyOrders);

// GET /api/orders/institution/:institutionId — Pedidos por institución (Empleado/Admin)
router.get('/institution/:institutionId', checkAuth, checkEmpleadoOrAdmin, orderController.getOrdersByInstitution);

// PATCH /api/orders/:id/status — Avanzar estado del pedido (Empleado/Admin)
router.patch('/:id/status', checkAuth, checkEmpleadoOrAdmin, [
    body('status').isIn(['ordered', 'preparing', 'prepared']).withMessage('Estado no válido')
], verifyErrors, orderController.updateOrderStatus);

// POST /api/orders/:id/print — Reimprimir ticket (Empleado/Admin)
router.post('/:id/print', checkAuth, checkEmpleadoOrAdmin, orderController.reprintOrderTicket);

module.exports = router;
