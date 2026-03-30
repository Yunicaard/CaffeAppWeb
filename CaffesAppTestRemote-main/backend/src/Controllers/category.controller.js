// src/Controllers/category.controller.js
const supabase = require('../Config/supabase');

// Obtener todas las categorías (Público)
const getAllCategories = async (req, res) => {
    try {
        const { data: categories, error } = await supabase
            .from('category')
            .select('*')
            .order('display_order');

        if (error) throw error;

        res.json({ success: true, categories });

    } catch (error) {
        console.error('Error obteniendo categorías:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Crear categoría (Admin)
const createCategory = async (req, res) => {
    try {
        const { id, name, icon, displayOrder } = req.body;

        const { data: category, error } = await supabase
            .from('category')
            .insert({ 
                id, 
                name, 
                icon, 
                display_order: displayOrder || 0 
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({ 
            success: true, 
            message: 'Categoría creada correctamente',
            category 
        });

    } catch (error) {
        console.error('Error creando categoría:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Actualizar categoría (Admin)
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, icon, displayOrder } = req.body;

        const { error } = await supabase
            .from('category')
            .update({ name, icon, display_order: displayOrder })
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Categoría actualizada correctamente' });

    } catch (error) {
        console.error('Error actualizando categoría:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// Eliminar categoría (Admin)
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const { error } = await supabase
            .from('category')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Categoría eliminada correctamente' });

    } catch (error) {
        console.error('Error eliminando categoría:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
