// src/Pages/ResetPassword.jsx
import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import '../styles/Login.css';

const ResetPassword = () => {
    const [searchParams]                      = useSearchParams();
    const token                               = searchParams.get('token') || '';
    const navigate                            = useNavigate();

    const [newPassword,     setNewPassword]   = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading,         setLoading]       = useState(false);
    const [error,           setError]         = useState('');
    const [done,            setDone]          = useState(false);

    // Token ausente en la URL
    if (!token) {
        return (
            <div className="login-wrapper d-flex align-items-center justify-content-center min-vh-100">
                <div className="container">
                    <div className="row justify-content-center">
                        <div className="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
                            <div className="login-card shadow-lg rounded-4 p-4 p-md-5 bg-white text-center">
                                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>❌</div>
                                <h5 className="fw-bold text-dark">Enlace no válido</h5>
                                <p className="text-muted small mt-2">
                                    Este enlace de recuperación no es válido o ha expirado.
                                </p>
                                <Link to="/forgot-password" className="btn btn-primary rounded-3 mt-2">
                                    Solicitar nuevo enlace
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (newPassword !== confirmPassword) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        if (newPassword.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres.');
            return;
        }

        setLoading(true);
        try {
            await authService.resetPassword(token, newPassword);
            setDone(true);
        } catch (err) {
            setError(err?.response?.data?.error || 'Error al restablecer la contraseña. El enlace puede haber expirado.');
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

                            <div className="login-header text-center mb-4">
                                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔒</div>
                                <h1 className="h3 fw-bold text-dark mb-2">Nueva contraseña</h1>
                                <p className="text-muted small">
                                    Elige una contraseña segura para tu cuenta.
                                </p>
                            </div>

                            {done ? (
                                <div className="text-center py-3">
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
                                    <h5 className="fw-bold text-dark">¡Contraseña actualizada!</h5>
                                    <p className="text-muted small mt-2">
                                        Ya puedes iniciar sesión con tu nueva contraseña.
                                    </p>
                                    <button
                                        className="btn btn-primary rounded-3 mt-2 w-100 fw-bold"
                                        onClick={() => navigate('/')}
                                    >
                                        Ir al inicio de sesión
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {error && (
                                        <div className="alert alert-danger d-flex align-items-center" role="alert">
                                            <span className="me-2">⚠️</span>
                                            <div>{error}</div>
                                        </div>
                                    )}
                                    <form onSubmit={handleSubmit}>
                                        <div className="mb-3">
                                            <label htmlFor="newPassword" className="form-label fw-600 text-uppercase small">
                                                Nueva contraseña
                                            </label>
                                            <input
                                                type="password"
                                                className="form-control form-control-lg rounded-3"
                                                id="newPassword"
                                                value={newPassword}
                                                onChange={e => setNewPassword(e.target.value)}
                                                placeholder="Mínimo 6 caracteres"
                                                required
                                                disabled={loading}
                                            />
                                        </div>
                                        <div className="mb-4">
                                            <label htmlFor="confirmPassword" className="form-label fw-600 text-uppercase small">
                                                Confirmar contraseña
                                            </label>
                                            <input
                                                type="password"
                                                className="form-control form-control-lg rounded-3"
                                                id="confirmPassword"
                                                value={confirmPassword}
                                                onChange={e => setConfirmPassword(e.target.value)}
                                                placeholder="Repite la contraseña"
                                                required
                                                disabled={loading}
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            className="btn btn-primary btn-lg w-100 fw-bold rounded-3 mb-3"
                                            disabled={loading}
                                        >
                                            {loading ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" />
                                                    Guardando...
                                                </>
                                            ) : 'Guardar contraseña'}
                                        </button>
                                    </form>
                                </>
                            )}

                            {!done && (
                                <div className="text-center pt-3 border-top">
                                    <Link to="/" className="text-decoration-none small" style={{ color: '#6F4E37' }}>
                                        ← Volver al inicio de sesión
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;
