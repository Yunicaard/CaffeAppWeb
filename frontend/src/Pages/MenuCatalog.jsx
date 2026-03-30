// src/pages/MenuCatalog.jsx
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { productService, categoryService } from '../services/api';
import '../styles/MenuCatalog.css';

const ALLERGEN_MAP = {
    1:  { name: 'Gluten',       icon: '🌾', color: '#D4A017' },
    2:  { name: 'Crustáceos',   icon: '🦐', color: '#E74C3C' },
    3:  { name: 'Huevos',       icon: '🥚', color: '#F39C12' },
    4:  { name: 'Pescado',      icon: '🐟', color: '#3498DB' },
    5:  { name: 'Cacahuetes',   icon: '🥜', color: '#C0793A' },
    6:  { name: 'Soja',         icon: '🫘', color: '#8BC34A' },
    7:  { name: 'Lácteos',      icon: '🥛', color: '#E8E8E8' },
    8:  { name: 'Frutos secos', icon: '🌰', color: '#795548' },
    9:  { name: 'Apio',         icon: '🥬', color: '#4CAF50' },
    10: { name: 'Mostaza',      icon: '🟡', color: '#FFEB3B' },
    11: { name: 'Sésamo',       icon: '🫓', color: '#D7CCC8' },
    12: { name: 'Sulfitos',     icon: '🍷', color: '#9C27B0' },
    13: { name: 'Altramuces',   icon: '🌿', color: '#66BB6A' },
    14: { name: 'Moluscos',     icon: '🐚', color: '#FF7043' },
};

const getCategoryIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('caliente')) return '☕';
    if (n.includes('fría') || n.includes('fria') || n.includes('frío') || n.includes('frio')) return '🧊';
    if (n.includes('bollerí') || n.includes('bolleri') || n.includes('pan')) return '🥐';
    if (n.includes('comida') || n.includes('plato') || n.includes('ensalada')) return '🥪';
    if (n.includes('postre') || n.includes('dulce') || n.includes('pastel')) return '🍰';
    return '🍽️';
};

