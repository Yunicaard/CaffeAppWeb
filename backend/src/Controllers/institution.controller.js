// src/Controllers/institution.controller.js
const supabase = require('../Config/supabase');

// Obtener instituciones activas (Público)
const getActiveInstitutions = async (req, res) => {
    try {
        const { data: institutions, error } = await supabase
            .from('institution')
            .select('id, name')
            .eq('active', true)
            .order('name');

        if (error) throw error;

        res.json({ success: true, institutions });

    } catch (error) {
        console.error('Error obteniendo instituciones:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Obtener todas las instituciones con conteo de empleados (Admin)
const getAllInstitutions = async (req, res) => {
    try {
        const { data: institutions, error } = await supabase
            .from('institution')
            .select('*')
            .order('id');

        if (error) throw error;

        // Contar empleados por institución
        const institutionsWithCount = await Promise.all(
            institutions.map(async (inst) => {
                const { count } = await supabase
                    .from('users')
                    .select('id', { count: 'exact', head: true })
                    .eq('institution_id', inst.id)
                    .eq('role', 'empleado');

                return {
                    id: inst.id,
                    name: inst.name,
                    active: inst.active,
                    employeeCount: count || 0,
                    createdAt: inst.created_at
                        ? inst.created_at.slice(0, 10)
                        : null
                };
            })
        );

        res.json({ success: true, institutions: institutionsWithCount });

    } catch (error) {
        console.error('Error obteniendo instituciones:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Obtener institución por ID (Admin)
const getInstitutionById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data: institution, error } = await supabase
            .from('institution')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !institution) {
            return res.status(404).json({ success: false, error: 'Institución no encontrada' });
        }

        res.json({ success: true, institution });

    } catch (error) {
        console.error('Error obteniendo institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Crear institución (Admin)
const createInstitution = async (req, res) => {
    try {
        const { name, address, phone } = req.body;

        const { data: institution, error } = await supabase
            .from('institution')
            .insert({ name, address, phone })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({
            success: true,
            message: 'Institución creada correctamente',
            institution: {
                id: institution.id,
                name: institution.name,
                active: institution.active,
                employeeCount: 0,
                createdAt: institution.created_at
                    ? institution.created_at.slice(0, 10)
                    : null
            }
        });

    } catch (error) {
        console.error('Error creando institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Actualizar nombre de institución (Admin)
const updateInstitution = async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        const { error } = await supabase
            .from('institution')
            .update({ name })
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Institución actualizada correctamente' });

    } catch (error) {
        console.error('Error actualizando institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Activar / desactivar institución (Admin)
const toggleInstitution = async (req, res) => {
    try {
        const { id } = req.params;

        // Obtener estado actual
        const { data: inst, error: fetchError } = await supabase
            .from('institution')
            .select('active')
            .eq('id', id)
            .single();

        if (fetchError || !inst) {
            return res.status(404).json({ success: false, error: 'Institución no encontrada' });
        }

        const { error } = await supabase
            .from('institution')
            .update({ active: !inst.active })
            .eq('id', id);

        if (error) throw error;

        res.json({
            success: true,
            message: !inst.active ? 'Institución activada' : 'Institución desactivada',
            active: !inst.active
        });

    } catch (error) {
        console.error('Error cambiando estado institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Eliminar institución (Admin) — 409 si tiene empleados activos
const deleteInstitution = async (req, res) => {
    try {
        const { id } = req.params;

        // Verificar si tiene empleados
        const { count } = await supabase
            .from('users')
            .select('id', { count: 'exact', head: true })
            .eq('institution_id', id)
            .eq('role', 'empleado');

        if (count > 0) {
            return res.status(409).json({
                success: false,
                error: `No se puede eliminar: la institución tiene ${count} empleado(s) activo(s). Elimínalos primero.`
            });
        }

        const { error } = await supabase
            .from('institution')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Institución eliminada correctamente' });

    } catch (error) {
        console.error('Error eliminando institución:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    getActiveInstitutions,
    getAllInstitutions,
    getInstitutionById,
    createInstitution,
    updateInstitution,
    toggleInstitution,
    deleteInstitution
};
