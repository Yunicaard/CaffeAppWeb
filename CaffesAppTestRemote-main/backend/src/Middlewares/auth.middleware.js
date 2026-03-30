// src/Middlewares/auth.middleware.js
const jwt = require('jsonwebtoken');

// Verificar token JWT
const checkAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                success: false, 
                error: 'Token no proporcionado' 
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ 
            success: false, 
            error: 'Token inválido o expirado' 
        });
    }
};

// Verificar rol admin
const checkAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ 
            success: false, 
            error: 'Acceso denegado. Se requiere rol de administrador.' 
        });
    }
    next();
};

// Verificar rol empleado o admin
const checkEmpleadoOrAdmin = (req, res, next) => {
    if (req.user.role !== 'empleado' && req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Acceso denegado. Se requiere rol de empleado o administrador.'
        });
    }
    next();
};

// Verificar rol profesor, PAS o admin
const checkProfesorOrAdmin = (req, res, next) => {
    if (req.user.role !== 'profesor' && req.user.role !== 'pas' && req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Acceso denegado.'
        });
    }
    next();
};

module.exports = {
    checkAuth,
    checkAdmin,
    checkEmpleadoOrAdmin,
    checkProfesorOrAdmin
};
