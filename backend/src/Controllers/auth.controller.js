// src/Controllers/auth.controller.js
const supabase = require('../Config/supabase');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const crypto   = require('crypto');
const { sendPasswordResetEmail, sendVerificationEmail } = require('../utils/email');

// ============================================
// REGISTRO
// ============================================
const register = async (req, res) => {
    try {
        const {
            nombre,
            apellidos,
            email,
            password,
            curso,
            institucion,
            turno,
            alergenos,
            profileIcon
        } = req.body;

        // Verificar si el email ya existe
        const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('email', email.toLowerCase())
            .single();

        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'El email ya está registrado'
            });
        }

        // Hash de la contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        // Crear usuario
        const { data: newUser, error: userError } = await supabase
            .from('users')
            .insert({
                institution_id: parseInt(institucion),
                name: nombre,
                surname: apellidos,
                email: email.toLowerCase(),
                password: hashedPassword,
                course: curso,
                shift: turno,
                role: 'alumno',
                profile_icon: profileIcon || '☕'
            })
            .select()
            .single();

        if (userError) {
            console.error('Error creando usuario:', userError);
            return res.status(500).json({
                success: false,
                error: 'Error al crear el usuario'
            });
        }

        // Añadir alérgenos si se proporcionaron
        if (alergenos && alergenos.length > 0) {
            const userAllergens = alergenos.map(allergenId => ({
                user_id: newUser.id,
                allergen_id: allergenId
            }));

            await supabase
                .from('user_allergen')
                .insert(userAllergens);
        }

        // Generar token
        const token = jwt.sign(
            {
                id: newUser.id,
                email: newUser.email,
                role: newUser.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        // Obtener datos de institución
        const { data: institution } = await supabase
            .from('institution')
            .select('id, name')
            .eq('id', newUser.institution_id)
            .single();

        // Enviar email de verificación (asíncrono — no bloquea el registro)
        const verificationToken = crypto.randomBytes(32).toString('hex');
        await supabase
            .from('users')
            .update({ email_verification_token: verificationToken })
            .eq('id', newUser.id);

        sendVerificationEmail({
            to:     newUser.email,
            nombre: newUser.name,
            token:  verificationToken
        }).catch(err => console.error('[Email] Error enviando verificación:', err.message));

        res.status(201).json({
            success: true,
            token,
            emailSent: true,
            user: {
                id:           newUser.id,
                nombre:       newUser.name,
                apellidos:    newUser.surname,
                email:        newUser.email,
                role:         newUser.role,
                turno:        newUser.shift,
                curso:        newUser.course,
                institucion:  institution,
                profileIcon:  newUser.profile_icon,
                alergenos:    alergenos || [],
                emailVerified: false
            }
        });

    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
};

// ============================================
// LOGIN
// ============================================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Buscar usuario con institución
        const { data: user, error } = await supabase
            .from('users')
            .select(`
                *,
                institution:institution_id (id, name)
            `)
            .eq('email', email.toLowerCase())
            .single();

        if (error || !user) {
            return res.status(401).json({
                success: false,
                error: 'Credenciales incorrectas'
            });
        }

        // Verificar que la cuenta está activa
        if (user.active === false) {
            return res.status(403).json({
                success: false,
                error: 'Tu cuenta está desactivada. Contacta con el administrador.'
            });
        }

        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                error: 'Credenciales incorrectas'
            });
        }

        // Obtener alérgenos del usuario
        const { data: userAllergens } = await supabase
            .from('user_allergen')
            .select('allergen_id')
            .eq('user_id', user.id);

        const allergenIds = userAllergens ? userAllergens.map(ua => ua.allergen_id) : [];

        // Generar token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role,
                institutionId: user.institution_id
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                nombre: user.name,
                apellidos: user.surname,
                email: user.email,
                role: user.role,
                turno: user.shift,
                curso: user.course,
                institucion: user.institution,
                profileIcon: user.profile_icon,
                alergenos: allergenIds
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
};

