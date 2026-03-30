import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';

// Vistas públicas
import Login         from './Pages/Login';
import Register      from './Pages/Register';
import ForgotPassword from './Pages/ForgotPassword';
import ResetPassword  from './Pages/ResetPassword';
import VerifyEmail    from './Pages/VerifyEmail';
import Legal          from './Pages/Legal';
import Onboarding     from './Pages/Onboarding';

// Vistas de cliente
import MenuCatalog   from './Pages/MenuCatalog';
import ProductDetail from './Pages/ProductDetail';
import Checkout      from './Pages/Checkout';
import MyOrders      from './Pages/MyOrders';
import Tickets       from './Pages/Tickets';
import UserProfile   from './Pages/UserProfile';

// Vista de empleado
import OrderManagement from './Pages/OrderManagement';

// Panel de administración (subrutas internas)
import AdminApp from './Pages/Admin/AdminApp';

/* ─────────────────────────────────────────────────────────────────────────
   Banner de notificación en primer plano
   Aparece cuando llega una push con la app abierta (Android no lo muestra
   automáticamente en ese caso).
───────────────────────────────────────────────────────────────────────── */
const BANNER_DURATION = 4500; // ms que tarda en desaparecer

function NotificationBanner({ toast, onClose }) {
    if (!toast) return null;
    return (
        <div
            onClick={onClose}
            style={{
                position:     'fixed',
                top:          16,
                left:         '50%',
                transform:    'translateX(-50%)',
                zIndex:       9999,
                background:   '#3b1e08',
                color:        '#fff',
                borderRadius: 12,
                padding:      '12px 20px',
                minWidth:     260,
                maxWidth:     '90vw',
                boxShadow:    '0 4px 20px rgba(0,0,0,0.35)',
                cursor:       'pointer',
                animation:    'slideDown 0.3s ease'
            }}
        >
            <style>{`
                @keyframes slideDown {
                    from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
                    to   { opacity: 1; transform: translateX(-50%) translateY(0); }
                }
            `}</style>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 3 }}>
                {toast.title}
            </div>
            <div style={{ fontSize: 13, opacity: 0.88 }}>
                {toast.body}
            </div>
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────────────────
   AppContent: debe estar DENTRO del <Router> para poder usar useNavigate
───────────────────────────────────────────────────────────────────────── */
function AppContent() {
    const navigate = useNavigate();
    const [toast, setToast] = useState(null);

    useEffect(() => {
        let timer;

        // Notificación recibida con app en primer plano → mostrar banner
        const handleForeground = (e) => {
            setToast(e.detail);
            clearTimeout(timer);
            timer = setTimeout(() => setToast(null), BANNER_DURATION);
        };

        // Usuario toca la notificación → ir a mis pedidos
        const handleTapped = () => {
            setToast(null);
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const role  = user?.role;
            if (role === 'empleado' || role === 'admin') {
                navigate('/employee/orders');
            } else {
                navigate('/orders');
            }
        };

        window.addEventListener('caffeapp:notification',        handleForeground);
        window.addEventListener('caffeapp:notification-tapped', handleTapped);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('caffeapp:notification',        handleForeground);
            window.removeEventListener('caffeapp:notification-tapped', handleTapped);
        };
    }, [navigate]);

    return (
        <>
            <NotificationBanner toast={toast} onClose={() => setToast(null)} />

            <Routes>
                {/* ── Solo accesibles SIN sesión activa ──────────────────
                    Si el usuario ya tiene sesión lo redirige a su home    */}
                <Route path="/" element={
                    <PublicOnlyRoute><Login /></PublicOnlyRoute>
                } />
                <Route path="/register" element={
                    <PublicOnlyRoute><Register /></PublicOnlyRoute>
                } />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password"  element={<ResetPassword />} />
                <Route path="/verify-email"    element={<VerifyEmail />} />
                <Route path="/legal"           element={<Legal />} />
                <Route path="/onboarding"      element={<Onboarding />} />

                {/* ── Cualquier usuario autenticado ───────────────────── */}
                <Route path="/menu" element={
                    <ProtectedRoute><MenuCatalog /></ProtectedRoute>
                } />
                <Route path="/product/:id" element={
                    <ProtectedRoute><ProductDetail /></ProtectedRoute>
                } />
                <Route path="/checkout" element={
                    <ProtectedRoute><Checkout /></ProtectedRoute>
                } />
                <Route path="/orders" element={
                    <ProtectedRoute><MyOrders /></ProtectedRoute>
                } />
                <Route path="/tickets" element={
                    <ProtectedRoute><Tickets /></ProtectedRoute>
                } />
                <Route path="/profile" element={
                    <ProtectedRoute><UserProfile /></ProtectedRoute>
                } />

                {/* ── Solo empleados y admin ───────────────────────────── */}
                <Route path="/employee/orders" element={
                    <ProtectedRoute requiredRoles={['empleado', 'admin']}>
                        <OrderManagement />
                    </ProtectedRoute>
                } />

                {/* ── Solo admin ──────────────────────────────────────── */}
                <Route path="/admin/*" element={
                    <ProtectedRoute requiredRoles={['admin']}>
                        <AdminApp />
                    </ProtectedRoute>
                } />

                {/* ── Cualquier ruta desconocida → login ───────────────── */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}

function App() {
    return (
        <CartProvider>
            <Router>
                <AppContent />
            </Router>
        </CartProvider>
    );
}

export default App;
