// src/components/ProtectedRoute.jsx
// Protege rutas según autenticación y rol del usuario.
// Decodifica el JWT localmente (solo para comprobar expiración — la
// verificación real de firma siempre la hace el backend).

import { Navigate } from 'react-router-dom';

// Devuelve el payload del JWT sin verificar la firma, o null si es inválido/expirado.
// IMPORTANTE: JWT usa base64url (RFC 4648) que reemplaza '+' por '-' y '/' por '_',
// y omite el padding '='. atob() solo entiende base64 estándar, por eso hay que
// normalizar antes de decodificar — sin esto los tokens con esos bytes lanzarían
// una excepción y el usuario sería expulsado al login con sesión válida.
const decodeToken = (token) => {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;

        // Convertir base64url → base64 estándar y restaurar padding
        const base64 = parts[1]
            .replace(/-/g, '+')
            .replace(/_/g, '/')
            .padEnd(parts[1].length + (4 - parts[1].length % 4) % 4, '=');

        const payload = JSON.parse(atob(base64));

        // Comprobar expiración
        if (!payload.exp || payload.exp * 1000 < Date.now()) return null;
        return payload;
    } catch {
        return null;
    }
};

// Página de destino según rol (para redirecciones tras login o acceso denegado)
const homeByRole = (role) => {
    if (role === 'admin')    return '/admin';
    if (role === 'empleado') return '/employee/orders';
    return '/menu'; // alumno, profesor, pas
};

// ─── Rutas protegidas ──────────────────────────────────────────────────────
// requiredRoles: array de roles permitidos. Vacío = cualquier usuario autenticado.
//
// Ejemplo de uso:
//   <Route path="/menu" element={<ProtectedRoute><MenuCatalog /></ProtectedRoute>} />
//   <Route path="/admin/*" element={<ProtectedRoute requiredRoles={['admin']}><AdminApp /></ProtectedRoute>} />

export const ProtectedRoute = ({ children, requiredRoles = [] }) => {
    const token = localStorage.getItem('token');
    const user  = JSON.parse(localStorage.getItem('user') || '{}');

    // Sin token → login
    if (!token) return <Navigate to="/" replace />;

    // Token expirado → limpiar y login
    const payload = decodeToken(token);
    if (!payload) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        return <Navigate to="/" replace />;
    }

    // Rol no permitido → redirigir a su página correspondiente
    if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
        return <Navigate to={homeByRole(user.role)} replace />;
    }

    return children;
};

// ─── Rutas solo para no autenticados (login, registro) ────────────────────
// Si el usuario ya tiene sesión activa, lo manda a su página de inicio.

export const PublicOnlyRoute = ({ children }) => {
    const token = localStorage.getItem('token');
    const user  = JSON.parse(localStorage.getItem('user') || '{}');

    if (token && decodeToken(token)) {
        return <Navigate to={homeByRole(user.role)} replace />;
    }

    return children;
};

export default ProtectedRoute;