// ============================================
// OBTENER PERFIL
// ============================================
const getProfile = async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from('users')
            .select(`
                *,
                institution:institution_id (id, name)
            `)
            .eq('id', req.user.id)
            .single();

        if (error || !user) {
            return res.status(404).json({
                success: false,
                error: 'Usuario no encontrado'
            });
        }

        // Obtener alérgenos
        const { data: userAllergens } = await supabase
            .from('user_allergen')
            .select('allergen_id')
            .eq('user_id', user.id);

        const allergenIds = userAllergens ? userAllergens.map(ua => ua.allergen_id) : [];

        res.json({
            success: true,
            user: {
                id: user.id,
                nombre: user.name,
                apellidos: user.surname,
                email: user.email,
                role: user.role,
                turno: user.shift,
                curso: user.course,
                institucion: user.institution,
                profileIcon: user.profile_icon,
                alergenos: allergenIds
            }
        });

    } catch (error) {
        console.error('Error obteniendo perfil:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
};

// ============================================
// CAMBIAR CONTRASEÑA
// ============================================
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Obtener usuario actual
        const { data: user } = await supabase
            .from('users')
            .select('password')
            .eq('id', req.user.id)
            .single();

        // Verificar contraseña actual
        const validPassword = await bcrypt.compare(currentPassword, user.password);
        if (!validPassword) {
            return res.status(400).json({
                success: false,
                error: 'La contraseña actual es incorrecta'
            });
        }

        // Hash nueva contraseña
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Actualizar
        await supabase
            .from('users')
            .update({ password: hashedPassword })
            .eq('id', req.user.id);

        res.json({
            success: true,
            message: 'Contraseña actualizada correctamente'
        });

    } catch (error) {
        console.error('Error cambiando contraseña:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor'
        });
    }
};

// ============================================
// SOLICITAR RECUPERACIÓN DE CONTRASEÑA
// ============================================
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const { data: user } = await supabase
            .from('users')
            .select('id, name, email')
            .eq('email', email.toLowerCase())
            .single();

        // Respuesta genérica siempre — no revelar si el email existe o no
        const genericResponse = {
            success: true,
            message: 'Si ese email está registrado, recibirás un enlace en breve.'
        };

        if (!user) return res.json(genericResponse);

        // Generar token seguro y guardarlo con expiración de 1 hora
        const token   = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();

        await supabase
            .from('users')
            .update({ reset_token: token, reset_token_expires: expires })
            .eq('id', user.id);

        await sendPasswordResetEmail({ to: user.email, nombre: user.name, token });

        res.json(genericResponse);

    } catch (error) {
        console.error('Error en forgot-password:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// RESTABLECER CONTRASEÑA CON TOKEN
// ============================================
const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        const { data: user } = await supabase
            .from('users')
            .select('id, reset_token, reset_token_expires')
            .eq('reset_token', token)
            .single();

        if (!user) {
            return res.status(400).json({ success: false, error: 'El enlace no es válido o ya fue usado.' });
        }

        if (new Date(user.reset_token_expires) < new Date()) {
            return res.status(400).json({ success: false, error: 'El enlace ha caducado. Solicita uno nuevo.' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await supabase
            .from('users')
            .update({
                password:             hashedPassword,
                reset_token:          null,
                reset_token_expires:  null
            })
            .eq('id', user.id);

        res.json({ success: true, message: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' });

    } catch (error) {
        console.error('Error en reset-password:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// VERIFICAR EMAIL CON TOKEN
// ============================================
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        const { data: user } = await supabase
            .from('users')
            .select('id, email_verified')
            .eq('email_verification_token', token)
            .single();

        if (!user) {
            return res.status(400).json({ success: false, error: 'El enlace de verificación no es válido.' });
        }

        if (user.email_verified) {
            return res.json({ success: true, message: 'Tu cuenta ya estaba verificada.' });
        }

        await supabase
            .from('users')
            .update({ email_verified: true, email_verification_token: null })
            .eq('id', user.id);

        res.json({ success: true, message: '¡Cuenta verificada correctamente! Ya puedes iniciar sesión.' });

    } catch (error) {
        console.error('Error en verify-email:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// GUARDAR FCM TOKEN
// ============================================
const saveFcmToken = async (req, res) => {
    try {
        const { fcmToken } = req.body;
        if (!fcmToken) return res.status(400).json({ success: false, error: 'fcmToken requerido' });

        const { error } = await supabase
            .from('users')
            .update({ fcm_token: fcmToken })
            .eq('id', req.user.id);

        if (error) throw error;

        res.json({ success: true, message: 'FCM token guardado' });
    } catch (error) {
        console.error('Error guardando FCM token:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    register,
    login,
    getProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    verifyEmail,
    saveFcmToken
};