const MenuCatalog = () => {
    const [products, setProducts]           = useState([]);
    const [categories, setCategories]       = useState([{ id: 'all', label: 'Todos', icon: '🍽️' }]);
    const [loading, setLoading]             = useState(true);
    const [error, setError]                 = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchTerm, setSearchTerm]       = useState('');
    const [viewMode, setViewMode]           = useState('grid');
    const [allergenFilter, setAllergenFilter] = useState([]);
    const [showAllergenFilter, setShowAllergenFilter] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const load = async () => {
            try {
                const [prodRes, catRes] = await Promise.all([
                    productService.getAll(),
                    categoryService.getAll()
                ]);
                setProducts(prodRes.products || []);
                const cats = (catRes.categories || []).map(c => ({
                    id: c.id,
                    label: c.name,
                    icon: getCategoryIcon(c.name)
                }));
                setCategories([{ id: 'all', label: 'Todos', icon: '🍽️' }, ...cats]);
            } catch (err) {
                console.error('Error cargando menú:', err);
                setError('Error al cargar el menú. Toca para reintentar.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
            const matchesSearch   = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (product.description || '').toLowerCase().includes(searchTerm.toLowerCase());
            const matchesAllergen = allergenFilter.length === 0 ||
                !product.allergens.some(a => allergenFilter.includes(a));
            return matchesCategory && matchesSearch && matchesAllergen;
        });
    }, [products, selectedCategory, searchTerm, allergenFilter]);

    const toggleAllergenFilter = (allergenId) => {
        setAllergenFilter(prev =>
            prev.includes(allergenId) ? prev.filter(id => id !== allergenId) : [...prev, allergenId]
        );
    };

    const renderAllergenBadges = (allergenIds) => {
        if (!allergenIds || allergenIds.length === 0) {
            return <span className="no-allergens-badge">Sin alérgenos</span>;
        }
        return (
            <div className="allergen-badges">
                {allergenIds.map(id => {
                    const allergen = ALLERGEN_MAP[id];
                    if (!allergen) return null;
                    return (
                        <span key={id} className="allergen-badge" title={allergen.name}>
                            {allergen.icon}
                        </span>
                    );
                })}
            </div>
        );
    };

    const renderProductCard = (product) => (
        <div key={product.id} className={`menu-product-card ${viewMode}`} onClick={() => navigate(`/product/${product.id}`)}>
            <div className="product-visual">
                <span className="product-emoji">{product.image || '🍽️'}</span>
            </div>
            <div className="product-info">
                <h3 className="product-title">{product.name}</h3>
                <p className="product-desc">{product.description}</p>
                {renderAllergenBadges(product.allergens)}
                <div className="product-footer">
                    <span className="product-cost">{Number(product.price).toFixed(2)} €</span>
                    <button className="btn-add-cart" title="Añadir al carrito" onClick={(e) => e.stopPropagation()}>
                        <span>+</span>
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="menu-wrapper">
            {/* Header */}
            <div className="menu-header">
                <div className="header-top">
                    <h1 className="menu-title">☕ CaffeApp</h1>
                    <h2 className="menu-subtitle">Menú</h2>
                    <button
                        className={`filter-toggle-btn ${showAllergenFilter ? 'active' : ''}`}
                        onClick={() => setShowAllergenFilter(!showAllergenFilter)}
                        title="Filtrar alérgenos"
                    >
                        ⚠️
                        {allergenFilter.length > 0 && (
                            <span className="filter-count">{allergenFilter.length}</span>
                        )}
                    </button>
                </div>

                {/* Search */}
                <div className="menu-search">
                    <span className="search-icon">🔍</span>
                    <input
                        type="text"
                        className="search-field"
                        placeholder="Buscar productos..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button className="clear-search" onClick={() => setSearchTerm('')}>✕</button>
                    )}
                </div>
            </div>

            {/* Allergen Filter Panel */}
            {showAllergenFilter && (
                <div className="allergen-filter-panel">
                    <div className="filter-panel-header">
                        <h4>Ocultar productos con:</h4>
                        {allergenFilter.length > 0 && (
                            <button className="clear-filters" onClick={() => setAllergenFilter([])}>
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                    <div className="filter-allergens-list">
                        {Object.entries(ALLERGEN_MAP).map(([id, allergen]) => (
                            <div
                                key={id}
                                className={`filter-allergen-chip ${allergenFilter.includes(Number(id)) ? 'active' : ''}`}
                                onClick={() => toggleAllergenFilter(Number(id))}
                            >
                                <span>{allergen.icon}</span>
                                <span>{allergen.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Categories */}
            <div className="categories-bar">
                {categories.map(cat => (
                    <button
                        key={cat.id}
                        className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(cat.id)}
                    >
                        <span className="cat-icon">{cat.icon}</span>
                        <span className="cat-label">{cat.label}</span>
                    </button>
                ))}
            </div>

            {/* View Toggle + Count */}
            <div className="menu-toolbar">
                <span className="product-count">
                    {loading ? 'Cargando...' : `${filteredProducts.length} producto${filteredProducts.length !== 1 ? 's' : ''}`}
                </span>
                <div className="view-toggle">
                    <button
                        className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                        onClick={() => setViewMode('grid')}
                        title="Vista cuadrícula"
                    >▦</button>
                    <button
                        className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                        onClick={() => setViewMode('list')}
                        title="Vista lista"
                    >☰</button>
                </div>
            </div>

            {/* Products */}
            <div className="menu-content">
                {loading ? (
                    <div className="empty-state">
                        <span className="empty-icon">⏳</span>
                        <h3>Cargando menú...</h3>
                    </div>
                ) : error ? (
                    <div className="empty-state" onClick={() => window.location.reload()} style={{ cursor: 'pointer' }}>
                        <span className="empty-icon">⚠️</span>
                        <h3>{error}</h3>
                    </div>
                ) : filteredProducts.length > 0 ? (
                    <div className={`products-container ${viewMode}`}>
                        {filteredProducts.map(product => renderProductCard(product))}
                    </div>
                ) : (
                    <div className="empty-state">
                        <span className="empty-icon">🔍</span>
                        <h3>No se encontraron productos</h3>
                        <p>Prueba con otra búsqueda o categoría</p>
                        {allergenFilter.length > 0 && (
                            <button className="btn-clear-all" onClick={() => {
                                setAllergenFilter([]);
                                setSearchTerm('');
                                setSelectedCategory('all');
                            }}>
                                Limpiar todos los filtros
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Allergen Legend */}
            <div className="allergen-legend">
                <h4 className="legend-title">Leyenda de alérgenos</h4>
                <div className="legend-items">
                    {Object.entries(ALLERGEN_MAP).map(([id, allergen]) => (
                        <div key={id} className="legend-item">
                            <span className="legend-icon">{allergen.icon}</span>
                            <span className="legend-name">{allergen.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Navigation */}
            <div className="bottom-nav">
                <button className="nav-btn active" title="Inicio" onClick={() => navigate('/menu')}>
                    <span className="nav-icon">🏠</span>
                    <span className="nav-label">Inicio</span>
                </button>
                <button className="nav-btn" title="Mis tickets" onClick={() => navigate('/tickets')}>
                    <span className="nav-icon">🎫</span>
                    <span className="nav-label">Tickets</span>
                </button>
                <button className="nav-btn center-btn" title="Nueva orden" onClick={() => navigate('/checkout')}>
                    <span className="nav-icon">➕</span>
                </button>
                <button className="nav-btn" title="Mis pedidos" onClick={() => navigate('/orders')}>
                    <span className="nav-icon">📋</span>
                    <span className="nav-label">Pedidos</span>
                </button>
                <button className="nav-btn" title="Perfil" onClick={() => navigate('/profile')}>
                    <span className="nav-icon">👤</span>
                    <span className="nav-label">Perfil</span>
                </button>
            </div>
        </div>
    );
};

export default MenuCatalog;
