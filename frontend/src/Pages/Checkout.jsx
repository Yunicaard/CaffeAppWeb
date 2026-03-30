// src/Pages/Checkout.jsx
import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import {
    Elements,
    CardNumberElement,
    CardExpiryElement,
    CardCvcElement,
    useStripe,
    useElements
} from '@stripe/react-stripe-js';
import { orderService } from '../services/api';
import { useCart } from '../context/CartContext';
import '../styles/Checkout.css';

// Inicializar Stripe una sola vez fuera del componente (evita recrear en cada render)
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

// Opciones visuales para los elementos individuales de Stripe
const STRIPE_FIELD_STYLE = {
    style: {
        base: {
            fontSize:        '16px',
            color:           '#1a1a2e',
            fontFamily:      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSmoothing:   'antialiased',
            '::placeholder': { color: '#b0a090' },
        },
        invalid: { color: '#e74c3c' }
    }
};

const BRAND_ICONS = {
    visa:       '💳 VISA',
    mastercard: '💳 MC',
    amex:       '💳 AMEX',
    discover:   '💳 DISC',
    jcb:        '💳 JCB',
    diners:     '💳 DC',
    unionpay:   '💳 UP',
    unknown:    '💳',
};

// ── Preview para desarrollo (url: /checkout?preview=1) ───────────────────────
const PREVIEW_ORDER = {
    orderNumber: 'CAF-0042',
    total: 10.90,
    createdAt: new Date().toISOString(),
    items: [
        { name: 'Café Latte', quantity: 2, basePrice: 3.50, itemTotal: 7.90,
          removedIngredients: ['Espuma de leche'],
          extras: [{ name: 'Shot extra de café', price: 0.50, qty: 1 }, { name: 'Sirope de vainilla', price: 0.40, qty: 1 }] },
        { name: 'Croissant', quantity: 1, basePrice: 2.25, itemTotal: 3.00,
          removedIngredients: [],
          extras: [{ name: 'Relleno de chocolate', price: 0.75, qty: 1 }] },
    ]
};

// ── Formulario Stripe con tarjeta visual 3D ──────────────────────────────────
const StripeCardForm = ({ clientSecret, total, onSuccess, onError, isProcessing, setIsProcessing }) => {
    const stripe   = useStripe();
    const elements = useElements();

    const [cardBrand,   setCardBrand]   = useState('unknown');
    const [cvvFocused,  setCvvFocused]  = useState(false);
    const [numberDone,  setNumberDone]  = useState(false);
    const [expiryDone,  setExpiryDone]  = useState(false);

    const handlePay = async () => {
        if (!stripe || !elements) return;
        setIsProcessing(true);
        onError('');

        const cardNumberEl = elements.getElement(CardNumberElement);

        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
            payment_method: { card: cardNumberEl }
        });

        if (error) {
            onError(error.message || 'Error al procesar el pago');
            setIsProcessing(false);
        } else if (paymentIntent.status === 'succeeded') {
            onSuccess(paymentIntent.id);
        }
    };

    return (
        <>
            <div className="payment-view">

                {/* ── Tarjeta visual 3D ── */}
                <div className="card-scene">
                    <div className={`card-3d ${cvvFocused ? 'flipped' : ''}`}>

                        {/* Cara delantera */}
                        <div className="card-3d-face card-3d-front">
                            <div className="card-face-top">
                                <div className="card-chip-icon">
                                    <div className="chip-line" /><div className="chip-line" /><div className="chip-line" />
                                </div>
                                <span className="card-brand-badge">
                                    {BRAND_ICONS[cardBrand] || '💳'}
                                </span>
                            </div>
                            <div className="card-number-display">
                                <span className={numberDone ? 'filled' : ''}>••••</span>
                                <span className={numberDone ? 'filled' : ''}>••••</span>
                                <span className={numberDone ? 'filled' : ''}>••••</span>
                                <span className={numberDone ? 'filled' : ''}>••••</span>
                            </div>
                            <div className="card-face-bottom">
                                <div className="card-face-field">
                                    <div className="card-face-label">VÁLIDA HASTA</div>
                                    <div className={`card-face-value ${expiryDone ? 'filled' : ''}`}>
                                        {expiryDone ? '••/••' : 'MM/AA'}
                                    </div>
                                </div>
                                <div className="card-face-field right">
                                    <div className="card-face-label">TITULAR</div>
                                    <div className="card-face-value">CAFFEAPP</div>
                                </div>
                            </div>
                        </div>

                        {/* Cara trasera — visual decorativa, el input real está abajo */}
                        <div className="card-3d-face card-3d-back">
                            <div className="card-mag-stripe" />
                            <div className="card-cvv-row">
                                <div className="card-cvv-label">CVV</div>
                                <div className="card-cvv-box card-cvv-placeholder">
                                    <span>•••</span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* ── Campos de entrada ── */}
                <div className="card-form-section">
                    <div className="stripe-input-group">
                        <label className="stripe-label">Número de tarjeta</label>
                        <div className="stripe-field-wrap">
                            <CardNumberElement
                                options={STRIPE_FIELD_STYLE}
                                onChange={e => {
                                    setCardBrand(e.brand || 'unknown');
                                    setNumberDone(e.complete);
                                }}
                            />
                        </div>
                    </div>

                    <div className="stripe-input-row">
                        <div className="stripe-input-group">
                            <label className="stripe-label">Vencimiento</label>
                            <div className="stripe-field-wrap">
                                <CardExpiryElement
                                    options={STRIPE_FIELD_STYLE}
                                    onChange={e => setExpiryDone(e.complete)}
                                />
                            </div>
                        </div>
                        <div className="stripe-input-group">
                            <label className="stripe-label">CVV <span className="cvv-hint">(toca para ver)</span></label>
                            <div className="stripe-field-wrap cvv-trigger" onClick={() => setCvvFocused(true)}>
                                <CardCvcElement
                                    options={STRIPE_FIELD_STYLE}
                                    onFocus={() => setCvvFocused(true)}
                                    onBlur={() => setCvvFocused(false)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="security-note">
                        🔒 Pago procesado por <strong>Stripe</strong>. Tus datos viajan cifrados y nunca pasan por nuestros servidores.
                    </div>
                </div>
            </div>

            <div className="checkout-action-bar">
                <button
                    className={`btn-pay ${isProcessing ? 'processing' : ''}`}
                    onClick={handlePay}
                    disabled={isProcessing || !stripe || !elements}
                >
                    {isProcessing ? (
                        <span className="pay-loading">
                            <span className="spinner" />
                            Procesando pago...
                        </span>
                    ) : (
                        <>
                            <span>💳 Pagar ahora</span>
                            <span className="btn-total">{total.toFixed(2)} €</span>
                        </>
                    )}
                </button>
            </div>
        </>
    );
};

