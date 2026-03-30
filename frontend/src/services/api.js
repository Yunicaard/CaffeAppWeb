// services/api.js
// Servicio de conexión con el backend CaffeApp

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper para peticiones
const request = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');

    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
            ...options.headers
        },
        ...options
    };

    let response;
    try {
        response = await fetch(`${API_URL}${endpoint}`, config);
    } catch {
        // Sin conexión o servidor caído
        throw {
            response: { data: { error: 'Sin conexión. Comprueba tu red e inténtalo de nuevo.' } },
            status: 0,
            isNetworkError: true
        };
    }

    const data = await response.json();

    if (!response.ok) {
        // 401 con token activo = sesión expirada → limpiar y redirigir al login
        if (response.status === 401 && token) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/';
        }
        throw { response: { data }, status: response.status };
    }

    return data;
};

// ============================================
// AUTENTICACIÓN
// ============================================
export const authService = {
    login: async (email, password) => {
        return request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    },

    register: async (userData) => {
        return request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    getProfile: async () => {
        return request('/auth/profile');
    },

    changePassword: async (currentPassword, newPassword) => {
        return request('/auth/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword, newPassword })
        });
    },

    forgotPassword: async (email) => {
        return request('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email })
        });
    },

    resetPassword: async (token, newPassword) => {
        return request('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ token, newPassword })
        });
    },

    verifyEmail: async (token) => {
        return request('/auth/verify-email', {
            method: 'POST',
            body: JSON.stringify({ token })
        });
    },

    saveFcmToken: async (fcmToken) => {
        return request('/auth/fcm-token', {
            method: 'POST',
            body: JSON.stringify({ fcmToken })
        });
    },

    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
};

// ============================================
// USUARIOS
// ============================================
export const userService = {
    getAll: async () => {
        return request('/users');
    },

    getEmployees: async (institutionId = null) => {
        const query = institutionId ? `?institution_id=${institutionId}` : '';
        return request(`/users/employees${query}`);
    },

    getByRole: async (role) => {
        return request(`/users/role/${role}`);
    },

    getByInstitution: async (institutionId) => {
        return request(`/users/institution/${institutionId}`);
    },

    createEmployee: async (employeeData) => {
        return request('/users/employee', {
            method: 'POST',
            body: JSON.stringify(employeeData)
        });
    },

    updateEmployee: async (userId, employeeData) => {
        return request(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(employeeData)
        });
    },

    toggleEmployee: async (userId) => {
        return request(`/users/${userId}/toggle`, {
            method: 'PATCH'
        });
    },

    changeShift: async (userId, turno) => {
        return request(`/users/${userId}/shift`, {
            method: 'PUT',
            body: JSON.stringify({ turno })
        });
    },

    changeIcon: async (userId, profileIcon) => {
        return request(`/users/${userId}/icon`, {
            method: 'PUT',
            body: JSON.stringify({ profileIcon })
        });
    },

    updateAllergens: async (userId, alergenos) => {
        return request(`/users/${userId}/allergens`, {
            method: 'PUT',
            body: JSON.stringify({ alergenos })
        });
    },

    redeemCode: async (userId, codigo) => {
        return request(`/users/${userId}/redeem`, {
            method: 'POST',
            body: JSON.stringify({ codigo })
        });
    },

    delete: async (userId) => {
        return request(`/users/${userId}`, {
            method: 'DELETE'
        });
    }
};

// ============================================
// PRODUCTOS
// ============================================
export const productService = {
    getAll: async () => {
        return request('/products');
    },

    getById: async (productId) => {
        return request(`/products/${productId}`);
    },

    getAllAdmin: async () => {
        return request('/products/admin');
    },

    create: async (productData) => {
        return request('/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
    },

    update: async (productId, productData) => {
        return request(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify(productData)
        });
    },

    toggleAvailability: async (productId, available) => {
        return request(`/products/${productId}/availability`, {
            method: 'PATCH',
            body: JSON.stringify({ available })
        });
    },

    resetDailyStock: async () => {
        return request('/products/reset-stock', {
            method: 'POST'
        });
    },

    delete: async (productId) => {
        return request(`/products/${productId}`, {
            method: 'DELETE'
        });
    }
};

// ============================================
// PEDIDOS
// ============================================
export const orderService = {
    checkCanOrder: async () => {
        return request('/orders/can-order');
    },

    // Paso 1: crear PaymentIntent en Stripe y obtener clientSecret
    createPaymentIntent: async (items) => {
        return request('/orders/create-payment-intent', {
            method: 'POST',
            body: JSON.stringify({ items })
        });
    },

    // Paso 2: confirmar el pedido una vez Stripe ha procesado el pago
    create: async (items, paymentIntentId) => {
        return request('/orders', {
            method: 'POST',
            body: JSON.stringify({ items, paymentIntentId })
        });
    },

    getMyOrders: async () => {
        return request('/orders/my-orders');
    },

    getByInstitution: async (institutionId, filters = {}) => {
        const params = new URLSearchParams();
        if (filters.status && filters.status !== 'undefined') params.append('status', filters.status);
        if (filters.date   && filters.date   !== 'undefined') params.append('date',   filters.date);

        const query = params.toString() ? `?${params}` : '';
        return request(`/orders/institution/${institutionId}${query}`);
    },

    updateStatus: async (orderId, status) => {
        return request(`/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status })
        });
    },

    reprintTicket: async (orderId) => {
        return request(`/orders/${orderId}/print`, {
            method: 'POST'
        });
    }
};

// ============================================
// INSTITUCIONES
// ============================================
export const institutionService = {
    getActive: async () => {
        return request('/institutions');
    },

    getAll: async () => {
        return request('/institutions/all');
    },

    getById: async (id) => {
        return request(`/institutions/${id}`);
    },

    create: async (name) => {
        return request('/institutions', {
            method: 'POST',
            body: JSON.stringify({ name })
        });
    },

    update: async (id, name) => {
        return request(`/institutions/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ name })
        });
    },

    toggle: async (id) => {
        return request(`/institutions/${id}/toggle`, {
            method: 'PATCH'
        });
    },

    delete: async (id) => {
        return request(`/institutions/${id}`, {
            method: 'DELETE'
        });
    }
};

// ============================================
// ALÉRGENOS
// ============================================
export const allergenService = {
    getAll: async () => {
        return request('/allergens');
    },

    getById: async (id) => {
        return request(`/allergens/${id}`);
    },

    create: async (allergenData) => {
        return request('/allergens', {
            method: 'POST',
            body: JSON.stringify(allergenData)
        });
    },

    update: async (id, allergenData) => {
        return request(`/allergens/${id}`, {
            method: 'PUT',
            body: JSON.stringify(allergenData)
        });
    },

    delete: async (id) => {
        return request(`/allergens/${id}`, {
            method: 'DELETE'
        });
    }
};

// ============================================
// CATEGORÍAS
// ============================================
export const categoryService = {
    getAll: async () => {
        return request('/categories');
    },

    create: async (categoryData) => {
        return request('/categories', {
            method: 'POST',
            body: JSON.stringify(categoryData)
        });
    },

    update: async (id, categoryData) => {
        return request(`/categories/${id}`, {
            method: 'PUT',
            body: JSON.stringify(categoryData)
        });
    },

    delete: async (id) => {
        return request(`/categories/${id}`, {
            method: 'DELETE'
        });
    }
};

// Export por defecto para compatibilidad
export default {
    auth: authService,
    user: userService,
    product: productService,
    order: orderService,
    institution: institutionService,
    allergen: allergenService,
    category: categoryService
};
