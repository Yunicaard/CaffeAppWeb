// src/utils/email.js
// Servicio de emails transaccionales con Resend.
// En desarrollo los emails salen desde onboarding@resend.dev (dominio de pruebas).
// En producción cambiar RESEND_FROM a una dirección de tu propio dominio verificado.

const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM     = 'CaffeApp <onboarding@resend.dev>';
const APP_NAME = 'CaffeApp';
const FRONTEND = process.env.FRONTEND_BASE_URL || 'http://localhost:3000';

// ── Estilos comunes para los emails ─────────────────────────────────────────
const baseStyle = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    max-width: 520px;
    margin: 0 auto;
    background: #ffffff;
`;
const headerStyle = `
    background: linear-gradient(135deg, #6F4E37 0%, #5C4033 100%);
    padding: 32px 40px;
    text-align: center;
    border-radius: 12px 12px 0 0;
`;
const bodyStyle = `
    padding: 32px 40px;
    background: #ffffff;
`;
const footerStyle = `
    padding: 20px 40px;
    background: #f8f5f2;
    border-radius: 0 0 12px 12px;
    text-align: center;
    color: #9ca3af;
    font-size: 12px;
`;
const btnStyle = `
    display: inline-block;
    background: #6F4E37;
    color: #ffffff !important;
    text-decoration: none;
    padding: 14px 32px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 15px;
    margin: 24px 0;
`;

// ── Email: recuperación de contraseña ────────────────────────────────────────
const sendPasswordResetEmail = async ({ to, nombre, token }) => {
    const resetUrl = `${FRONTEND}/reset-password?token=${token}`;

    const html = `
    <div style="${baseStyle}">
        <div style="${headerStyle}">
            <h1 style="color:#ffffff; margin:0; font-size:26px;">☕ ${APP_NAME}</h1>
            <p style="color:#f5e6d3; margin:8px 0 0; font-size:14px;">Cafetería escolar</p>
        </div>
        <div style="${bodyStyle}">
            <h2 style="color:#1a1a2e; margin:0 0 8px;">Recuperar contraseña</h2>
            <p style="color:#4b5563; line-height:1.6;">Hola <strong>${nombre}</strong>,</p>
            <p style="color:#4b5563; line-height:1.6;">
                Recibimos una solicitud para restablecer la contraseña de tu cuenta.
                Pulsa el botón de abajo para crear una nueva contraseña:
            </p>
            <div style="text-align:center;">
                <a href="${resetUrl}" style="${btnStyle}">
                    Restablecer contraseña
                </a>
            </div>
            <p style="color:#6b7280; font-size:13px; line-height:1.6;">
                Este enlace expira en <strong>1 hora</strong>.<br/>
                Si no solicitaste este cambio, puedes ignorar este email — tu contraseña no cambiará.
            </p>
            <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;"/>
            <p style="color:#9ca3af; font-size:12px; word-break:break-all;">
                Si el botón no funciona, copia este enlace en tu navegador:<br/>
                <a href="${resetUrl}" style="color:#6F4E37;">${resetUrl}</a>
            </p>
        </div>
        <div style="${footerStyle}">
            © ${new Date().getFullYear()} ${APP_NAME} · Este es un email automático, no respondas a este mensaje.
        </div>
    </div>`;

    return resend.emails.send({
        from:    FROM,
        to,
        subject: `${APP_NAME} — Restablecer contraseña`,
        html
    });
};

// ── Email: verificación de cuenta ────────────────────────────────────────────
const sendVerificationEmail = async ({ to, nombre, token }) => {
    const verifyUrl = `${FRONTEND}/verify-email?token=${token}`;

    const html = `
    <div style="${baseStyle}">
        <div style="${headerStyle}">
            <h1 style="color:#ffffff; margin:0; font-size:26px;">☕ ${APP_NAME}</h1>
            <p style="color:#f5e6d3; margin:8px 0 0; font-size:14px;">Cafetería escolar</p>
        </div>
        <div style="${bodyStyle}">
            <h2 style="color:#1a1a2e; margin:0 0 8px;">¡Bienvenido/a a ${APP_NAME}!</h2>
            <p style="color:#4b5563; line-height:1.6;">Hola <strong>${nombre}</strong>,</p>
            <p style="color:#4b5563; line-height:1.6;">
                Ya casi está. Solo necesitamos verificar tu dirección de email
                para activar tu cuenta:
            </p>
            <div style="text-align:center;">
                <a href="${verifyUrl}" style="${btnStyle}">
                    Verificar mi cuenta
                </a>
            </div>
            <p style="color:#6b7280; font-size:13px; line-height:1.6;">
                Este enlace expira en <strong>24 horas</strong>.<br/>
                Si no creaste esta cuenta, puedes ignorar este email.
            </p>
            <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0;"/>
            <p style="color:#9ca3af; font-size:12px; word-break:break-all;">
                Si el botón no funciona, copia este enlace en tu navegador:<br/>
                <a href="${verifyUrl}" style="color:#6F4E37;">${verifyUrl}</a>
            </p>
        </div>
        <div style="${footerStyle}">
            © ${new Date().getFullYear()} ${APP_NAME} · Este es un email automático, no respondas a este mensaje.
        </div>
    </div>`;

    return resend.emails.send({
        from:    FROM,
        to,
        subject: `${APP_NAME} — Verifica tu cuenta`,
        html
    });
};

module.exports = { sendPasswordResetEmail, sendVerificationEmail };
