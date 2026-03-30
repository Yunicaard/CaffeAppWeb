// src/Pages/VerifyEmail.jsx
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authService } from '../services/api';
import '../styles/Login.css';

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const token          = searchParams.get('token') || '';

    const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (!token) {
            setStatus('error');
            setMessage('El enlace de verificación no es válido.');
            return;
        }

        authService.verifyEmail(token)
            .then(data => {
                setStatus('success');
                setMessage(data?.message || '¡Cuenta verificada correctamente!');
            })
            .catch(err => {
                setStatus('error');
                setMessage(
                    err?.response?.data?.error ||
                    'El enlace no es válido o ya fue usado.'
                );
            });
    }, [token]);

    const icon    = status === 'loading' ? null
                  : status === 'success' ? '✅'
                  : '❌';
    const heading = status === 'loading' ? 'Verificando tu cuenta…'
                  : status === 'success' ? '¡Email verificado!'
                  : 'Verificación fallida';

    return (
        <div className="login-wrapper d-flex align-items-center justify-content-center min-vh-100">
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-12 col-sm-10 col-md-8 col-lg-5 col-xl-4">
                        <div className="login-card shadow-lg rounded-4 p-4 p-md-5 bg-white text-center">

                            {status === 'loading' ? (
                                <>
                                    <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }} role="status" />
                                    <h5 className="fw-bold text-dark">{heading}</h5>
                                    <p className="text-muted small mt-2">Por favor espera un momento…</p>
                                </>
                            ) : (
                                <>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{icon}</div>
                                    <h5 className="fw-bold text-dark">{heading}</h5>
                                    <p className="text-muted small mt-2">{message}</p>

                                    {status === 'success' ? (
                                        <Link
                                            to="/"
                                            className="btn btn-primary rounded-3 mt-3 w-100 fw-bold"
                                        >
                                            Ir al inicio de sesión
                                        </Link>
                                    ) : (
                                        <Link
                                            to="/"
                                            className="text-decoration-none small"
                                            style={{ color: '#6F4E37' }}
                                        >
                                            ← Volver al inicio de sesión
                                        </Link>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
