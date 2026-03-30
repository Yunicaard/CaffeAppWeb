# CaffeApp - Backend API v3

API REST para el sistema de pedidos de cafetería del IES José Zerpa.

## 🚀 Instalación

```bash
# Instalar dependencias
npm install

# Copiar archivo de configuración
cp .env.example .env

# Editar .env con tus credenciales de Supabase
nano .env

# Ejecutar en desarrollo
npm run dev

# Ejecutar en producción
npm start
```

## 📦 Requisitos

- Node.js >= 18
- Cuenta en Supabase con la base de datos configurada

## 🗄️ Base de Datos

Ejecuta el script `cafeteria_db_v3.sql` en tu proyecto de Supabase para crear las tablas necesarias.

## 🔑 Variables de Entorno

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto del servidor (default: 5000) |
| `SUPABASE_URL` | URL de tu proyecto Supabase |
| `SUPABASE_KEY` | Clave anon de Supabase |
| `JWT_SECRET` | Clave secreta para JWT |
| `FRONTEND_URL` | URL del frontend para CORS |

## 📡 Endpoints API

### Autenticación
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Registrar usuario |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/profile` | Obtener perfil |
| PUT | `/api/auth/password` | Cambiar contraseña |

### Usuarios
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/users` | Listar usuarios (Admin) |
| POST | `/api/users/employee` | Crear empleado (Admin) |
| PUT | `/api/users/:id/shift` | Cambiar turno |
| PUT | `/api/users/:id/icon` | Cambiar icono |
| PUT | `/api/users/:id/allergens` | Actualizar alérgenos |
| POST | `/api/users/:id/redeem` | Canjear código profesor |

### Productos
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/products` | Listar productos |
| GET | `/api/products/:id` | Obtener producto |
| POST | `/api/products` | Crear producto (Admin) |
| PUT | `/api/products/:id` | Actualizar producto (Admin) |
| PATCH | `/api/products/:id/availability` | Cambiar disponibilidad |

### Pedidos
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/orders/can-order` | Verificar si puede pedir |
| POST | `/api/orders` | Crear pedido |
| GET | `/api/orders/my-orders` | Mis pedidos |
| GET | `/api/orders/institution/:id` | Pedidos por institución |
| PATCH | `/api/orders/:id/status` | Cambiar estado |

### Otros
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/institutions` | Listar instituciones |
| GET | `/api/allergens` | Listar alérgenos |
| GET | `/api/categories` | Listar categorías |

## 🔒 Roles

| Rol | Permisos |
|-----|----------|
| `alumno` | Pedir con restricción horaria |
| `profesor` | Pedir sin restricción |
| `empleado` | Gestionar pedidos de su institución |
| `admin` | Control total |

## 📋 Estructura de Respuestas

### Éxito
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "error": "Mensaje de error"
}
```

## 👤 Credenciales por defecto

- **Admin**: admin@cafeteria.ies / admin123
- **Código profesor**: PROF2024IES

---

Desarrollado para el IES José Zerpa - 2º DAM
