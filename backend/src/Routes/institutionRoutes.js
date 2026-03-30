// src/Routes/institutionRoutes.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { verifyErrors } = require('../Middlewares/validator');
const { checkAuth, checkAdmin } = require('../Middlewares/auth.middleware');
const institutionController = require('../Controllers/institution.controller');

// GET /api/institutions - Obtener activas (Público)
router.get('/', institutionController.getActiveInstitutions);

// GET /api/institutions/all - Obtener todas con conteo de empleados (Admin)
router.get('/all', checkAuth, checkAdmin, institutionController.getAllInstitutions);

// GET /api/institutions/:id - Obtener por ID (Admin)
router.get('/:id', checkAuth, checkAdmin, institutionController.getInstitutionById);

// POST /api/institutions - Crear (Admin)
router.post('/', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio')
], verifyErrors, institutionController.createInstitution);

// PUT /api/institutions/:id - Actualizar nombre (Admin)
router.put('/:id', checkAuth, checkAdmin, [
    body('name').trim().notEmpty().withMessage('El nombre es obligatorio')
], verifyErrors, institutionController.updateInstitution);

// PATCH /api/institutions/:id/toggle - Activar / desactivar (Admin)
router.patch('/:id/toggle', checkAuth, checkAdmin, institutionController.toggleInstitution);

// DELETE /api/institutions/:id - Eliminar (Admin) — 409 si tiene empleados
router.delete('/:id', checkAuth, checkAdmin, institutionController.deleteInstitution);

module.exports = router;
