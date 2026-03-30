// src/Pages/Legal.jsx
import { useSearchParams, Link } from 'react-router-dom';
import '../styles/Login.css';

const SECTIONS = {
    privacy: {
        title: 'Política de Privacidad',
        icon: '🔐',
        content: [
            {
                heading: '1. Responsable del tratamiento',
                text: 'CaffeApp es una aplicación de gestión de pedidos para la cafetería escolar. El responsable del tratamiento de los datos es el centro educativo que utiliza la aplicación.'
            },
            {
                heading: '2. Datos que recopilamos',
                text: 'Recopilamos los siguientes datos personales: nombre y apellidos, dirección de correo electrónico, turno y curso académico, alérgenos alimentarios indicados voluntariamente, historial de pedidos realizados a través de la aplicación.'
            },
            {
                heading: '3. Finalidad del tratamiento',
                text: 'Los datos se utilizan exclusivamente para: gestionar tu cuenta de usuario, procesar y gestionar tus pedidos en la cafetería, enviarte notificaciones relacionadas con tus pedidos, y comunicaciones de servicio como recuperación de contraseña.'
            },
            {
                heading: '4. Base legal',
                text: 'El tratamiento de tus datos se basa en la ejecución del servicio solicitado (gestión de pedidos) y en el consentimiento otorgado al registrarte en la aplicación.'
            },
            {
                heading: '5. Conservación de datos',
                text: 'Tus datos se conservarán mientras mantengas una cuenta activa en la aplicación. Al dar de baja tu cuenta, los datos serán eliminados o anonimizados conforme a la normativa vigente.'
            },
            {
                heading: '6. Tus derechos',
                text: 'Tienes derecho a acceder, rectificar, suprimir y portar tus datos, así como a limitar u oponerte a su tratamiento. Puedes ejercer estos derechos contactando con el administrador de tu centro educativo.'
            },
            {
                heading: '7. Seguridad',
                text: 'Aplicamos medidas técnicas y organizativas para proteger tus datos: contraseñas cifradas con bcrypt, comunicaciones cifradas mediante HTTPS, tokens de sesión con caducidad, y acceso restringido por roles.'
            },
            {
                heading: '8. Pagos',
                text: 'Los pagos se procesan a través de Stripe, Inc. CaffeApp no almacena datos de tarjetas de crédito. Stripe cumple con el estándar PCI-DSS. Consulta la política de privacidad de Stripe en stripe.com/privacy.'
            }
        ]
    },
    terms: {
        title: 'Términos de Uso',
        icon: '📋',
        content: [
            {
                heading: '1. Aceptación',
                text: 'Al usar CaffeApp aceptas estos términos. Si no estás de acuerdo, no uses la aplicación.'
            },
            {
                heading: '2. Uso permitido',
                text: 'CaffeApp está destinada exclusivamente a alumnos, profesores, PAS y empleados del centro educativo al que perteneces. Está prohibido el uso de la aplicación con fines distintos a la gestión de pedidos en la cafetería escolar.'
            },
            {
                heading: '3. Cuenta de usuario',
                text: 'Eres responsable de mantener la confidencialidad de tu contraseña y de todas las actividades realizadas desde tu cuenta. Notifica inmediatamente cualquier uso no autorizado al administrador del centro.'
            },
            {
                heading: '4. Pedidos y pagos',
                text: 'Los pedidos realizados a través de la aplicación tienen carácter vinculante. Una vez confirmado el pago, el pedido no puede cancelarse salvo por decisión del establecimiento. Los precios son los establecidos por la cafetería del centro.'
            },
            {
                heading: '5. Alérgenos',
                text: 'La información sobre alérgenos proporcionada en la aplicación es orientativa. Si tienes alergias o intolerancias alimentarias graves, consulta siempre directamente con el personal de la cafetería antes de realizar tu pedido.'
            },
            {
                heading: '6. Disponibilidad',
                text: 'Nos esforzamos por mantener la aplicación disponible, pero no garantizamos un servicio ininterrumpido. Podemos realizar mantenimientos o actualizaciones que interrumpan temporalmente el servicio.'
            },
            {
                heading: '7. Modificaciones',
                text: 'Nos reservamos el derecho de modificar estos términos en cualquier momento. Los cambios serán notificados en la aplicación. El uso continuado de la aplicación tras los cambios implica la aceptación de los nuevos términos.'
            },
            {
                heading: '8. Contacto',
                text: 'Para cualquier consulta sobre estos términos o sobre el uso de la aplicación, contacta con el administrador de tu centro educativo.'
            }
        ]
    }
};

const Legal = () => {
    const [searchParams] = useSearchParams();
    const tab = searchParams.get('tab') === 'terms' ? 'terms' : 'privacy';
    const section = SECTIONS[tab];

    return (
        <div style={{ minHeight: '100vh', background: '#f8f5f2' }}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, #6F4E37 0%, #5C4033 100%)',
                padding: '24px 20px',
                textAlign: 'center'
            }}>
                <h1 style={{ color: '#fff', margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>
                    ☕ CaffeApp
                </h1>
                <p style={{ color: '#f5e6d3', margin: '4px 0 0', fontSize: '0.85rem' }}>
                    Información legal
                </p>
            </div>

            {/* Tabs */}
            <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb' }}>
                <div className="container">
                    <div className="d-flex">
                        <Link
                            to="/legal?tab=privacy"
                            style={{
                                padding: '14px 20px',
                                textDecoration: 'none',
                                fontWeight: 600,
                                fontSize: '0.9rem',
                                borderBottom: tab === 'privacy' ? '3px solid #6F4E37' : '3px solid transparent',
                                color: tab === 'privacy' ? '#6F4E37' : '#6b7280'
                            }}
                        >
                            🔐 Privacidad
                        </Link>
                        <Link
                            to="/legal?tab=terms"
                            style={{
                                padding: '14px 20px',
                                textDecoration: 'none',
                                fontWeight: 600,
                                fontSize: '0.9rem',
                                borderBottom: tab === 'terms' ? '3px solid #6F4E37' : '3px solid transparent',
                                color: tab === 'terms' ? '#6F4E37' : '#6b7280'
                            }}
                        >
                            📋 Términos
                        </Link>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="container py-4" style={{ maxWidth: 720 }}>
                <div className="bg-white rounded-4 shadow-sm p-4 p-md-5">
                    <div className="text-center mb-4">
                        <div style={{ fontSize: '2.5rem' }}>{section.icon}</div>
                        <h2 className="h4 fw-bold text-dark mt-2">{section.title}</h2>
                        <p className="text-muted small">Última actualización: enero 2025</p>
                    </div>

                    {section.content.map((item, idx) => (
                        <div key={idx} className="mb-4">
                            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '0.4rem' }}>
                                {item.heading}
                            </h3>
                            <p style={{ color: '#4b5563', lineHeight: 1.7, fontSize: '0.93rem', margin: 0 }}>
                                {item.text}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="text-center mt-4 pb-4">
                    <Link to="/" className="text-decoration-none small" style={{ color: '#6F4E37' }}>
                        ← Volver al inicio de sesión
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Legal;
