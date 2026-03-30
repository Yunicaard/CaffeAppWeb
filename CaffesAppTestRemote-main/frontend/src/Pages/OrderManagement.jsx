// src/Pages/OrderManagement.jsx
import { useState, useEffect, useCallback } from 'react';
import { orderService } from '../services/api';
import '../styles/OrderManagement.css';

const reprintTicket = async (orderId) => {
    try {
        await orderService.reprintTicket(orderId);
    } catch (err) {
        alert('Error al reimprimir: ' + (err?.response?.data?.error || err.message));
    }
};

const STATUS_CONFIG = {
    ordered:   { label: 'Pedido',         icon: '🕐', color: '#B7770D', bg: '#FEF3CD', next: 'preparing', nextLabel: 'Empezar preparación' },
    preparing: { label: 'En preparación', icon: '👨‍🍳', color: '#2E86C1', bg: '#D6EAF8', next: 'prepared',  nextLabel: 'Marcar como listo'    },
    prepared:  { label: 'Preparado',      icon: '✅', color: '#1E8449', bg: '#D5F5E3', next: null,         nextLabel: null                   },
};

const formatTime = (iso) =>
    new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

const OrderManagement = () => {
    const userData        = JSON.parse(localStorage.getItem('user') || '{}');
    const institutionId   = userData.institution_id || userData.institucion?.id;
    const institutionName = userData.institucion?.name || userData.institution?.name || '';

    const [orders, setOrders]             = useState([]);
    const [loading, setLoading]           = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [selectedOrder, setSelectedOrder] = useState(null);

    const loadOrders = useCallback(async () => {
        if (!institutionId) return;
        try {
            const res = await orderService.getByInstitution(institutionId);
            setOrders(res.orders || []);
        } catch (err) {
            console.error('Error cargando pedidos:', err);
        } finally {
            setLoading(false);
        }
    }, [institutionId]);

    useEffect(() => {
        loadOrders();
        // Poll every 30 seconds for real-time updates
        const interval = setInterval(loadOrders, 30000);
        return () => clearInterval(interval);
    }, [loadOrders]);

    const counts = {
        all:       orders.length,
        ordered:   orders.filter(o => o.status === 'ordered').length,
        preparing: orders.filter(o => o.status === 'preparing').length,
        prepared:  orders.filter(o => o.status === 'prepared').length,
    };

    const FILTERS = [
        { id: 'all',       label: 'Todos' },
        { id: 'ordered',   label: 'Pedido' },
        { id: 'preparing', label: 'Preparando' },
        { id: 'prepared',  label: 'Listo' },
    ];

    const filtered = filterStatus === 'all' ? orders : orders.filter(o => o.status === filterStatus);

    const advanceStatus = async (orderId) => {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
        const next = STATUS_CONFIG[order.status]?.next;
        if (!next) return;

        try {
            await orderService.updateStatus(orderId, next);
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: next } : o));
            if (selectedOrder?.id === orderId) {
                if (!STATUS_CONFIG[next]?.next) setSelectedOrder(null);
                else setSelectedOrder(prev => prev ? { ...prev, status: next } : null);
            }
        } catch (err) {
            console.error('Error actualizando estado:', err);
        }
    };

    return (
        <div className="mgmt-wrapper">

            {/* Header */}
            <div className="mgmt-header">
                <div className="mgmt-header-top">
                    <h1 className="mgmt-brand">☕ CaffeApp</h1>
                    <span className="mgmt-role-tag">Empleado</span>
                </div>
                <p className="mgmt-subtitle">
                    Pedidos — {institutionName || (institutionId ? `Institución #${institutionId}` : 'Sin institución')}
                </p>
            </div>

            {/* Tabs */}
            <div className="mgmt-tabs">
                {FILTERS.map(f => (
                    <button
                        key={f.id}
                        className={`mgmt-tab ${filterStatus === f.id ? 'active' : ''}`}
                        onClick={() => setFilterStatus(f.id)}
                    >
                        {f.label}
                        <span className="mgmt-tab-count">{counts[f.id]}</span>
                    </button>
                ))}
            </div>

            {/* List */}
            <div className="mgmt-content">
                {loading ? (
                    <div className="mgmt-empty">
                        <span>⏳</span>
                        <p>Cargando pedidos...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="mgmt-empty">
                        <span>📭</span>
                        <p>No hay pedidos con este estado</p>
                    </div>
                ) : (
                    filtered.map(order => {
                        const status     = STATUS_CONFIG[order.status] || STATUS_CONFIG.ordered;
                        const totalItems = order.items.reduce((s, i) => s + i.quantity, 0);
                        return (
                            <div key={order.id} className="mgmt-row">
                                <div className="mgmt-row-main">
                                    <div className="mgmt-row-left">
                                        <span className="mgmt-row-id">#{order.orderNumber}</span>
                                        <span className="mgmt-row-time">{formatTime(order.createdAt)}</span>
                                        <span className="mgmt-row-student">{order.user?.name || '—'}</span>
                                        <div className="mgmt-row-preview">
                                            🍽️
                                            <span className="mgmt-item-count">{totalItems} artículo{totalItems !== 1 ? 's' : ''}</span>
                                        </div>
                                    </div>
                                    <div className="mgmt-row-right">
                                        <span className="mgmt-status-badge" style={{ color: status.color, background: status.bg }}>
                                            {status.icon} {status.label}
                                        </span>
                                        <span className="mgmt-row-total">{order.total.toFixed(2)} €</span>
                                    </div>
                                </div>
                                <div className="mgmt-row-actions">
                                    <button className="mgmt-btn-detail" onClick={() => setSelectedOrder(order)}>
                                        Ver detalle
                                    </button>
                                    {status.next && (
                                        <button className="mgmt-btn-advance" onClick={() => advanceStatus(order.id)}>
                                            {status.nextLabel}
                                        </button>
                                    )}
                                    <button
                                        className="mgmt-btn-detail"
                                        style={{ fontSize: '0.75rem' }}
                                        onClick={() => reprintTicket(order.id)}
                                        title="Reimprimir ticket"
                                    >
                                        🖨️ Reimprimir
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <OrderPreparationModal
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                    onAdvance={() => advanceStatus(selectedOrder.id)}
                />
            )}
        </div>
    );
};

/* =====================
   ORDER PREPARATION MODAL
   ===================== */
const OrderPreparationModal = ({ order, onClose, onAdvance }) => {
    const status = STATUS_CONFIG[order.status] || STATUS_CONFIG.ordered;
    return (
        <div className="mgmt-modal-overlay" onClick={onClose}>
            <div className="mgmt-modal" onClick={e => e.stopPropagation()}>

                <div className="mgmt-modal-header">
                    <div>
                        <h3 className="mgmt-modal-id">#{order.orderNumber}</h3>
                        <span className="mgmt-modal-student">{order.user?.name || '—'}</span>
                    </div>
                    <button className="mgmt-modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="mgmt-modal-status" style={{ color: status.color, background: status.bg }}>
                    {status.icon} Estado: <strong>{status.label}</strong>
                </div>

                <div className="mgmt-modal-items">
                    {order.items.map((item, idx) => (
                        <div key={idx} className="mgmt-modal-item">
                            <div className="mgmt-item-top">
                                <span className="mgmt-item-emoji">🍽️</span>
                                <span className="mgmt-item-name">{item.productName}</span>
                                <span className="mgmt-item-qty">×{item.quantity}</span>
                            </div>
                            {item.removedIngredients.length > 0 && (
                                <div className="mgmt-mods">
                                    <span className="mgmt-mod-tag removed-tag">✕ Sin:</span>
                                    {item.removedIngredients.map((r, i) => (
                                        <span key={i} className="mgmt-chip removed-chip">{r}</span>
                                    ))}
                                </div>
                            )}
                            {item.extras.length > 0 && (
                                <div className="mgmt-mods">
                                    <span className="mgmt-mod-tag extra-tag">+ Extra:</span>
                                    {item.extras.map((e, i) => (
                                        <span key={i} className="mgmt-chip extra-chip">
                                            {e.name}{e.qty > 1 ? ` ×${e.qty}` : ''}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="mgmt-modal-total">
                    <span>Total del pedido</span>
                    <span className="mgmt-total-amount">{order.total.toFixed(2)} €</span>
                </div>

                <div className="mgmt-modal-btns">
                    <button className="mgmt-btn-close-modal" onClick={onClose}>Cerrar</button>
                    {status.next && (
                        <button className="mgmt-btn-advance-modal" onClick={() => { onAdvance(); onClose(); }}>
                            {status.nextLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OrderManagement;
