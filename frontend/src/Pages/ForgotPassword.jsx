// src/Pages/ForgotPassword.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/api';
import '../styles/Login.css';

const ForgotPassword = () => {
    const [email,   setEmail]   = useState('');
    const [sent,    setSent]    = useState(false);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await authService.forgotPassword(email);
            setSent(true);
        } catch (err) {
            setError(err?.response?.data?.error || 'Error al enviar el email. Inténtalo de nuevo.');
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
                                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔑</div>
                                <h1 className="h3 fw-bold text-dark mb-2">¿Olvidaste tu contraseña?</h1>
                                <p className="text-muted small">
                                    Introduce tu email y te enviaremos un enlace para restablecerla.
                                </p>
                            </div>

                            {sent ? (
                                <div className="text-center py-3">
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📬</div>
                                    <h5 className="fw-bold text-dark">Revisa tu bandeja de entrada</h5>
                                    <p className="text-muted small mt-2">
                                        Si <strong>{email}</strong> está registrado, recibirás un enlace en breve.
                                        Revisa también la carpeta de spam.
                                    </p>
                                    <p className="text-muted small">El enlace expira en 1 hora.</p>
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
                                        <div className="mb-4">
                                            <label htmlFor="email" className="form-label fw-600 text-uppercase small">
                                                Correo electrónico
                                            </label>
                                            <input
                                                type="email"
                                                className="form-control form-control-lg rounded-3"
                                                id="email"
                                                value={email}
                                                onChange={e => setEmail(e.target.value)}
                                                placeholder="tu@email.com"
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
                                                    Enviando...
                                                </>
                                            ) : 'Enviar enlace'}
                                        </button>
                                    </form>
                                </>
                            )}

                            <div className="text-center pt-3 border-top">
                                <Link to="/" className="text-decoration-none small" style={{ color: '#6F4E37' }}>
                                    ← Volver al inicio de sesión
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
