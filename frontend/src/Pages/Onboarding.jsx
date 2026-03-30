// src/Pages/Onboarding.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SLIDES = [
    {
        emoji: '☕',
        title: '¡Bienvenido a CaffeApp!',
        text:  'Pide tu desayuno o almuerzo en la cafetería de tu centro de forma rápida y sencilla, sin colas.',
        bg:    'linear-gradient(135deg, #6F4E37 0%, #5C4033 100%)',
        color: '#fff'
    },
    {
        emoji: '🛒',
        title: 'Elige lo que quieras',
        text:  'Explora el menú del día, añade productos al carrito y personaliza tu pedido con extras.',
        bg:    'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        color: '#fff'
    },
    {
        emoji: '💳',
        title: 'Pago seguro con tarjeta',
        text:  'Paga de forma segura con tu tarjeta. Tus datos bancarios están protegidos por Stripe.',
        bg:    'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
        color: '#fff'
    },
    {
        emoji: '🔔',
        title: 'Tu pedido listo al instante',
        text:  'Recibe tu número de pedido y recógelo cuando esté preparado. Sin esperas innecesarias.',
        bg:    'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        color: '#fff'
    }
];

const ONBOARDING_KEY = 'caffeapp_onboarding_done';

const Onboarding = () => {
    const [current, setCurrent] = useState(0);
    const navigate = useNavigate();

    const finish = () => {
        localStorage.setItem(ONBOARDING_KEY, 'true');
        navigate('/');
    };

    const next = () => {
        if (current < SLIDES.length - 1) {
            setCurrent(current + 1);
        } else {
            finish();
        }
    };

    const slide = SLIDES[current];
    const isLast = current === SLIDES.length - 1;

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            background: slide.bg,
            transition: 'background 0.4s ease',
            color: slide.color
        }}>
            {/* Skip */}
            <div style={{ textAlign: 'right', padding: '16px 20px' }}>
                {!isLast && (
                    <button
                        onClick={finish}
                        style={{
                            background: 'rgba(255,255,255,0.25)',
                            border: 'none',
                            borderRadius: 20,
                            color: '#fff',
                            padding: '6px 16px',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            fontWeight: 600
                        }}
                    >
                        Saltar
                    </button>
                )}
            </div>

            {/* Main content */}
            <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 32px',
                textAlign: 'center'
            }}>
                <div style={{ fontSize: '5rem', marginBottom: '1.5rem', lineHeight: 1 }}>
                    {slide.emoji}
                </div>
                <h1 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '1rem', lineHeight: 1.2 }}>
                    {slide.title}
                </h1>
                <p style={{ fontSize: '1rem', opacity: 0.9, lineHeight: 1.7, maxWidth: 320 }}>
                    {slide.text}
                </p>
            </div>

            {/* Bottom */}
            <div style={{ padding: '0 32px 48px' }}>
                {/* Dots */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 32 }}>
                    {SLIDES.map((_, idx) => (
                        <button
                            key={idx}
                            onClick={() => setCurrent(idx)}
                            style={{
                                width:  idx === current ? 24 : 8,
                                height: 8,
                                borderRadius: 4,
                                background: idx === current ? '#fff' : 'rgba(255,255,255,0.4)',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                transition: 'all 0.3s ease'
                            }}
                        />
                    ))}
                </div>

                {/* Button */}
                <button
                    onClick={next}
                    style={{
                        width: '100%',
                        padding: '16px',
                        background: '#fff',
                        color: '#1a1a2e',
                        border: 'none',
                        borderRadius: 14,
                        fontSize: '1rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                        maxWidth: 360,
                        display: 'block',
                        margin: '0 auto'
                    }}
                >
                    {isLast ? '¡Empezar ahora!' : 'Siguiente'}
                </button>
            </div>
        </div>
    );
};

export { ONBOARDING_KEY };
export default Onboarding;
