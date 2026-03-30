// src/pages/Login.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';
import { ONBOARDING_KEY } from './Onboarding';
import { registerPushNotifications } from '../utils/pushNotifications';
import '../styles/Login.css';

const Login = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const onboardingDone = localStorage.getItem(ONBOARDING_KEY) === 'true';

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await authService.login(formData.email, formData.password);

            if (response.success) {
                localStorage.setItem('token', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));

                // Registrar notificaciones push y guardar token FCM
                registerPushNotifications(async (fcmToken) => {
                    try { await authService.saveFcmToken(fcmToken); } catch (_) {}
                });

                const role = response.user.role;
                if (role === 'admin') navigate('/admin');
                else if (role === 'empleado') navigate('/employee/orders');
                else navigate('/menu');
            }
        } catch (err) {
            console.error('Error en login:', err);
            setError(
                err.response?.data?.error ||
                'Error al iniciar sesión. Verifica tus credenciales.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-wrapper d-flex align-items-center justify-content-center min-vh-100">
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
                        <div className="login-card shadow-lg rounded-4 p-4 p-md-5 bg-white">
                            {/* Header */}
                            <div className="login-header text-center mb-4 mb-md-5">
                                <h1 className="h2 fw-bold text-dark mb-2">Bienvenido a CaffeApp</h1>
                                <p className="text-muted small">Inicia sesión en tu cuenta</p>
                            </div>

                            {/* Error Alert */}
                            {error && (
                                <div className="alert alert-danger alert-dismissible fade show d-flex align-items-center" role="alert">
                                    <span className="me-2">⚠️</span>
                                    <div>{error}</div>
                                    <button type="button" className="btn-close" onClick={() => setError('')}></button>
                                </div>
                            )}

                            {/* Form */}
                            <form onSubmit={handleSubmit}>
                                {/* Email */}
                                <div className="mb-3 mb-md-4">
                                    <label htmlFor="email" className="form-label fw-600 text-uppercase small">
                                        Correo Electrónico
                                    </label>
                                    <input
                                        type="email"
                                        className="form-control form-control-lg rounded-3"
                                        id="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="tu@email.com"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                {/* Password */}
                                <div className="mb-4 mb-md-5">
                                    <label htmlFor="password" className="form-label fw-600 text-uppercase small">
                                        Contraseña
                                    </label>
                                    <input
                                        type="password"
                                        className="form-control form-control-lg rounded-3"
                                        id="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        placeholder="••••••••"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                {/* Submit Button */}
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg w-100 fw-bold rounded-3 mb-3"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            Iniciando sesión...
                                        </>
                                    ) : (
                                        'Iniciar Sesión'
                                    )}
                                </button>
                            </form>

                            {/* Footer */}
                            <div className="login-footer text-center pt-3 border-top">
                                <Link to="/forgot-password" className="text-decoration-none small" style={{ color: '#6F4E37' }}>
                                    ¿Olvidaste tu contraseña?
                                </Link>
                                <p className="mt-2 mb-0 small text-muted">
                                    ¿No tienes cuenta? <Link to="/register" className="text-decoration-none fw-bold" style={{ color: '#6F4E37' }}>Regístrate</Link>
                                </p>
                                {!onboardingDone && (
                                    <p className="mt-2 mb-0">
                                        <Link to="/onboarding" className="text-decoration-none small" style={{ color: '#9ca3af' }}>
                                            Ver introducción
                                        </Link>
                                    </p>
                                )}
                                <p className="mt-2 mb-0">
                                    <Link to="/legal?tab=privacy" className="text-decoration-none small me-2" style={{ color: '#9ca3af' }}>Privacidad</Link>
                                    <Link to="/legal?tab=terms"   className="text-decoration-none small"     style={{ color: '#9ca3af' }}>Términos</Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
