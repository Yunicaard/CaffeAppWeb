// src/Middlewares/validator.js
const { validationResult } = require('express-validator');

const verifyErrors = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
        return res.status(400).json({ 
            success: false, 
            error: errors.array()[0].msg,
            errors: errors.array()
        });
    }
    
    next();
};

module.exports = { verifyErrors };
