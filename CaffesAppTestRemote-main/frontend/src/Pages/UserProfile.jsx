// src/Pages/UserProfile.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService, authService } from '../services/api';
import { removePushListeners } from '../utils/pushNotifications';
import '../styles/UserProfile.css';

const ALLERGEN_MAP = {
    1: { name: 'Gluten', icon: '🌾' },
    2: { name: 'Crustáceos', icon: '🦐' },
    3: { name: 'Huevos', icon: '🥚' },
    4: { name: 'Pescado', icon: '🐟' },
    5: { name: 'Cacahuetes', icon: '🥜' },
    6: { name: 'Soja', icon: '🫘' },
    7: { name: 'Lácteos', icon: '🥛' },
    8: { name: 'Frutos secos', icon: '🌰' },
    9: { name: 'Apio', icon: '🥬' },
    10: { name: 'Mostaza', icon: '🟡' },
    11: { name: 'Sésamo', icon: '🫓' },
    12: { name: 'Sulfitos', icon: '🍷' },
    13: { name: 'Altramuces', icon: '🌿' },
    14: { name: 'Moluscos', icon: '🐚' },
};

const SHIFTS = {
    morning: { label: 'Mañana', icon: '🌅', time: '8:00 - 14:00' },
    afternoon: { label: 'Tarde', icon: '🌇', time: '14:00 - 20:00' },
    night: { label: 'Noche', icon: '🌙', time: '20:00 - 22:00' },
};

const ROLE_CONFIG = {
    alumno:   { label: 'Alumno',         icon: '🎓',  color: '#2E86C1', bg: '#D6EAF8' },
    profesor: { label: 'Profesor',       icon: '👨‍🏫', color: '#1E8449', bg: '#D5F5E3' },
    pas:      { label: 'PAS',            icon: '👤',  color: '#16A085', bg: '#D1F2EB' },
    empleado: { label: 'Empleado',       icon: '👨‍🍳', color: '#B7950B', bg: '#FCF3CF' },
    admin:    { label: 'Administrador',  icon: '👩‍💼', color: '#7D3C98', bg: '#E8DAEF' },
};

