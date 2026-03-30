// src/Pages/Tickets.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderService } from '../services/api';
import '../styles/Tickets.css';

const STATUS_CONFIG = {
    ordered:   { label: 'Pedido',         icon: '🕐', color: '#B7770D', bg: '#FEF3CD' },
    preparing: { label: 'En preparación', icon: '👨‍🍳', color: '#2E86C1', bg: '#D6EAF8' },
    prepared:  { label: 'Listo',          icon: '✅', color: '#1E8449', bg: '#D5F5E3' },
};

const formatDate = (isoString) => {
    const d = new Date(isoString);
    const today     = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const time = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === today.toDateString())     return `Hoy, ${time}`;
    if (d.toDateString() === yesterday.toDateString()) return `Ayer, ${time}`;
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) + `, ${time}`;
};

const Tickets = () => {
    const navigate  = useNavigate();
    const [orders,  setOrders]  = useState([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState('');
    const [expanded, setExpanded] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await orderService.getMyOrders();
                setOrders(res.orders || []);
            } catch (err) {
                console.error('Error cargando tickets:', err);
                setError('No se pudieron cargar tus tickets.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const toggle = (id) => setExpanded(prev => prev === id ? null : id);

    return (
        <div className="tickets-wrapper">

            {/* Header */}
            <div className="tickets-header">
                <button className="tk-back-btn" onClick={() => navigate('/menu')}>←</button>
                <h1 className="tickets-title">🎫 Mis Tickets</h1>
                <div className="tk-spacer" />
            </div>

            <div className="tickets-content">
                {loading ? (
                    <div className="tk-empty">
                        <span>⏳</span>
                        <p>Cargando tickets...</p>
                    </div>
                ) : error ? (
                    <div className="tk-empty">
                        <span>⚠️</span>
                        <p>{error}</p>
                    </div>
                ) : orders.length === 0 ? (
                    <div className="tk-empty">
                        <span>🎫</span>
                        <h3>Sin tickets todavía</h3>
                        <p>Tus tickets aparecerán aquí después de cada pedido</p>
                        <button className="tk-order-btn" onClick={() => navigate('/menu')}>
                            Hacer un pedido
                        </button>
                    </div>
                ) : (
                    orders.map(order => {
                        const status     = STATUS_CONFIG[order.status] || STATUS_CONFIG.ordered;
                        const isExpanded = expanded === order.id;

                        return (
                            <div
                                key={order.id}
                                className={`tk-ticket ${isExpanded ? 'expanded' : ''}`}
                                onClick={() => toggle(order.id)}
                            >
                                {/* Ticket top */}
                                <div className="tk-ticket-top">
                                    <div className="tk-ticket-header">
                                        <div>
                                            <div className="tk-order-num">#{order.orderNumber}</div>
                                            <div className="tk-order-date">{formatDate(order.createdAt)}</div>
                                        </div>
                                        <span
                                            className="tk-status-badge"
                                            style={{ color: status.color, background: status.bg }}
                                        >
                                            {status.icon} {status.label}
                                        </span>
                                    </div>

                                    {/* Items preview siempre visible */}
                                    <div className="tk-preview-items">
                                        {order.items.slice(0, 2).map((item, i) => (
                                            <span key={i} className="tk-preview-item">
                                                {item.quantity}× {item.productName}
                                            </span>
                                        ))}
                                        {order.items.length > 2 && (
                                            <span className="tk-preview-more">
                                                +{order.items.length - 2} más
                                            </span>
                                        )}
                                    </div>

                                    <div className="tk-ticket-footer-row">
                                        <span className="tk-total">{order.total.toFixed(2)} €</span>
                                        <span className="tk-expand-hint">
                                            {isExpanded ? 'Cerrar ▲' : 'Ver ticket ▼'}
                                        </span>
                                    </div>
                                </div>

                                {/* Perforación divisoria */}
                                {isExpanded && <div className="tk-perforated" />}

                                {/* Detalle expandido — cuerpo del ticket */}
                                {isExpanded && (
                                    <div className="tk-ticket-body">
                                        <div className="tk-brand">
                                            <span className="tk-brand-icon">☕</span>
                                            <span className="tk-brand-name">CaffeApp</span>
                                        </div>

                                        <div className="tk-meta">
                                            <span>{formatDate(order.createdAt)}</span>
                                            <span>Pedido #{order.orderNumber}</span>
                                        </div>

                                        <div className="tk-divider-line" />

                                        {order.items.map((item, idx) => (
                                            <div key={idx} className="tk-item-row">
                                                <div className="tk-item-main">
                                                    <span className="tk-item-qty">{item.quantity}×</span>
                                                    <span className="tk-item-name">{item.productName}</span>
                                                    <span className="tk-item-price">{item.itemTotal?.toFixed(2) ?? (item.basePrice * item.quantity).toFixed(2)} €</span>
                                                </div>
                                                {item.removedIngredients?.length > 0 && (
                                                    <div className="tk-item-mods">
                                                        Sin: {item.removedIngredients.join(', ')}
                                                    </div>
                                                )}
                                                {item.extras?.length > 0 && (
                                                    <div className="tk-item-mods extras">
                                                        + {item.extras.map(e => e.name).join(', ')}
                                                    </div>
                                                )}
                                            </div>
                                        ))}

                                        <div className="tk-divider-line" />

                                        <div className="tk-total-row">
                                            <span>TOTAL</span>
                                            <span className="tk-total-amount">{order.total.toFixed(2)} €</span>
                                        </div>

                                        <div className="tk-footer-note">
                                            Muestra este ticket en la ventanilla
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Bottom Nav */}
            <div className="bottom-nav">
                <button className="nav-btn" onClick={() => navigate('/menu')}>
                    <span className="nav-icon">🏠</span>
                    <span className="nav-label">Inicio</span>
                </button>
                <button className="nav-btn active">
                    <span className="nav-icon">🎫</span>
                    <span className="nav-label">Tickets</span>
                </button>
                <button className="nav-btn center-btn" onClick={() => navigate('/menu')}>
                    <span className="nav-icon">➕</span>
                </button>
                <button className="nav-btn" onClick={() => navigate('/orders')}>
                    <span className="nav-icon">📋</span>
                    <span className="nav-label">Pedidos</span>
                </button>
                <button className="nav-btn" onClick={() => navigate('/profile')}>
                    <span className="nav-icon">👤</span>
                    <span className="nav-label">Perfil</span>
                </button>
            </div>
        </div>
    );
};

export default Tickets;
