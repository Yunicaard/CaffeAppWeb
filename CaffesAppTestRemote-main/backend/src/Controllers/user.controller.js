// src/Controllers/user.controller.js
const supabase = require('../Config/supabase');
const bcrypt = require('bcryptjs');

// ============================================
// OBTENER TODOS LOS USUARIOS (Admin)
// ============================================
const getAllUsers = async (req, res) => {
    try {
        const { data: users, error } = await supabase
            .from('users')
            .select(`
                id, name, surname, email, role, shift, course, profile_icon, created_at,
                institution:institution_id (id, name)
            `)
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json({ success: true, users });

    } catch (error) {
        console.error('Error obteniendo usuarios:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER EMPLEADOS (Admin) — filtrable por ?institution_id=
// ============================================
const getEmployees = async (req, res) => {
    try {
        const { institution_id } = req.query;

        let query = supabase
            .from('users')
            .select(`
                id, name, surname, email, role, active, created_at,
                institution:institution_id (id, name)
            `)
            .eq('role', 'empleado')
            .order('name');

        if (institution_id) {
            query = query.eq('institution_id', parseInt(institution_id));
        }

        const { data: users, error } = await query;

        if (error) throw error;

        const employees = users.map(u => ({
            id: u.id,
            nombre: u.name,
            apellidos: u.surname,
            email: u.email,
            institution: u.institution,
            active: u.active !== undefined ? u.active : true
        }));

        res.json({ success: true, employees });

    } catch (error) {
        console.error('Error obteniendo empleados:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER USUARIOS POR ROL (Admin)
// ============================================
const getUsersByRole = async (req, res) => {
    try {
        const { role } = req.params;

        const { data: users, error } = await supabase
            .from('users')
            .select(`
                id, name, surname, email, role, shift, course, profile_icon,
                institution:institution_id (id, name)
            `)
            .eq('role', role);

        if (error) throw error;

        res.json({ success: true, users });

    } catch (error) {
        console.error('Error obteniendo usuarios por rol:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER USUARIOS POR INSTITUCIÓN (Admin)
// ============================================
const getUsersByInstitution = async (req, res) => {
    try {
        const { institutionId } = req.params;

        const { data: users, error } = await supabase
            .from('users')
            .select(`
                id, name, surname, email, role, shift, course, profile_icon,
                institution:institution_id (id, name)
            `)
            .eq('institution_id', institutionId);

        if (error) throw error;

        res.json({ success: true, users });

    } catch (error) {
        console.error('Error obteniendo usuarios por institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CREAR EMPLEADO (Admin)
// ============================================
const createEmployee = async (req, res) => {
    try {
        const { nombre, apellidos, email, password, institution_id } = req.body;

        // Verificar email único
        const { data: existing } = await supabase
            .from('users')
            .select('id')
            .eq('email', email.toLowerCase())
            .single();

        if (existing) {
            return res.status(400).json({ success: false, error: 'El email ya está registrado' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const { data: employee, error } = await supabase
            .from('users')
            .insert({
                institution_id: parseInt(institution_id),
                name: nombre,
                surname: apellidos,
                email: email.toLowerCase(),
                password: hashedPassword,
                role: 'empleado',
                profile_icon: '👨‍🍳'
            })
            .select(`
                id, name, surname, email, role, active,
                institution:institution_id (id, name)
            `)
            .single();

        if (error) throw error;

        res.status(201).json({
            success: true,
            message: 'Empleado creado correctamente',
            employee: {
                id: employee.id,
                nombre: employee.name,
                apellidos: employee.surname,
                email: employee.email,
                institution: employee.institution,
                active: employee.active !== undefined ? employee.active : true
            }
        });

    } catch (error) {
        console.error('Error creando empleado:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ACTUALIZAR EMPLEADO (Admin)
// ============================================
const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, apellidos, email, institution_id, password } = req.body;

        const updateData = {
            name: nombre,
            surname: apellidos,
            email: email.toLowerCase(),
            institution_id: parseInt(institution_id)
        };

        // Solo actualizar contraseña si se proporcionó
        if (password && password.trim().length > 0) {
            updateData.password = await bcrypt.hash(password, 10);
        }

        const { error } = await supabase
            .from('users')
            .update(updateData)
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Empleado actualizado correctamente' });

    } catch (error) {
        console.error('Error actualizando empleado:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ACTIVAR / DESACTIVAR USUARIO (Admin)
// NOTA: requiere columna 'active' en tabla users:
//   ALTER TABLE users ADD COLUMN active BOOLEAN DEFAULT TRUE;
// ============================================
const toggleUserActive = async (req, res) => {
    try {
        const { id } = req.params;

        // Obtener estado actual
        const { data: user, error: fetchError } = await supabase
            .from('users')
            .select('active')
            .eq('id', id)
            .single();

        if (fetchError || !user) {
            return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
        }

        const newActive = user.active !== undefined ? !user.active : false;

        const { error } = await supabase
            .from('users')
            .update({ active: newActive })
            .eq('id', id);

        if (error) throw error;

        res.json({
            success: true,
            message: newActive ? 'Empleado activado' : 'Empleado desactivado',
            active: newActive
        });

    } catch (error) {
        console.error('Error cambiando estado usuario:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CAMBIAR TURNO (Usuario)
// ============================================
const changeShift = async (req, res) => {
    try {
        const { id } = req.params;
        const { turno } = req.body;

        // Verificar que es el mismo usuario
        if (parseInt(id) !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'No autorizado' });
        }

        // Verificar cooldown de 24h
        const { data: user } = await supabase
            .from('users')
            .select('last_shift_change')
            .eq('id', id)
            .single();

        if (user.last_shift_change) {
            const lastChange = new Date(user.last_shift_change);
            const now = new Date();
            const hoursDiff = (now - lastChange) / (1000 * 60 * 60);

            if (hoursDiff < 24) {
                const hoursLeft = Math.ceil(24 - hoursDiff);
                return res.status(400).json({
                    success: false,
                    error: `Debes esperar ${hoursLeft} horas más para cambiar de turno`
                });
            }
        }

        // Actualizar turno
        const { error } = await supabase
            .from('users')
            .update({
                shift: turno,
                last_shift_change: new Date().toISOString()
            })
            .eq('id', id);

        if (error) throw error;

        res.json({
            success: true,
            message: 'Turno actualizado correctamente',
            lastShiftChange: new Date().toISOString()
        });

    } catch (error) {
        console.error('Error cambiando turno:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CAMBIAR ICONO DE PERFIL (Usuario)
// ============================================
const changeProfileIcon = async (req, res) => {
    try {
        const { id } = req.params;
        const { profileIcon } = req.body;

        if (parseInt(id) !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'No autorizado' });
        }

        const { error } = await supabase
            .from('users')
            .update({ profile_icon: profileIcon })
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Icono actualizado correctamente' });

    } catch (error) {
        console.error('Error cambiando icono:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ACTUALIZAR ALÉRGENOS (Usuario)
// ============================================
const updateAllergens = async (req, res) => {
    try {
        const { id } = req.params;
        const { alergenos } = req.body;

        if (parseInt(id) !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'No autorizado' });
        }

        // Eliminar alérgenos actuales
        await supabase
            .from('user_allergen')
            .delete()
            .eq('user_id', id);

        // Insertar nuevos
        if (alergenos && alergenos.length > 0) {
            const userAllergens = alergenos.map(allergenId => ({
                user_id: parseInt(id),
                allergen_id: allergenId
            }));

            await supabase
                .from('user_allergen')
                .insert(userAllergens);
        }

        res.json({ success: true, message: 'Alérgenos actualizados correctamente' });

    } catch (error) {
        console.error('Error actualizando alérgenos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CANJEAR CÓDIGO PROFESOR (Usuario)
// ============================================
const redeemCode = async (req, res) => {
    try {
        const { id } = req.params;
        const { codigo } = req.body;

        if (parseInt(id) !== req.user.id) {
            return res.status(403).json({ success: false, error: 'No autorizado' });
        }

        // Verificar código
        const { data: roleCode } = await supabase
            .from('role_code')
            .select('*')
            .eq('code', codigo)
            .eq('active', true)
            .single();

        if (!roleCode) {
            return res.status(400).json({ success: false, error: 'Código inválido o ya utilizado' });
        }

        // Actualizar rol del usuario usando el rol definido en el código
        const { error } = await supabase
            .from('users')
            .update({ role: roleCode.role, shift: null })
            .eq('id', id);

        if (error) throw error;

        // Marcar código como usado (un código solo se puede canjear una vez)
        await supabase
            .from('role_code')
            .update({ active: false })
            .eq('id', roleCode.id);

        const roleLabels = { profesor: 'Profesor', pas: 'PAS' };
        const label = roleLabels[roleCode.role] || roleCode.role;

        res.json({
            success: true,
            message: `Código canjeado correctamente. Ahora eres ${label}`,
            newRole: roleCode.role
        });

    } catch (error) {
        console.error('Error canjeando código:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ELIMINAR USUARIO (Admin)
// ============================================
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Usuario eliminado correctamente' });

    } catch (error) {
        console.error('Error eliminando usuario:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    getAllUsers,
    getEmployees,
    getUsersByRole,
    getUsersByInstitution,
    createEmployee,
    updateEmployee,
    toggleUserActive,
    changeShift,
    changeProfileIcon,
    updateAllergens,
    redeemCode,
    deleteUser
};