const UserProfile = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showShiftModal, setShowShiftModal] = useState(false);
    const [selectedShift, setSelectedShift] = useState('');
    const [roleCode, setRoleCode] = useState('');
    const [codeError, setCodeError] = useState('');
    const [codeSuccess, setCodeSuccess] = useState('');
    const [codeLoading, setCodeLoading] = useState(false);
    const [shiftSuccess, setShiftSuccess] = useState('');

    // Cargar datos del usuario — localStorage como base, API para refrescar
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            navigate('/');
            return;
        }
        const userData = JSON.parse(storedUser);
        setUser(userData);
        setSelectedShift(userData.turno || 'morning');
        setLoading(false);

        // Refrescar desde API en background
        authService.getProfile().then(res => {
            if (res.user) {
                setUser(res.user);
                setSelectedShift(res.user.turno || 'morning');
                localStorage.setItem('user', JSON.stringify(res.user));
            }
        }).catch(() => {}); // fallback silencioso a localStorage
    }, [navigate]);

    const handleShiftConfirm = async () => {
        if (selectedShift === user.turno) {
            setShowShiftModal(false);
            return;
        }

        try {
            await userService.changeShift(user.id, selectedShift);
            const updatedUser = { ...user, turno: selectedShift };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setShiftSuccess(`Turno cambiado a ${SHIFTS[selectedShift].label} correctamente`);
            setShowShiftModal(false);
            setTimeout(() => setShiftSuccess(''), 3500);
        } catch (error) {
            console.error('Error cambiando turno:', error);
            setShiftSuccess('');
        }
    };

    const handleCodeRedeem = async () => {
        setCodeError('');
        setCodeSuccess('');
        if (!roleCode.trim()) {
            setCodeError('Introduce un código.');
            return;
        }

        setCodeLoading(true);
        try {
            const response = await userService.redeemCode(user.id, roleCode.trim());
            if (response.success) {
                const updatedUser = { ...user, role: response.newRole || 'profesor' };
                setUser(updatedUser);
                localStorage.setItem('user', JSON.stringify(updatedUser));
                setCodeSuccess('¡Rol actualizado a Profesor/PAS!');
                setRoleCode('');
            }
        } catch (error) {
            setCodeError(error.response?.data?.error || 'Código inválido o ya utilizado.');
        } finally {
            setCodeLoading(false);
        }
    };

    const handleLogout = async () => {
        await removePushListeners(); // Limpiar listeners FCM antes de cerrar sesión
        authService.logout();
        navigate('/');
    };

    if (loading) {
        return <div className="profile-wrapper"><p>Cargando...</p></div>;
    }

    if (!user) {
        return null;
    }

    const roleInfo = ROLE_CONFIG[user.role] || ROLE_CONFIG.alumno;
    const shiftInfo = SHIFTS[user.turno] || SHIFTS.morning;

    return (
        <div className="profile-wrapper">

            {/* Header */}
            <div className="profile-header">
                <button className="pf-back-btn" onClick={() => navigate('/menu')}>←</button>
                <h1 className="profile-title">👤 Mi Perfil</h1>
                <div className="pf-spacer" />
            </div>

            <div className="profile-content">

                {/* Hero */}
                <div className="profile-hero">
                    <div className="pf-avatar">{user.profileIcon || '☕'}</div>
                    <h2 className="pf-name">{user.nombre} {user.apellidos}</h2>
                    <span className="pf-role-badge" style={{ color: roleInfo.color, background: roleInfo.bg }}>
                        {roleInfo.icon} {roleInfo.label}
                    </span>
                </div>

                {/* Info */}
                <div className="pf-section">
                    <h3 className="pf-section-title">📋 Información personal</h3>
                    <div className="pf-info-grid">
                        {[
                            { label: 'Email', value: user.email },
                            { label: 'Curso', value: user.curso || 'No especificado' },
                            { label: 'Institución', value: user.institucion?.name || 'No especificada' },
                            { label: 'Turno', value: `${shiftInfo.icon} ${shiftInfo.label} — ${shiftInfo.time}` },
                        ].map(row => (
                            <div key={row.label} className="pf-info-row">
                                <span className="pf-info-label">{row.label}</span>
                                <span className="pf-info-value">{row.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Allergens */}
                <div className="pf-section">
                    <h3 className="pf-section-title">⚠️ Mis alérgenos</h3>
                    {(!user.alergenos || user.alergenos.length === 0)
                        ? <p className="pf-no-al">No tienes alérgenos registrados.</p>
                        : (
                            <div className="pf-al-chips">
                                {user.alergenos.map(id => (
                                    <span key={id} className="pf-al-chip">
                                        {ALLERGEN_MAP[id]?.icon} {ALLERGEN_MAP[id]?.name}
                                    </span>
                                ))}
                            </div>
                        )
                    }
                </div>

                {/* Shift Change - Alumnos, profesores y PAS */}
                {['alumno', 'profesor', 'pas'].includes(user.role) && (
                    <div className="pf-section">
                        <h3 className="pf-section-title">🔄 Cambio de turno</h3>
                        <p className="pf-hint">Puedes solicitar un cambio de turno una vez cada 24 horas.</p>
                        {shiftSuccess && <div className="pf-alert pf-alert-success">{shiftSuccess}</div>}
                        <button
                            className="pf-btn-shift"
                            onClick={() => { setSelectedShift(user.turno); setShowShiftModal(true); }}
                        >
                            Solicitar cambio de turno
                        </button>
                    </div>
                )}

                {/* Code Redeem - Solo para alumnos (para subir a profesor/PAS) */}
                {user.role === 'alumno' && (
                    <div className="pf-section">
                        <h3 className="pf-section-title">🔑 Canjear código de rol</h3>
                        <p className="pf-hint">Si eres Profesor o PAS, introduce el código que te han facilitado.</p>
                        <div className="pf-code-wrap">
                            <input
                                type="text"
                                className={`pf-code-input ${codeError ? 'input-err' : ''} ${codeSuccess ? 'input-ok' : ''}`}
                                placeholder="Introduce el código..."
                                value={roleCode}
                                onChange={e => { setRoleCode(e.target.value); setCodeError(''); setCodeSuccess(''); }}
                            />
                            <button className="pf-btn-redeem" onClick={handleCodeRedeem} disabled={codeLoading}>
                                {codeLoading ? <span className="pf-spinner" /> : 'Canjear'}
                            </button>
                        </div>
                        {codeError && <span className="pf-field-error">{codeError}</span>}
                        {codeSuccess && <span className="pf-field-success">{codeSuccess}</span>}
                    </div>
                )}

                {/* Admin Panel Link - Solo para admin */}
                {user.role === 'admin' && (
                    <div className="pf-section">
                        <h3 className="pf-section-title">⚙️ Administración</h3>
                        <button className="pf-btn-shift" onClick={() => navigate('/admin')}>
                            Ir al Panel de Administración
                        </button>
                    </div>
                )}

                {/* Employee Panel Link - Solo para empleados */}
                {user.role === 'empleado' && (
                    <div className="pf-section">
                        <h3 className="pf-section-title">📦 Gestión de Pedidos</h3>
                        <button className="pf-btn-shift" onClick={() => navigate('/employee/orders')}>
                            Ir a Gestión de Pedidos
                        </button>
                    </div>
                )}

                {/* Logout */}
                <button className="pf-btn-logout" onClick={handleLogout}>
                    Cerrar sesión
                </button>
            </div>

            {/* Shift Modal */}
            {showShiftModal && (
                <div className="pf-modal-overlay" onClick={() => setShowShiftModal(false)}>
                    <div className="pf-modal" onClick={e => e.stopPropagation()}>
                        <h3 className="pf-modal-title">Cambiar turno</h3>
                        <p className="pf-modal-hint">Selecciona tu nuevo turno</p>
                        <div className="pf-shift-options">
                            {Object.entries(SHIFTS).map(([id, s]) => (
                                <div
                                    key={id}
                                    className={`pf-shift-opt ${selectedShift === id ? 'selected' : ''} ${user.turno === id ? 'current' : ''}`}
                                    onClick={() => setSelectedShift(id)}
                                >
                                    <span className="pf-shift-icon">{s.icon}</span>
                                    <div>
                                        <span className="pf-shift-label">{s.label}{user.turno === id ? ' (actual)' : ''}</span>
                                        <span className="pf-shift-time">{s.time}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="pf-modal-btns">
                            <button className="pf-btn-cancel" onClick={() => setShowShiftModal(false)}>Cancelar</button>
                            <button className="pf-btn-confirm" onClick={handleShiftConfirm} disabled={selectedShift === user.turno}>
                                Confirmar cambio
                            </button>
                        </div>
                    </div>
                </div>
            )}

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
                <button className="nav-btn" onClick={() => navigate('/orders')}>
                    <span className="nav-icon">📋</span>
                    <span className="nav-label">Pedidos</span>
                </button>
                <button className="nav-btn active">
                    <span className="nav-icon">👤</span>
                    <span className="nav-label">Perfil</span>
                </button>
            </div>
        </div>
    );
};

export default UserProfile;