// src/Controllers/allergen.controller.js
const supabase = require('../Config/supabase');

// Obtener todos los alérgenos (Público)
const getAllAllergens = async (req, res) => {
    try {
        const { data: allergens, error } = await supabase
            .from('allergen')
            .select('*')
            .order('id');

        if (error) throw error;

        res.json({ success: true, allergens });

    } catch (error) {
        console.error('Error obteniendo alérgenos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Obtener alérgeno por ID
const getAllergenById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data: allergen, error } = await supabase
            .from('allergen')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !allergen) {
            return res.status(404).json({ success: false, error: 'Alérgeno no encontrado' });
        }

        res.json({ success: true, allergen });

    } catch (error) {
        console.error('Error obteniendo alérgeno:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Crear alérgeno (Admin)
const createAllergen = async (req, res) => {
    try {
        const { name, icon } = req.body;

        const { data: allergen, error } = await supabase
            .from('allergen')
            .insert({ name, icon })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({ 
            success: true, 
            message: 'Alérgeno creado correctamente',
            allergen 
        });

    } catch (error) {
        console.error('Error creando alérgeno:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Actualizar alérgeno (Admin)
const updateAllergen = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, icon } = req.body;

        const { error } = await supabase
            .from('allergen')
            .update({ name, icon })
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Alérgeno actualizado correctamente' });

    } catch (error) {
        console.error('Error actualizando alérgeno:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Eliminar alérgeno (Admin)
const deleteAllergen = async (req, res) => {
    try {
        const { id } = req.params;

        const { error } = await supabase
            .from('allergen')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Alérgeno eliminado correctamente' });

    } catch (error) {
        console.error('Error eliminando alérgeno:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    getAllAllergens,
    getAllergenById,
    createAllergen,
    updateAllergen,
    deleteAllergen
};