// ── Componente principal ──────────────────────────────────────────────────────
const Checkout = () => {
    const navigate = useNavigate();
    const { cart, removeFromCart, updateQty, clearCart } = useCart();
    const [searchParams] = useSearchParams();
    const isPreview = searchParams.get('preview') === '1';

    // 'cart' | 'loadingPayment' | 'payment' | 'success'
    const [paymentStep,  setPaymentStep]  = useState(isPreview ? 'success' : 'cart');
    const [orderResult,  setOrderResult]  = useState(isPreview ? PREVIEW_ORDER : null);
    const [clientSecret, setClientSecret] = useState('');
    const [paymentError, setPaymentError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const getItemTotal = (item) => {
        const extrasSum = item.extras.reduce((s, e) => s + e.price * e.qty, 0);
        return (item.basePrice + extrasSum) * item.quantity;
    };

    const subtotal = useMemo(() => cart.reduce((sum, item) => sum + getItemTotal(item), 0), [cart]);
    const total    = subtotal;

    // Paso 1: crear PaymentIntent al pulsar "Continuar al pago"
    const handleContinueToPayment = async () => {
        setPaymentError('');
        setPaymentStep('loadingPayment');

        try {
            const items = cart.map(item => ({
                productId:          item.productId,
                quantity:           item.quantity,
                removedIngredients: item.removedIngredients,
                extras:             item.extras
            }));

            const res = await orderService.createPaymentIntent(items);
            setClientSecret(res.clientSecret);
            setPaymentStep('payment');

        } catch (err) {
            const msg = err?.response?.data?.error || 'Error al iniciar el pago. Inténtalo de nuevo.';
            setPaymentError(msg);
            setPaymentStep('cart');
        }
    };

    // Paso 3: crear el pedido tras confirmar Stripe
    const handlePaymentSuccess = async (paymentIntentId) => {
        try {
            const items = cart.map(item => ({
                productId:          item.productId,
                quantity:           item.quantity,
                removedIngredients: item.removedIngredients,
                extras:             item.extras
            }));

            // Snapshot del carrito antes de vaciarlo
            const savedItems = cart.map(item => ({
                name:               item.name,
                quantity:           item.quantity,
                basePrice:          item.basePrice,
                itemTotal:          getItemTotal(item),
                removedIngredients: item.removedIngredients,
                extras:             item.extras
            }));
            const savedTotal = total;

            const res = await orderService.create(items, paymentIntentId);

            clearCart();
            setOrderResult({
                orderNumber: res.order.orderNumber,
                total:       savedTotal,
                items:       savedItems,
                createdAt:   new Date().toISOString()
            });
            setPaymentStep('success');

        } catch (err) {
            const msg = err?.response?.data?.error || 'El pago fue procesado pero hubo un error al crear el pedido. Contacta con la cafetería.';
            setPaymentError(msg);
            setIsProcessing(false);
            setPaymentStep('payment');
        }
    };

    // ── Vista de éxito / ticket ──────────────────────────────────────────────
    if (paymentStep === 'success' && orderResult) {
        const ticketDate = new Date(orderResult.createdAt);
        const dateStr    = ticketDate.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
        const timeStr    = ticketDate.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

        return (
            <div className="checkout-wrapper">
                <div className="success-banner">
                    <span className="success-check-icon">✓</span>
                    <div>
                        <h2 className="success-banner-title">¡Pago completado!</h2>
                        <p className="success-banner-sub">Tu ticket se está imprimiendo en la cafetería</p>
                    </div>
                </div>

                <div className="ticket-wrapper">
                    <div className="ticket">
                        <div className="ticket-perforation top" />
                        <div className="ticket-header">
                            <div className="ticket-logo">☕ CaffeApp</div>
                            <div className="ticket-datetime">{dateStr} · {timeStr}</div>
                        </div>
                        <div className="ticket-divider dashed" />
                        <div className="ticket-order-num">
                            Pedido <span>#{orderResult.orderNumber}</span>
                        </div>
                        <div className="ticket-divider" />
                        <div className="ticket-items">
                            {orderResult.items.map((item, idx) => (
                                <div key={idx} className="ticket-item">
                                    <div className="ticket-item-row">
                                        <span className="ticket-item-name">
                                            <span className="ticket-item-qty">{item.quantity}×</span>
                                            {item.name}
                                        </span>
                                        <span className="ticket-item-price">{item.itemTotal.toFixed(2)} €</span>
                                    </div>
                                    {item.removedIngredients.length > 0 && (
                                        <div className="ticket-item-mod removed">
                                            Sin: {item.removedIngredients.join(', ')}
                                        </div>
                                    )}
                                    {item.extras.length > 0 && item.extras.map((e, i) => (
                                        <div key={i} className="ticket-item-mod extra">
                                            + {e.name}{e.qty > 1 ? ` ×${e.qty}` : ''} (+{(e.price * e.qty).toFixed(2)} €)
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                        <div className="ticket-divider" />
                        <div className="ticket-total-row">
                            <span>TOTAL</span>
                            <span className="ticket-total-amount">{orderResult.total.toFixed(2)} €</span>
                        </div>
                        <div className="ticket-divider dashed" />
                        <div className="ticket-footer">
                            <p>⏱️ Tiempo estimado: <strong>5-10 min</strong></p>
                            <p className="ticket-footer-note">Muestra este ticket al recoger<br />tu pedido en la ventanilla</p>
                        </div>
                        <div className="ticket-perforation bottom" />
                    </div>
                </div>

                <button className="btn-back-home" onClick={() => navigate('/menu')}>
                    Volver al menú
                </button>
            </div>
        );
    }

    // ── Vista de pago con Stripe (paso 2) ────────────────────────────────────
    if (paymentStep === 'payment' && clientSecret) {
        return (
            <div className="checkout-wrapper">
                <div className="checkout-header">
                    <button className="back-btn" onClick={() => { setPaymentStep('cart'); setClientSecret(''); setPaymentError(''); }}>
                        ←
                    </button>
                    <h1 className="checkout-title">💳 Pago</h1>
                    <div className="header-spacer" />
                </div>

                <div className="step-indicator">
                    <div className="step done">
                        <span className="step-num">✓</span>
                        <span className="step-label">Resumen</span>
                    </div>
                    <div className="step-line" />
                    <div className="step active">
                        <span className="step-num">2</span>
                        <span className="step-label">Pago</span>
                    </div>
                </div>

                <div className="payment-summary-mini">
                    <span className="mini-items">{cart.reduce((s, i) => s + i.quantity, 0)} artículos</span>
                    <span className="mini-total">{total.toFixed(2)} €</span>
                </div>

                {paymentError && (
                    <div className="payment-error-banner">
                        ⚠️ {paymentError}
                    </div>
                )}

                <Elements stripe={stripePromise}>
                    <StripeCardForm
                        clientSecret={clientSecret}
                        total={total}
                        onSuccess={handlePaymentSuccess}
                        onError={setPaymentError}
                        isProcessing={isProcessing}
                        setIsProcessing={setIsProcessing}
                    />
                </Elements>
            </div>
        );
    }

    // ── Vista del carrito (paso 1) ────────────────────────────────────────────
    return (
        <div className="checkout-wrapper">
            <div className="checkout-header">
                <button className="back-btn" onClick={() => navigate('/menu')}>←</button>
                <h1 className="checkout-title">🛒 Mi Carrito</h1>
                <div className="header-spacer" />
            </div>

            <div className="step-indicator">
                <div className="step active">
                    <span className="step-num">1</span>
                    <span className="step-label">Resumen</span>
                </div>
                <div className="step-line" />
                <div className="step">
                    <span className="step-num">2</span>
                    <span className="step-label">Pago</span>
                </div>
            </div>

            <div className="cart-view">
                {cart.length === 0 ? (
                    <div className="empty-cart">
                        <span className="empty-cart-icon">🛒</span>
                        <h3>Tu carrito está vacío</h3>
                        <p>Añade productos desde el menú</p>
                        <button className="btn-go-menu" onClick={() => navigate('/menu')}>
                            Ir al menú
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="cart-items">
                            {cart.map(item => (
                                <div key={item.id} className="cart-item">
                                    <div className="cart-item-header">
                                        <div className="cart-item-left">
                                            <span className="cart-item-emoji">{item.image}</span>
                                            <div className="cart-item-main">
                                                <h4 className="cart-item-name">{item.name}</h4>
                                                <span className="cart-item-base">{item.basePrice.toFixed(2)} € / ud</span>
                                            </div>
                                        </div>
                                        <button className="remove-item" onClick={() => removeFromCart(item.id)} title="Eliminar">
                                            🗑️
                                        </button>
                                    </div>

                                    {item.removedIngredients.length > 0 && (
                                        <div className="customization removed-list">
                                            <span className="custom-label">Sin:</span>
                                            {item.removedIngredients.map((ing, i) => (
                                                <span key={i} className="custom-chip removed">{ing}</span>
                                            ))}
                                        </div>
                                    )}
                                    {item.extras.length > 0 && (
                                        <div className="customization extras-list">
                                            <span className="custom-label">Extras:</span>
                                            {item.extras.map((ext, i) => (
                                                <span key={i} className="custom-chip extra">
                                                    {ext.name} {ext.qty > 1 ? `×${ext.qty}` : ''} (+{(ext.price * ext.qty).toFixed(2)} €)
                                                </span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="cart-item-footer">
                                        <div className="item-qty-controls">
                                            <button className="qty-sm-btn" onClick={() => updateQty(item.id, -1)} disabled={item.quantity <= 1}>−</button>
                                            <span className="qty-sm-value">{item.quantity}</span>
                                            <button className="qty-sm-btn" onClick={() => updateQty(item.id, 1)}>+</button>
                                        </div>
                                        <span className="item-line-total">{getItemTotal(item).toFixed(2)} €</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="order-summary">
                            <h3 className="summary-heading">Resumen del pedido</h3>
                            <div className="summary-row">
                                <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} artículos)</span>
                                <span>{subtotal.toFixed(2)} €</span>
                            </div>
                            <div className="summary-row">
                                <span>Gastos de servicio</span>
                                <span className="free-label">Gratis</span>
                            </div>
                            <div className="summary-divider" />
                            <div className="summary-row total-row">
                                <span>Total</span>
                                <span>{total.toFixed(2)} €</span>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {paymentError && (
                <div className="payment-error-banner">
                    ⚠️ {paymentError}
                </div>
            )}

            {cart.length > 0 && (
                <div className="checkout-action-bar">
                    <button
                        className={`btn-checkout ${isProcessing ? 'processing' : ''}`}
                        onClick={handleContinueToPayment}
                        disabled={paymentStep === 'loadingPayment'}
                    >
                        {paymentStep === 'loadingPayment' ? (
                            <span className="pay-loading">
                                <span className="spinner" />
                                Preparando pago...
                            </span>
                        ) : (
                            <>
                                <span>Continuar al pago</span>
                                <span className="btn-total">{total.toFixed(2)} €</span>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default Checkout;
