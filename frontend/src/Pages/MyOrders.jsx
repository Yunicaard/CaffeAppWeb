// src/Pages/MyOrders.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderService } from '../services/api';
import '../styles/MyOrders.css';

const STATUS_CONFIG = {
    ordered:   { label: 'Pedido',         icon: '🕐', color: '#B7770D', bg: '#FEF3CD', step: 1 },
    preparing: { label: 'En preparación', icon: '👨‍🍳', color: '#2E86C1', bg: '#D6EAF8', step: 2 },
    prepared:  { label: 'Preparado',      icon: '✅', color: '#1E8449', bg: '#D5F5E3', step: 3 },
};

const FILTERS = [
    { id: 'all',       label: 'Todos' },
    { id: 'ordered',   label: 'Pedido' },
    { id: 'preparing', label: 'Preparando' },
    { id: 'prepared',  label: 'Listo' },
];

const formatDate = (isoString) => {
    const d = new Date(isoString);
    const today     = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const time = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === today.toDateString())     return `Hoy, ${time}`;
    if (d.toDateString() === yesterday.toDateString()) return `Ayer, ${time}`;
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }) + `, ${time}`;
};

const MyOrders = () => {
    const navigate = useNavigate();
    const [orders, setOrders]               = useState([]);
    const [loading, setLoading]             = useState(true);
    const [error, setError]                 = useState('');
    const [activeFilter, setActiveFilter]   = useState('all');
    const [expandedOrder, setExpandedOrder] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await orderService.getMyOrders();
                setOrders(res.orders || []);
            } catch (err) {
                console.error('Error cargando pedidos:', err);
                setError('Error al cargar tus pedidos.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const filtered = activeFilter === 'all'
        ? orders
        : orders.filter(o => o.status === activeFilter);

    const toggleExpand = (id) => setExpandedOrder(prev => prev === id ? null : id);

    return (
        <div className="myorders-wrapper">

            {/* Header */}
            <div className="myorders-header">
                <button className="mo-back-btn" onClick={() => navigate('/menu')}>←</button>
                <h1 className="myorders-title">📋 Mis Pedidos</h1>
                <div className="mo-spacer" />
            </div>

            {/* Filter Pills */}
            <div className="mo-filters">
                {FILTERS.map(f => (
                    <button
                        key={f.id}
                        className={`mo-filter-pill ${activeFilter === f.id ? 'active' : ''}`}
                        onClick={() => setActiveFilter(f.id)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* List */}
            <div className="mo-content">
                {loading ? (
                    <div className="mo-empty">
                        <span>⏳</span>
                        <h3>Cargando pedidos...</h3>
                    </div>
                ) : error ? (
                    <div className="mo-empty">
                        <span>⚠️</span>
                        <h3>{error}</h3>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="mo-empty">
                        <span>📭</span>
                        <h3>Sin pedidos</h3>
                        <p>{orders.length === 0 ? 'Aún no has realizado ningún pedido' : 'No tienes pedidos con este estado'}</p>
                    </div>
                ) : (
                    filtered.map(order => {
                        const status     = STATUS_CONFIG[order.status] || STATUS_CONFIG.ordered;
                        const isExpanded = expandedOrder === order.id;
                        const totalItems = order.items.reduce((s, i) => s + i.quantity, 0);

                        return (
                            <div key={order.id} className="mo-card">

                                {/* Card top row */}
                                <div className="mo-card-top" onClick={() => toggleExpand(order.id)}>
                                    <div className="mo-card-left">
                                        <span className="mo-order-id">#{order.orderNumber}</span>
                                        <span className="mo-order-date">{formatDate(order.createdAt)}</span>
                                    </div>
                                    <div className="mo-card-right">
                                        <span className="mo-status-badge" style={{ color: status.color, background: status.bg }}>
                                            {status.icon} {status.label}
                                        </span>
                                        <span className="mo-expand-icon">{isExpanded ? '▲' : '▼'}</span>
                                    </div>
                                </div>

                                {/* Progress */}
                                <div className="mo-progress-bar">
                                    {[1, 2, 3].map(step => (
                                        <div key={step} className={`mo-progress-step ${step <= status.step ? 'done' : ''}`}>
                                            <div className="mo-dot" />
                                            {step < 3 && <div className="mo-line" />}
                                        </div>
                                    ))}
                                </div>
                                <div className="mo-progress-labels">
                                    <span>Pedido</span><span>Preparando</span><span>Listo</span>
                                </div>

                                {/* Summary */}
                                <div className="mo-summary-row">
                                    <span className="mo-items-preview">
                                        🍽️ · {totalItems} artículo{totalItems !== 1 ? 's' : ''}
                                    </span>
                                    <span className="mo-total">{order.total.toFixed(2)} €</span>
                                </div>

                                {/* Expanded detail */}
                                {isExpanded && (
                                    <div className="mo-detail">
                                        <div className="mo-detail-divider" />
                                        {order.items.map((item, idx) => (
                                            <div key={idx} className="mo-detail-item">
                                                <div className="mo-detail-top">
                                                    <span className="mo-d-emoji">🍽️</span>
                                                    <span className="mo-d-name">{item.productName}</span>
                                                    <span className="mo-d-qty">×{item.quantity}</span>
                                                </div>
                                                {item.removedIngredients.length > 0 && (
                                                    <div className="mo-mods">
                                                        <span className="mo-mod-label removed-label">Sin:</span>
                                                        {item.removedIngredients.map((r, i) => (
                                                            <span key={i} className="mo-chip removed-chip">{r}</span>
                                                        ))}
                                                    </div>
                                                )}
                                                {item.extras.length > 0 && (
                                                    <div className="mo-mods">
                                                        <span className="mo-mod-label extra-label">+ Extras:</span>
                                                        {item.extras.map((e, i) => (
                                                            <span key={i} className="mo-chip extra-chip">{e.name}</span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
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
                <button className="nav-btn" onClick={() => navigate('/tickets')}>
                    <span className="nav-icon">🎫</span>
                    <span className="nav-label">Tickets</span>
                </button>
                <button className="nav-btn center-btn" onClick={() => navigate('/checkout')}>
                    <span className="nav-icon">➕</span>
                </button>
                <button className="nav-btn active">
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

export default MyOrders;
