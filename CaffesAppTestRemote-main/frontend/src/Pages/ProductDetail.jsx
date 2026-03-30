// src/pages/ProductDetail.jsx
import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productService } from '../services/api';
import { useCart } from '../context/CartContext';
import '../styles/ProductDetail.css';

const ALLERGEN_MAP = {
    1:  { name: 'Gluten',       icon: '🌾' },
    2:  { name: 'Crustáceos',   icon: '🦐' },
    3:  { name: 'Huevos',       icon: '🥚' },
    4:  { name: 'Pescado',      icon: '🐟' },
    5:  { name: 'Cacahuetes',   icon: '🥜' },
    6:  { name: 'Soja',         icon: '🫘' },
    7:  { name: 'Lácteos',      icon: '🥛' },
    8:  { name: 'Frutos secos', icon: '🌰' },
    9:  { name: 'Apio',         icon: '🥬' },
    10: { name: 'Mostaza',      icon: '🟡' },
    11: { name: 'Sésamo',       icon: '🫓' },
    12: { name: 'Sulfitos',     icon: '🍷' },
    13: { name: 'Altramuces',   icon: '🌿' },
    14: { name: 'Moluscos',     icon: '🐚' },
};

const ProductDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();

    const [product, setProduct]   = useState(null);
    const [loading, setLoading]   = useState(true);
    const [error, setError]       = useState('');

    const [removedIngredients, setRemovedIngredients] = useState([]); // ingredient ids
    const [addedExtras, setAddedExtras]               = useState({}); // { extraId: qty }
    const [quantity, setQuantity]                     = useState(1);
    const [showAddedFeedback, setShowAddedFeedback]   = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await productService.getById(id);
                setProduct(res.product);
            } catch (err) {
                console.error('Error cargando producto:', err);
                setError('Producto no encontrado');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    // ⚠️ useMemo debe estar ANTES de cualquier return condicional (Rules of Hooks)
    const extrasTotal = useMemo(() => {
        if (!product) return 0;
        return Object.entries(addedExtras).reduce((sum, [extraId, qty]) => {
            const extra = product.extras.find(e => String(e.id) === extraId);
            return sum + (extra ? extra.price * qty : 0);
        }, 0);
    }, [addedExtras, product]);

    if (loading) {
        return (
            <div className="detail-wrapper">
                <div className="detail-not-found">
                    <span className="nf-icon">⏳</span>
                    <h2>Cargando producto...</h2>
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="detail-wrapper">
                <div className="detail-not-found">
                    <span className="nf-icon">🔍</span>
                    <h2>Producto no encontrado</h2>
                    <p>Este producto no está disponible.</p>
                    <button className="btn-back-menu" onClick={() => navigate('/menu')}>
                        ← Volver al menú
                    </button>
                </div>
            </div>
        );
    }

    const toggleIngredient = (ingredientId) => {
        setRemovedIngredients(prev =>
            prev.includes(ingredientId) ? prev.filter(i => i !== ingredientId) : [...prev, ingredientId]
        );
    };

    const addExtra = (extraId) => {
        setAddedExtras(prev => ({ ...prev, [extraId]: (prev[extraId] || 0) + 1 }));
    };

    const removeExtra = (extraId) => {
        setAddedExtras(prev => {
            const current = prev[extraId] || 0;
            if (current <= 1) {
                const { [extraId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [extraId]: current - 1 };
        });
    };

    const unitPrice  = product.price + extrasTotal;
    const totalPrice = unitPrice * quantity;
    const totalExtrasCount = Object.values(addedExtras).reduce((s, q) => s + q, 0);

    const handleAddToCart = () => {
        const cartItem = {
            productId: product.id,
            name:      product.name,
            image:     product.image || '🍽️',
            basePrice: product.price,
            quantity,
            removedIngredients: product.ingredients
                .filter(ing => removedIngredients.includes(ing.id))
                .map(ing => ing.name),
            extras: Object.entries(addedExtras)
                .filter(([, qty]) => qty > 0)
                .map(([extraId, qty]) => {
                    const extra = product.extras.find(e => String(e.id) === extraId);
                    return { name: extra.name, price: extra.price, qty };
                })
        };
        addToCart(cartItem);
        setShowAddedFeedback(true);
        setTimeout(() => {
            setShowAddedFeedback(false);
            navigate('/checkout');
        }, 1200);
    };

    return (
        <div className="detail-wrapper">
            {/* Header */}
            <div className="detail-header">
                <button className="back-btn" onClick={() => navigate('/menu')}>←</button>
                <h1 className="detail-header-title">Detalle</h1>
                <div className="header-spacer" />
            </div>

            {/* Product Hero */}
            <div className="product-hero">
                <div className="hero-emoji">{product.image || '🍽️'}</div>
                <div className="hero-info">
                    <h2 className="hero-name">{product.name}</h2>
                    <p className="hero-desc">{product.description}</p>
                    {product.allergens.length > 0 && (
                        <div className="hero-allergens">
                            {product.allergens.map(aId => (
                                <span key={aId} className="hero-allergen-badge" title={ALLERGEN_MAP[aId]?.name}>
                                    {ALLERGEN_MAP[aId]?.icon} {ALLERGEN_MAP[aId]?.name}
                                </span>
                            ))}
                        </div>
                    )}
                    <div className="hero-price">
                        <span className="base-price">{product.price.toFixed(2)} €</span>
                        <span className="price-label">Precio base</span>
                    </div>
                </div>
            </div>

            {/* Ingredients Section */}
            {product.ingredients && product.ingredients.length > 0 && (
                <div className="detail-section">
                    <h3 className="section-heading">
                        <span className="heading-icon">📋</span>
                        Ingredientes
                    </h3>
                    <p className="section-hint">Puedes quitar ingredientes sin coste adicional</p>
                    <div className="ingredients-list">
                        {product.ingredients.map(ing => {
                            const isRemoved = removedIngredients.includes(ing.id);
                            return (
                                <div
                                    key={ing.id}
                                    className={`ingredient-item ${isRemoved ? 'removed' : ''} ${!ing.removable ? 'fixed' : ''}`}
                                >
                                    <div className="ingredient-info">
                                        <span className={`ingredient-name ${isRemoved ? 'line-through' : ''}`}>
                                            {ing.name}
                                        </span>
                                        {!ing.removable && <span className="ingredient-tag">Base</span>}
                                    </div>
                                    {ing.removable && (
                                        <button
                                            className={`ingredient-toggle ${isRemoved ? 'is-removed' : ''}`}
                                            onClick={() => toggleIngredient(ing.id)}
                                        >
                                            {isRemoved ? '+ Añadir' : '✕ Quitar'}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    {removedIngredients.length > 0 && (
                        <p className="removed-note">
                            {removedIngredients.length} ingrediente{removedIngredients.length > 1 ? 's' : ''} quitado{removedIngredients.length > 1 ? 's' : ''} — sin coste
                        </p>
                    )}
                </div>
            )}

            {/* Extras Section */}
            {product.extras && product.extras.length > 0 && (
                <div className="detail-section">
                    <h3 className="section-heading">
                        <span className="heading-icon">✨</span>
                        Extras
                    </h3>
                    <p className="section-hint">Personaliza tu pedido con ingredientes adicionales</p>
                    <div className="extras-list">
                        {product.extras.map(extra => {
                            const qty = addedExtras[String(extra.id)] || 0;
                            return (
                                <div key={extra.id} className={`extra-item ${qty > 0 ? 'active' : ''}`}>
                                    <div className="extra-left">
                                        <span className="extra-icon">{extra.icon || '✨'}</span>
                                        <div className="extra-info">
                                            <span className="extra-name">{extra.name}</span>
                                            <span className="extra-price">+{extra.price.toFixed(2)} €</span>
                                        </div>
                                    </div>
                                    <div className="extra-controls">
                                        {qty > 0 && (
                                            <button className="qty-btn minus" onClick={() => removeExtra(String(extra.id))}>−</button>
                                        )}
                                        {qty > 0 && <span className="qty-value">{qty}</span>}
                                        <button className="qty-btn plus" onClick={() => addExtra(String(extra.id))}>+</button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {totalExtrasCount > 0 && (
                        <div className="extras-summary">
                            <span>{totalExtrasCount} extra{totalExtrasCount > 1 ? 's' : ''}</span>
                            <span className="extras-total">+{extrasTotal.toFixed(2)} €</span>
                        </div>
                    )}
                </div>
            )}

            {/* Bottom Action Bar */}
            <div className="detail-action-bar">
                <div className="quantity-selector">
                    <button
                        className="qty-action-btn"
                        onClick={() => setQuantity(q => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                    >−</button>
                    <span className="qty-display">{quantity}</span>
                    <button className="qty-action-btn" onClick={() => setQuantity(q => q + 1)}>+</button>
                </div>
                <button
                    className={`btn-add-to-cart ${showAddedFeedback ? 'added' : ''}`}
                    onClick={handleAddToCart}
                >
                    {showAddedFeedback ? (
                        <span>✓ Añadido</span>
                    ) : (
                        <>
                            <span>Añadir al carrito</span>
                            <span className="cart-total">{totalPrice.toFixed(2)} €</span>
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default ProductDetail;
