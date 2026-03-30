// src/Pages/Admin/ProductAdmin.jsx
import { useState, useEffect } from 'react';
import { productService, categoryService, allergenService } from '../../services/api';
import '../../styles/AdminShared.css';

const EMOJIS = ['☕','🥛','🍫','🍵','🍊','🧁','🥐','🍞','🥪','🥗','🌯','🍪','💧','🍓','🍦','🥚','🍵','🫘','🍷','🥖'];

const EMPTY_FORM = { name: '', price: '', image: '☕', category: '', allergens: [], stock: '', active: true, ingredients: '' };

const ProductAdmin = () => {
    const [products, setProducts]           = useState([]);
    const [categories, setCategories]       = useState([]);
    const [allergens, setAllergens]         = useState([]);
    const [loading, setLoading]             = useState(true);
    const [showForm, setShowForm]           = useState(false);
    const [editTarget, setEditTarget]       = useState(null);
    const [form, setForm]                   = useState(EMPTY_FORM);
    const [errors, setErrors]               = useState({});
    const [saving, setSaving]               = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [filterCat, setFilterCat]         = useState('all');
    const [search, setSearch]               = useState('');
    const [apiError, setApiError]           = useState('');

    const loadProducts = async () => {
        try {
            setLoading(true);
            const data = await productService.getAllAdmin();
            setProducts(data.products || []);
        } catch (err) {
            console.error('Error cargando productos:', err);
            setApiError('Error al cargar productos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProducts();
        categoryService.getAll()
            .then(data => setCategories(data.categories || []))
            .catch(() => setCategories([]));
        allergenService.getAll()
            .then(data => setAllergens(data.allergens || []))
            .catch(() => setAllergens([]));
    }, []);

    const openCreate = () => { setEditTarget(null); setForm(EMPTY_FORM); setErrors({}); setApiError(''); setShowForm(true); };
    const openEdit   = (p) => {
        setEditTarget(p);
        setForm({
            name:        p.name,
            price:       String(p.price),
            image:       p.image,
            category:    p.category,
            allergens:   [...(p.allergens || [])],
            stock:       String(p.stock ?? ''),
            active:      p.active,
            ingredients: p.ingredients || ''
        });
        setErrors({}); setApiError(''); setShowForm(true);
    };

    const validate = () => {
        const e = {};
        if (!form.name.trim())          e.name        = 'Requerido';
        if (!form.price || isNaN(form.price) || Number(form.price) <= 0) e.price = 'Precio inválido';
        if (!form.category)             e.category    = 'Selecciona categoría';
        if (form.stock !== '' && (isNaN(form.stock) || Number(form.stock) < 0)) e.stock = 'Stock inválido';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) return;
        setSaving(true);
        try {
            const payload = {
                name:        form.name.trim(),
                price:       Number(form.price),
                image:       form.image,
                category:    form.category,
                allergens:   form.allergens,
                ingredients: form.ingredients,
                stock:       form.stock !== '' ? Number(form.stock) : null,
                active:      form.active
            };
            if (!editTarget) {
                await productService.create(payload);
            } else {
                await productService.update(editTarget.id, payload);
            }
            setShowForm(false);
            await loadProducts();
        } catch (err) {
            const msg = err?.response?.data?.error || 'Error al guardar';
            setErrors(prev => ({ ...prev, _global: msg }));
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = async (p) => {
        try {
            await productService.toggleAvailability(p.id, !p.active);
            await loadProducts();
        } catch (err) {
            setApiError(err?.response?.data?.error || 'Error al cambiar disponibilidad');
        }
    };

    const handleDelete = async (p) => {
        try {
            await productService.delete(p.id);
            setDeleteConfirm(null);
            await loadProducts();
        } catch (err) {
            setDeleteConfirm(null);
            setApiError(err?.response?.data?.error || 'Error al eliminar producto');
        }
    };

    const handleResetStock = async () => {
        if (!confirm('¿Resetear el stock diario de todos los productos?')) return;
        try {
            await productService.resetDailyStock();
            await loadProducts();
        } catch (err) {
            setApiError('Error al resetear stock');
        }
    };

    const toggleAllergen = (id) => {
        setForm(prev => ({
            ...prev,
            allergens: prev.allergens.includes(id)
                ? prev.allergens.filter(a => a !== id)
                : [...prev.allergens, id]
        }));
    };

    const alInfo   = (id) => allergens.find(a => a.id === id);
    const catLabel = (id) => categories.find(c => c.id === id)?.name || id;

    const filtered = products
        .filter(p => filterCat === 'all' || p.category === filterCat)
        .filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="admin-view">
            <div className="view-header">
                <div>
                    <h2 className="view-title">🍽️ Menú & Stock</h2>
                    <p className="view-subtitle">Productos, alérgenos y stock diario</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn-admin-secondary" onClick={handleResetStock}>🔄 Reset stock</button>
                    <button className="btn-admin-primary" onClick={openCreate}>+ Nuevo</button>
                </div>
            </div>

            {apiError && (
                <div className="api-error-banner" onClick={() => setApiError('')}>
                    ⚠️ {apiError}
                </div>
            )}

            <div className="stats-row">
                <div className="stat-card"><span className="stat-num">{products.length}</span><span className="stat-label">Productos</span></div>
                <div className="stat-card"><span className="stat-num">{products.filter(p => p.active).length}</span><span className="stat-label">Disponibles</span></div>
                <div className="stat-card"><span className="stat-num">{products.reduce((s, p) => s + (p.stock || 0), 0)}</span><span className="stat-label">Unidades</span></div>
            </div>

            <div className="admin-search-wrap">
                <span className="search-icon-admin">🔍</span>
                <input type="text" className="admin-search" placeholder="Buscar producto..."
                    value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            <div className="cat-filter-row">
                <button className={`cat-pill ${filterCat === 'all' ? 'active' : ''}`} onClick={() => setFilterCat('all')}>Todos</button>
                {categories.map(c => (
                    <button key={c.id} className={`cat-pill ${filterCat === c.id ? 'active' : ''}`} onClick={() => setFilterCat(c.id)}>
                        {c.icon} {c.name}
                    </button>
                ))}
            </div>

            <div className="admin-table-wrap">
                {loading ? (
                    <div className="table-empty">Cargando...</div>
                ) : (
                    <table className="admin-table">
                        <thead>
                            <tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Alérgenos</th><th>Estado</th><th>Acciones</th></tr>
                        </thead>
                        <tbody>
                            {filtered.map(p => (
                                <tr key={p.id} className={!p.active ? 'row-inactive' : ''}>
                                    <td><span className="table-icon">{p.image}</span><strong>{p.name}</strong></td>
                                    <td className="text-muted">{catLabel(p.category)}</td>
                                    <td><strong>{Number(p.price).toFixed(2)} €</strong></td>
                                    <td>
                                        <span className={`stock-badge ${(p.stock || 0) <= 5 ? 'stock-low' : ''}`}>
                                            {(p.stock || 0) <= 5 && p.stock !== null ? '⚠️ ' : ''}{p.stock ?? '∞'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="allergen-icons">
                                            {!p.allergens || p.allergens.length === 0
                                                ? <span className="no-al">—</span>
                                                : p.allergens.map(id => (
                                                    <span key={id} title={alInfo(id)?.name}>{alInfo(id)?.icon}</span>
                                                ))
                                            }
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`table-badge ${p.active ? 'badge-active' : 'badge-inactive'}`}>
                                            {p.active ? '✅ Activo' : '⏸️ Inactivo'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-table-edit"   onClick={() => openEdit(p)}>Editar</button>
                                            <button className="btn-table-toggle" onClick={() => handleToggle(p)}>
                                                {p.active ? 'Pausar' : 'Activar'}
                                            </button>
                                            <button className="btn-table-delete" onClick={() => { setApiError(''); setDeleteConfirm(p); }}>Eliminar</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {!loading && filtered.length === 0 && <div className="table-empty">No hay productos.</div>}
            </div>

            {/* Form Modal */}
            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="admin-modal admin-modal-lg" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">{editTarget ? 'Editar producto' : 'Nuevo producto'}</h3>

                        {errors._global && <div className="api-error-banner">{errors._global}</div>}

                        <div className="form-row-2">
                            <div className="form-group">
                                <label className="form-lbl">Nombre</label>
                                <input className={`admin-input ${errors.name ? 'input-error' : ''}`}
                                    value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="Ej: Café Espresso" />
                                {errors.name && <span className="input-error-msg">{errors.name}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-lbl">Categoría</label>
                                <select className={`admin-select ${errors.category ? 'input-error' : ''}`}
                                    value={form.category} onChange={e => setForm(p => ({...p, category: e.target.value}))}>
                                    <option value="">Seleccionar...</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                                </select>
                                {errors.category && <span className="input-error-msg">{errors.category}</span>}
                            </div>
                        </div>

                        <div className="form-row-3">
                            <div className="form-group">
                                <label className="form-lbl">Precio (€)</label>
                                <input type="number" min="0" step="0.01" className={`admin-input ${errors.price ? 'input-error' : ''}`}
                                    value={form.price} onChange={e => setForm(p => ({...p, price: e.target.value}))} placeholder="0.00" />
                                {errors.price && <span className="input-error-msg">{errors.price}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-lbl">Stock diario</label>
                                <input type="number" min="0" className={`admin-input ${errors.stock ? 'input-error' : ''}`}
                                    value={form.stock} onChange={e => setForm(p => ({...p, stock: e.target.value}))} placeholder="50 (vacío = ilimitado)" />
                                {errors.stock && <span className="input-error-msg">{errors.stock}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-lbl">Emoji</label>
                                <select className="admin-select" value={form.image} onChange={e => setForm(p => ({...p, image: e.target.value}))}>
                                    {EMOJIS.map((em, i) => <option key={i} value={em}>{em}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-lbl">Ingredientes <span className="optional">(separados por coma)</span></label>
                            <textarea className="admin-textarea"
                                rows={2} value={form.ingredients}
                                onChange={e => setForm(p => ({...p, ingredients: e.target.value}))}
                                placeholder="Ej: Café arábica, leche entera, azúcar..." />
                        </div>

                        <div className="form-group">
                            <label className="form-lbl">Alérgenos</label>
                            <div className="allergen-selector">
                                {allergens.map(al => (
                                    <div
                                        key={al.id}
                                        className={`al-chip ${form.allergens.includes(al.id) ? 'selected' : ''}`}
                                        onClick={() => toggleAllergen(al.id)}
                                    >
                                        {al.icon} {al.name}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-lbl toggle-label">
                                <span>Disponible</span>
                                <div className={`toggle-switch ${form.active ? 'on' : ''}`} onClick={() => setForm(p => ({...p, active: !p.active}))}>
                                    <div className="toggle-knob" />
                                </div>
                            </label>
                        </div>

                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setShowForm(false)} disabled={saving}>Cancelar</button>
                            <button className="btn-modal-save"   onClick={handleSave} disabled={saving}>
                                {saving ? 'Guardando...' : (editTarget ? 'Guardar cambios' : 'Crear producto')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="admin-modal admin-modal-sm" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">¿Eliminar producto?</h3>
                        <p className="modal-hint">Se eliminará <strong>{deleteConfirm.name}</strong> del catálogo.</p>
                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setDeleteConfirm(null)}>Cancelar</button>
                            <button className="btn-modal-delete" onClick={() => handleDelete(deleteConfirm)}>Eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductAdmin;
