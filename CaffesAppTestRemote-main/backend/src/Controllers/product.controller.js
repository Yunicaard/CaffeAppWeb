// src/Controllers/product.controller.js
const supabase = require('../Config/supabase');

// ============================================
// OBTENER TODOS LOS PRODUCTOS (Público)
// ============================================
const getAllProducts = async (req, res) => {
    try {
        // Obtener productos disponibles
        const { data: products, error } = await supabase
            .from('product')
            .select(`
                id, name, description, price, image, category_id, available,
                max_stock, current_stock
            `)
            .eq('available', true)
            .order('name');

        if (error) throw error;

        // Para cada producto, obtener alérgenos, ingredientes y extras
        const productsWithDetails = await Promise.all(
            products.map(async (product) => {
                // Alérgenos
                const { data: allergens } = await supabase
                    .from('product_allergen')
                    .select('allergen_id')
                    .eq('product_id', product.id);

                // Ingredientes
                const { data: ingredients } = await supabase
                    .from('product_ingredient')
                    .select('id, name, removable')
                    .eq('product_id', product.id);

                // Extras
                const { data: extras } = await supabase
                    .from('product_extra')
                    .select('id, name, price, icon')
                    .eq('product_id', product.id);

                return {
                    id: product.id,
                    name: product.name,
                    description: product.description,
                    price: parseFloat(product.price),
                    image: product.image,
                    category: product.category_id,
                    available: product.available,
                    allergens: allergens ? allergens.map(a => a.allergen_id) : [],
                    ingredients: ingredients || [],
                    extras: extras ? extras.map(e => ({
                        id: e.id.toString(),
                        name: e.name,
                        price: parseFloat(e.price),
                        icon: e.icon
                    })) : [],
                    stock: product.max_stock ? {
                        max: product.max_stock,
                        current: product.current_stock
                    } : null
                };
            })
        );

        res.json({ success: true, products: productsWithDetails });

    } catch (error) {
        console.error('Error obteniendo productos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER PRODUCTO POR ID (Público)
// ============================================
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        const { data: product, error } = await supabase
            .from('product')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !product) {
            return res.status(404).json({ success: false, error: 'Producto no encontrado' });
        }

        // Alérgenos
        const { data: allergens } = await supabase
            .from('product_allergen')
            .select('allergen_id')
            .eq('product_id', id);

        // Ingredientes
        const { data: ingredients } = await supabase
            .from('product_ingredient')
            .select('id, name, removable')
            .eq('product_id', id);

        // Extras
        const { data: extras } = await supabase
            .from('product_extra')
            .select('id, name, price, icon')
            .eq('product_id', id);

        res.json({
            success: true,
            product: {
                id: product.id,
                name: product.name,
                description: product.description,
                price: parseFloat(product.price),
                image: product.image,
                category: product.category_id,
                available: product.available,
                allergens: allergens ? allergens.map(a => a.allergen_id) : [],
                ingredients: ingredients ? ingredients.map(i => ({
                    id: i.id.toString(),
                    name: i.name,
                    removable: i.removable
                })) : [],
                extras: extras ? extras.map(e => ({
                    id: e.id.toString(),
                    name: e.name,
                    price: parseFloat(e.price),
                    icon: e.icon
                })) : [],
                stock: product.max_stock ? {
                    max: product.max_stock,
                    current: product.current_stock
                } : null
            }
        });

    } catch (error) {
        console.error('Error obteniendo producto:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER TODOS LOS PRODUCTOS (Admin) — con alérgenos e ingredientes
// ============================================
const getAllProductsAdmin = async (req, res) => {
    try {
        const { data: products, error } = await supabase
            .from('product')
            .select('*')
            .order('id');

        if (error) throw error;

        const productsFormatted = await Promise.all(
            products.map(async (p) => {
                const { data: allergens } = await supabase
                    .from('product_allergen')
                    .select('allergen_id')
                    .eq('product_id', p.id);

                const { data: ingredients } = await supabase
                    .from('product_ingredient')
                    .select('name')
                    .eq('product_id', p.id);

                return {
                    id: p.id,
                    name: p.name,
                    description: p.description || '',
                    price: parseFloat(p.price),
                    image: p.image,
                    category: p.category_id,
                    allergens: allergens ? allergens.map(a => a.allergen_id) : [],
                    ingredients: ingredients ? ingredients.map(i => i.name).join(', ') : '',
                    stock: p.max_stock ?? p.current_stock ?? 0,
                    active: p.available
                };
            })
        );

        res.json({ success: true, products: productsFormatted });

    } catch (error) {
        console.error('Error obteniendo productos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CREAR PRODUCTO (Admin)
// ============================================
const createProduct = async (req, res) => {
    try {
        const {
            name, description, price, image, category,
            allergens, ingredients, extras, stock, active
        } = req.body;

        // stock puede venir como número o como maxStock (retrocompatibilidad)
        const stockValue = stock !== undefined ? parseInt(stock) : null;

        const { data: product, error } = await supabase
            .from('product')
            .insert({
                name,
                description: description || null,
                price,
                image: image || '🍽️',
                category_id: category,
                available: active !== undefined ? active : true,
                max_stock: stockValue,
                current_stock: stockValue
            })
            .select()
            .single();

        if (error) throw error;

        // Añadir alérgenos
        if (allergens && allergens.length > 0) {
            const productAllergens = allergens.map(allergenId => ({
                product_id: product.id,
                allergen_id: allergenId
            }));
            await supabase.from('product_allergen').insert(productAllergens);
        }

        // Añadir ingredientes — acepta string CSV o array de objetos
        if (ingredients) {
            const ingredientList = typeof ingredients === 'string'
                ? ingredients.split(',').map(s => s.trim()).filter(Boolean)
                : (Array.isArray(ingredients) ? ingredients : []);

            if (ingredientList.length > 0) {
                const rows = ingredientList.map(item => ({
                    product_id: product.id,
                    name: typeof item === 'string' ? item : item.name,
                    removable: typeof item === 'object' ? (item.removable || false) : false
                }));
                await supabase.from('product_ingredient').insert(rows);
            }
        }

        // Añadir extras (solo cuando vienen como array de objetos)
        if (extras && Array.isArray(extras) && extras.length > 0) {
            const productExtras = extras.map(ext => ({
                product_id: product.id,
                name: ext.name,
                price: ext.price,
                icon: ext.icon || '➕'
            }));
            await supabase.from('product_extra').insert(productExtras);
        }

        res.status(201).json({
            success: true,
            message: 'Producto creado correctamente',
            product: { id: product.id }
        });

    } catch (error) {
        console.error('Error creando producto:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ACTUALIZAR PRODUCTO (Admin)
// ============================================
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, image, category, allergens, ingredients, extras, stock, active } = req.body;

        const updateData = { name, description, price, image, category_id: category };
        if (active !== undefined) updateData.available = active;
        if (stock !== undefined) {
            const stockValue = parseInt(stock);
            updateData.max_stock = stockValue;
            updateData.current_stock = stockValue;
        }

        // Actualizar producto base
        const { error } = await supabase
            .from('product')
            .update(updateData)
            .eq('id', id);

        if (error) throw error;

        // Actualizar alérgenos
        if (allergens !== undefined) {
            await supabase.from('product_allergen').delete().eq('product_id', id);
            if (allergens.length > 0) {
                const productAllergens = allergens.map(allergenId => ({
                    product_id: parseInt(id),
                    allergen_id: allergenId
                }));
                await supabase.from('product_allergen').insert(productAllergens);
            }
        }

        // Actualizar ingredientes — acepta string CSV o array de objetos
        if (ingredients !== undefined) {
            await supabase.from('product_ingredient').delete().eq('product_id', id);
            const ingredientList = typeof ingredients === 'string'
                ? ingredients.split(',').map(s => s.trim()).filter(Boolean)
                : (Array.isArray(ingredients) ? ingredients : []);
            if (ingredientList.length > 0) {
                const rows = ingredientList.map(item => ({
                    product_id: parseInt(id),
                    name: typeof item === 'string' ? item : item.name,
                    removable: typeof item === 'object' ? (item.removable || false) : false
                }));
                await supabase.from('product_ingredient').insert(rows);
            }
        }

        // Actualizar extras
        if (extras !== undefined) {
            await supabase.from('product_extra').delete().eq('product_id', id);
            if (extras.length > 0) {
                const productExtras = extras.map(ext => ({
                    product_id: parseInt(id),
                    name: ext.name,
                    price: ext.price,
                    icon: ext.icon || '➕'
                }));
                await supabase.from('product_extra').insert(productExtras);
            }
        }

        res.json({ success: true, message: 'Producto actualizado correctamente' });

    } catch (error) {
        console.error('Error actualizando producto:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CAMBIAR DISPONIBILIDAD (Admin)
// ============================================
const toggleAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const { available } = req.body;

        const { error } = await supabase
            .from('product')
            .update({ available })
            .eq('id', id);

        if (error) throw error;

        res.json({ 
            success: true, 
            message: available ? 'Producto habilitado' : 'Producto deshabilitado' 
        });

    } catch (error) {
        console.error('Error cambiando disponibilidad:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// RESETEAR STOCK DIARIO (Admin)
// ============================================
const resetDailyStock = async (req, res) => {
    try {
        const { error } = await supabase.rpc('reset_daily_stock');

        if (error) throw error;

        res.json({ success: true, message: 'Stock reseteado correctamente' });

    } catch (error) {
        console.error('Error reseteando stock:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// ELIMINAR PRODUCTO (Admin)
// ============================================
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const { error } = await supabase
            .from('product')
            .delete()
            .eq('id', id);

        if (error) throw error;

        res.json({ success: true, message: 'Producto eliminado correctamente' });

    } catch (error) {
        console.error('Error eliminando producto:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

module.exports = {
    getAllProducts,
    getProductById,
    getAllProductsAdmin,
    createProduct,
    updateProduct,
    toggleAvailability,
    resetDailyStock,
    deleteProduct
};
