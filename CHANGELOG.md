# CaffeApp — Changelog

## [0.5.0] — 2026-03-26

### Impresora térmica (ESC/POS vía TCP/IP) + ticket digital

**Por qué / qué nota el usuario:**
La documentación del proyecto especifica impresión de ticket tras el pago. Hasta ahora la pantalla de éxito mostraba solo el número de pedido en un recuadro simple. Ahora el ticket se imprime automáticamente en la impresora de la cafetería por red IP, y el cliente ve en pantalla una réplica visual del ticket con todos los detalles de su pedido.

#### Backend
- **`utils/printer.js`** → Nuevo. Servicio ESC/POS sobre TCP usando el módulo `net` nativo de Node.js (sin dependencias externas). Construye el buffer binario con comandos ESC/POS reales: cabecera centrada en doble tamaño, artículos alineados con precio, modificaciones, total en grande y corte de papel. Timeout de 5s si la impresora no responde — el pedido se crea igualmente y el error solo se loggea en consola.
- **`.env`** → Añadidas `PRINTER_ENABLED`, `PRINTER_IP`, `PRINTER_PORT`. Poner `PRINTER_ENABLED=false` para desarrollar sin impresora física.
- **`order.controller.js`** → `createOrder` llama a `printTicket()` de forma asíncrona tras crear el pedido. Nuevo `reprintOrderTicket` para duplicados.
- **`orderRoutes.js`** → Nuevo `POST /api/orders/:id/print` (requiere rol empleado/admin).

#### Frontend
- **`Checkout.jsx`** → Guarda snapshot del carrito antes de `clearCart()`. Pantalla de éxito rediseñada: banner verde + ticket visual con tipografía monoespaciada, perforaciones decorativas, artículos con modificaciones en color y total en grande.
- **`Checkout.css`** → ~160 líneas nuevas para el ticket visual.
- **`OrderManagement.jsx`** → Botón "🖨️ Reimprimir" en cada fila de pedido.
- **`api.js`** → `orderService.reprintTicket(orderId)`.

**Para configurar la impresora real:** editar `PRINTER_IP` en `.env` con la IP de la impresora en la red local y reiniciar el backend.

---

## [0.4.0] — 2026-03-26

### Páginas de cliente conectadas a la API real + Carrito global

#### Frontend

- **context/CartContext.jsx** → Nuevo. `CartProvider` con `cart[]`, `addToCart`, `removeFromCart`, `updateQty`, `clearCart`. Envuelve el Router en `App.jsx`.
- **App.jsx** → Envuelto con `<CartProvider>` para compartir el carrito en toda la app.
- **MenuCatalog.jsx**
  - Elimina `PRODUCTS` y `CATEGORIES` hardcoded
  - Carga productos desde `productService.getAll()` y categorías desde `categoryService.getAll()` en paralelo al montar
  - Iconos de categoría inferidos del nombre (sin cambio de DB)
  - Mantiene filtrado por categoría, búsqueda de texto y filtro de alérgenos — todo sobre datos reales
  - Estados: `loading`, `error` con mensajes inline
- **ProductDetail.jsx**
  - Elimina `PRODUCTS_DETAIL` hardcoded (solo 8 de 18 productos tenían datos)
  - Carga producto desde `productService.getById(id)` al montar
  - `handleAddToCart` guarda el ítem en `CartContext` con: `productId`, `name`, `image`, `basePrice`, `quantity`, `removedIngredients[]` (nombres), `extras[]`
  - Navega a `/checkout` tras añadir
- **Checkout.jsx**
  - Elimina `MOCK_CART`; lee carrito de `CartContext`
  - `removeFromCart` / `updateQty` delegan al contexto
  - En el paso de pago: llama `orderService.checkCanOrder()` → bloquea alumnos en horario escolar
  - Llama `orderService.create(items, { cardLastFour })` con el carrito transformado al formato del backend
  - En éxito: muestra número real de pedido (`CAF-XXXX`), limpia el carrito con `clearCart()`
  - Error de pago mostrado inline en el formulario de tarjeta
- **MyOrders.jsx**
  - Elimina `MOCK_ORDERS`
  - Carga pedidos desde `orderService.getMyOrders()` al montar
  - Adapta campos: `orderNumber` para display, `createdAt`, `productName`, `quantity`, `removedIngredients`, `extras`
  - Estados: `loading`, `error`, `empty` según el caso
- **OrderManagement.jsx**
  - Elimina `MOCK_ORDERS`
  - Carga pedidos desde `orderService.getByInstitution(institutionId)` — institutionId leído de localStorage
  - Nombre de institución leído directamente de `localStorage.user.institucion.name`
  - Polling automático cada 30 segundos (`setInterval`)
  - `advanceStatus` llama `orderService.updateStatus(orderId, nextStatus)` + actualiza estado local
  - Adapta campos: `orderNumber`, `createdAt`, `user.name`, `productName`, `quantity`, `removedIngredients`, `extras`
- **UserProfile.jsx**
  - Mantiene carga inicial desde localStorage (respuesta inmediata)
  - Refresca datos en background con `authService.getProfile()` → actualiza localStorage con datos frescos (alérgenos, turno, rol)

---

## [0.3.0] — 2026-03-26

### Páginas Admin conectadas a la API real

#### Backend
- **institution.controller.js**
  - `getAllInstitutions` → devuelve `employeeCount` (conteo real de empleados) y `createdAt` formateado
  - Nuevo `toggleInstitution` → `PATCH /api/institutions/:id/toggle` (invierte estado `active`)
  - Nuevo `deleteInstitution` → `DELETE /api/institutions/:id` con protección **HTTP 409** si tiene empleados
- **institutionRoutes.js**
  - Añadido `PATCH /:id/toggle`
  - `DELETE /:id` → ahora usa borrado real (antes solo desactivaba)
- **user.controller.js**
  - Nuevo `getEmployees` → `GET /api/users/employees?institution_id=` — devuelve empleados formateados para el frontend
  - Nuevo `updateEmployee` → `PUT /api/users/:id` — actualiza datos del empleado (contraseña opcional)
  - Nuevo `toggleUserActive` → `PATCH /api/users/:id/toggle`
  - `redeemCode` → corregido: ahora marca el `role_code` como `active: false` tras canjearlo (antes no lo consumía)
  - `createEmployee` → campo cambiado de `institucion` a `institution_id` para consistencia
- **userRoutes.js**
  - Añadidos: `GET /employees`, `PUT /:id`, `PATCH /:id/toggle`
- **product.controller.js**
  - `getAllProductsAdmin` → devuelve `allergens[]`, `ingredients` (string CSV), `stock`, `active` — formato compatible con el panel admin
  - `createProduct` / `updateProduct` → aceptan `stock` (antes `maxStock`), `active` (antes solo `available`), e ingredientes como string CSV o array de objetos

#### Frontend
- **services/api.js**
  - `userService` → añadidos: `getEmployees(institutionId?)`, `updateEmployee(id, data)`, `toggleEmployee(id)`
  - `institutionService` → añadidos: `toggle(id)`, `delete(id)` real; simplificados `create(name)` y `update(id, name)`
- **AdminApp.jsx** → gestiona estado `institutions[]` y lo distribuye a AdminLayout e hijos via props
- **AdminLayout.jsx**
  - Eliminado `MOCK_INSTITUTIONS` (era hardcoded con 5 instituciones falsas)
  - Carga instituciones reales desde `GET /api/institutions/all` al montar
  - Nombre y avatar del admin se leen de `localStorage` (usuario real)
  - Logout limpia localStorage
- **InstitutionAdmin.jsx** → 100% conectado a la API; carga real, spinner, errores inline en banners
- **EmployeeAdmin.jsx** → 100% conectado a la API; recarga al cambiar `activeInstitution`; instituciones desde props reales
- **ProductAdmin.jsx** → 100% conectado a la API; botón "Reset stock" operativo; stock vacío = ilimitado (`null`)
- **AdminShared.css** → añadidos `.btn-admin-secondary` y `.api-error-banner`
- **Login.jsx** → corregido: redirección por rol tras login (`admin` → `/admin`, `empleado` → `/employee/orders`, resto → `/menu`). Antes siempre iba a `/menu`

#### Migraciones necesarias en Supabase
```sql
-- Añadir columna active a users (necesaria para toggle de empleados)
ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE;
```
✅ Aplicada el 2026-03-26

---

## [0.2.0] — (Anterior al historial — código inicial)

### Estado inicial del proyecto

#### Backend
- Express + Supabase configurado con JWT, bcrypt, helmet, rate-limit, xss-clean
- Controladores implementados: auth, user, product, order, institution, allergen, category
- Rutas: `/api/auth`, `/api/users`, `/api/institutions`, `/api/products`, `/api/orders`, `/api/allergens`, `/api/categories`
- `orderCode` generado en backend formato `CAF-XXXX`
- Transacciones de pago guardadas en tabla `transaction`

#### Frontend
- 14 vistas construidas (Login, Register, MenuCatalog, ProductDetail, Checkout, MyOrders, UserProfile, OrderManagement, AdminApp, AdminLayout, InstitutionAdmin, EmployeeAdmin, ProductAdmin)
- `services/api.js` con helpers para todos los endpoints existentes
- Páginas admin con datos mock hardcoded (`MOCK_INSTITUTIONS`, `MOCK_EMPLOYEES`, `MOCK_PRODUCTS`)
- Páginas de cliente con datos mock (MenuCatalog, ProductDetail, Checkout, MyOrders, OrderManagement)

#### Base de datos (cafeteria_db_v3.sql)
- Tablas: `institution`, `users`, `allergen`, `user_allergen`, `category`, `product`, `product_allergen`, `product_ingredient`, `product_extra`, `orders`, `order_item`, `order_item_removed`, `order_item_extra`, `transaction`, `role_code`
- Datos iniciales: 4 instituciones, 18 productos, 14 alérgenos EU, 5 categorías, 2 códigos de rol

---

---

## [0.8.0] — 2026-03-26

### Bloque 2 — App Android (Capacitor) + rutas protegidas + paginación

**Por qué:** Pasos necesarios antes de añadir más funcionalidades, para que cada nueva pantalla se pruebe directamente en el móvil y la seguridad de navegación sea real desde el principio.

#### Frontend — Seguridad de navegación

- **`components/ProtectedRoute.jsx`** → Nuevo. Dos componentes:
  - `ProtectedRoute` — decodifica el JWT localmente para comprobar expiración sin llamada a la API. Si el token no existe o ha caducado limpia localStorage y redirige al login. Acepta `requiredRoles[]` para restringir por rol; si el usuario no tiene el rol redirige a su página de inicio correspondiente (admin → `/admin`, empleado → `/employee/orders`, resto → `/menu`).
  - `PublicOnlyRoute` — envuelve login y registro. Si el usuario ya tiene sesión activa lo redirige directamente a su home sin pasar por la pantalla de login.
- **`App.jsx`** → Todas las rutas envueltas con el componente correcto. Un alumno que escriba `/admin` en la barra de direcciones ahora llega a `/menu`. Un empleado que intente `/admin` llega a `/employee/orders`.

#### Frontend — Interceptor de red en `api.js`

- **401 con token activo** → sesión expirada. Limpia `localStorage` y redirige a `/` automáticamente. El usuario ve el login en lugar de una pantalla rota.
- **401 sin token** → credenciales incorrectas en el login. No redirige; deja que el formulario muestre el error normalmente.
- **Error de red (fetch lanza excepción)** → lanza un error estructurado con mensaje `'Sin conexión. Comprueba tu red e inténtalo de nuevo.'` para que los componentes puedan mostrarlo.

#### Frontend — Vite

- **`vite.config.js`** → `outDir` cambiado de `'build'` a `'dist'`. Capacitor requiere exactamente `dist/` para sincronizar los assets con el proyecto Android.

#### Android — Capacitor

- **Instalado** `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`.
- **`capacitor.config.json`** → `appId: com.caffeapp.app`, `appName: CaffeApp`, `webDir: dist`, `androidScheme: http` para desarrollo local.
- **Proyecto Android generado** en `frontend/android/` con `npx cap add android`.
- **`AndroidManifest.xml`** → añadido `android:usesCleartextTraffic="true"` para permitir HTTP durante el desarrollo. **Eliminar este flag cuando el backend tenga HTTPS en producción.**
- **Flujo de trabajo** para cada cambio en el código: `npm run build` → `npx cap sync android` → abrir en Android Studio → Run.

#### Backend — Paginación en pedidos por institución

- **`order.controller.js` `getOrdersByInstitution`** → Añadidos parámetros `page` (default 1) y `limit` (default 50, máx 100). Por defecto filtra por **el día de hoy** si no se especifica fecha — un empleado casi nunca necesita ver pedidos de días anteriores en tiempo real. La respuesta incluye `pagination: { page, limit, total, totalPages, date }`.

---

## [0.7.0] — 2026-03-26

### Bloque 1 — Correcciones de seguridad y configuración para producción

**Por qué:** Antes de añadir más funcionalidades, estos problemas debían resolverse porque afectan a la seguridad de cualquier entorno donde corra la app, independientemente de si el pago u otras features están implementadas.

#### Seguridad

- **`JWT_SECRET` regenerado** → Reemplazado el placeholder `tu_clave_secreta_super_segura_cambiar_en_produccion` por un secret real de 128 caracteres hexadecimales generado con `crypto.randomBytes(64)`. El anterior era predecible y cualquiera que lo conociera podría forjar tokens de admin.
- **`console.log` de debug eliminados del login** → `auth.controller.js` tenía 9 `console.log` que imprimían email del usuario, longitud de contraseña, ID y hash parcial en los logs del servidor. Eliminados. Solo quedan los `console.error` legítimos de errores inesperados.

#### CORS — soporte multi-origen y Capacitor Android

- **`backend/index.js`** → CORS reescrito para soportar múltiples orígenes. `FRONTEND_URL` ahora acepta una lista separada por comas. Se añade `capacitor://localhost` y `http://localhost` automáticamente para que la futura app Android con Capacitor pueda conectar sin configuración adicional. Peticiones sin `Origin` (Postman, curl) también se permiten.
- **`.env`** → `FRONTEND_URL` actualizado a `http://localhost:5173,http://localhost:3000` (Vite por defecto usa 5173, no 3000).
- **`PRINTER_ENABLED`** → Cambiado a `false` por defecto. La impresora solo debe activarse cuando hay una impresora física conectada en la red local.

#### .gitignore — protección de credenciales

- **`.gitignore` raíz** → Creado. Excluye `.env`, `node_modules/`, `dist/`, `android/`, `ios/`, archivos `.keystore` (firma Android). Sin este archivo, un `git push` podría subir las credenciales de Supabase.
- **`frontend/.gitignore`** → Añadido `.env` (antes solo ignoraba `.env.local` y variantes). El `frontend/.env` con la URL de la API tampoco debe subirse al repo.
- **`backend/.env.example`** → Creado. Documento de referencia con todas las variables necesarias y sus descripciones. Sí se sube al repo para que otros desarrolladores sepan qué configurar.

#### Base de datos

- **`cafeteria_db_v3.sql`** → `orders.user_id` añadido `ON DELETE SET NULL`. Antes, intentar eliminar un usuario con pedidos lanzaba un error de FK o dejaba registros huérfanos. Ahora los pedidos se conservan con `user_id = NULL`.

---

## [0.6.0] — 2026-03-26

### Correcciones de base de datos + tickets de cocina por rol

**Por qué / qué nota el usuario:**
Al revisar el `.sql` con los controladores del backend se detectaron inconsistencias que habrían causado fallos en producción (columna inexistente, ENUM incompleto, lógica de códigos rota). Además el ticket físico de cocina ahora tiene formato diferente según el rol del cliente: los alumnos incluyen nombre, curso y sección de alérgenos; los profesores y PAS solo llevan nombre y rol.

#### Base de datos (`cafeteria_db_v3.sql`)

- **Rol `'pas'` añadido al ENUM `role_type`** → El tipo ahora es `('alumno', 'profesor', 'pas', 'empleado', 'admin')`. Antes no existía `'pas'` y Supabase rechazaría insertar usuarios PAS.
- **Columna `active BOOLEAN NOT NULL DEFAULT TRUE` en `users`** → Ya la usaban `user.controller.js` y `toggleUserActive` pero no existía en el schema. Sin ella, activar/desactivar empleados fallaba silenciosamente.
- **Columna `fcm_token VARCHAR(255)` en `users`** → Necesaria para notificaciones push en Android (Play Store). Se guarda cuando el usuario abre la app por primera vez con Firebase Cloud Messaging.
- **Columna `role role_type` en `role_code`** → Los códigos ahora saben qué rol conceden: `PROF2024IES` → `profesor`, `PAS2024ZERPA` → `pas`. Antes `redeemCode` los igualaba a `'profesor'` siempre.
- **Columna `active` en `category`** → Permite ocultar categorías sin borrarlas (útil para menús de temporada).
- **Índices añadidos** → `idx_users_active`, `idx_user_allergen_user`, `idx_product_allergen_prod`, `idx_order_item_order`.
- **Usuarios de prueba** → Un usuario de cada rol con contraseña `password` para pruebas de desarrollo.

#### Backend

- **`utils/printer.js`** → Sistema de tickets de cocina dual:
  - **Alumno** → Nombre, Rol, Curso, Fecha/hora, artículos con modificaciones, sección de **alérgenos del cliente** con fondo invertido al final.
  - **Profesor / PAS** → Nombre, Rol, Fecha/hora, artículos (sin alérgenos, sin curso).
  - `buildTicket()` actúa como selector por `order.user.role`. Fallback genérico si rol desconocido.
- **`order.controller.js`**
  - Query de usuario ampliada a `id, name, surname, role, shift, institution_id, course` (antes faltaban datos para el ticket).
  - Consulta `user_allergen` antes de imprimir (solo si `role === 'alumno'`).
  - `printTicket()` recibe ahora `user: { name, surname, role, course, allergens[] }`.
  - `reprintOrderTicket` también recupera usuario y alérgenos del pedido original.
  - Corregido: columna era `course` (no `curso`) en todas las referencias.
- **`user.controller.js`** → `redeemCode` usa `roleCode.role` en lugar de hardcodear `'profesor'`. El mensaje de respuesta refleja el rol real concedido.
- **`auth.controller.js`** → Login bloquea cuentas inactivas con HTTP 403 y mensaje "Tu cuenta está desactivada. Contacta con el administrador."
- **`auth.middleware.js`** → `checkProfesorOrAdmin` acepta ahora `'pas'` además de `'profesor'` y `'admin'`. Sin este cambio los usuarios PAS recibían 403 en sus rutas.

---

## [1.5.0] — 2026-03-27

### Correcciones post-notificaciones + revisión de pendientes

**Por qué:** Tras las pruebas reales de push notifications en el emulador Android se detectaron gaps en el flujo de logout y se realizó una auditoría completa del código para documentar todos los pendientes antes del Bloque 6.

#### Frontend
- **`Pages/UserProfile.jsx`** → `handleLogout` ahora es `async` y llama a `removePushListeners()` antes de cerrar sesión. Sin esto los listeners FCM quedaban activos aunque el usuario hubiera salido — podría recibir notificaciones de otra sesión.
- **`utils/pushNotifications.js`** → Canal de notificación `default` creado con `IMPORTANCE_HIGH` antes del registro — Android 8+ descarta silenciosamente las notificaciones si no existe el canal. Banner personalizado en primer plano via `window.dispatchEvent('caffeapp:notification')`.
- **`App.jsx`** → `NotificationBanner` maneja el evento `caffeapp:notification` (primer plano) y `caffeapp:notification-tapped` (navega a pedidos al tocar).

#### Diagnóstico de incidencias resueltas
- **Pedido #CAF-0009 no aparecía en dashboard empleado** → El alumno de prueba usaba una cuenta de otra institución. Solución: usar `alumno@caffeapp.com` (institución 1 = IES José Zerpa) para tests con el empleado de prueba.
- **"Error al cargar el menú" en Android tras cambio de IP** → Caché de Vite y Android Studio con la IP local anterior. Solución: `dist/` eliminado, rebuild limpio, `npx cap sync`, Invalidate Caches en Android Studio.
- **`ERR_CONNECTION_TIMED_OUT 192.168.30.27:5000`** → Servidor Vite arrancado antes del cambio de `.env`. Solución: reiniciar `npm run dev`.

#### Limitación documentada (pendiente Block 7)
- **`FRONTEND_BASE_URL` en Railway** → Aún apunta a `http://localhost:3000`. Los enlaces de los emails (recuperar contraseña, verificar cuenta) no funcionan en dispositivos reales hasta que el frontend esté desplegado en producción (Netlify/Vercel — Block 7).

---

## [1.4.0] — 2026-03-27

### Corrección crítica — Checkout pantalla en blanco en Android

**Por qué:** El componente de Checkout se ponía completamente en blanco al navegar a él desde el emulador Android. El pedido era imposible de completar.

#### Frontend
- **`Pages/Checkout.jsx`** → `CardCvcElement` estaba montado **dos veces** simultáneamente dentro del mismo `<Elements>` provider: una en el dorso visual de la tarjeta 3D y otra en el formulario real. Stripe lanza un error interno cuando detecta dos instancias del mismo tipo de elemento → el componente crasheaba sin error boundary → pantalla en blanco.
  - **Fix**: el dorso de la tarjeta 3D ahora muestra `<span>•••</span>` decorativo (clase `card-cvv-placeholder`) en lugar de un `CardCvcElement` real. Un solo `CardCvcElement` existe en el formulario.

---

## [1.3.0] — 2026-03-27

### Revisión de bugs + correcciones de seguridad

**Por qué:** Revisión exhaustiva del código completo (40 bugs detectados) antes de continuar con los bloques de producción.

#### Backend
- **`order.controller.js`** → Corregido campo inexistente `order_number` en consulta de notificaciones push — ahora usa `id` correctamente.
- **`utils/firebase.js`** → Añadido `try/catch` alrededor de `JSON.parse(FIREBASE_SERVICE_ACCOUNT)` para evitar crash si la variable de Railway está mal formateada.
- **`utils/notifications.js`** → Mensaje de notificación "listo" simplificado: eliminado "recógelo en la cafetería".
- **`package.json`** → `firebase-admin` añadido explícitamente a `dependencies` (faltaba en el commit anterior, Railway no podía instalarlo).

#### Frontend
- **`capacitor.config.json`** → `allowMixedContent: false` (seguridad). `androidScheme` revertido a `http` — con `https` el origen del emulador era `https://localhost` que no coincidía con los orígenes CORS permitidos.
- **`services/api.js`** → `URLSearchParams` protegido contra valores `undefined` en filtros de pedidos.
- **`context/CartContext.jsx`** → ID de ítem del carrito usa sufijo aleatorio además de `Date.now()` para evitar colisiones si se añaden dos ítems en el mismo milisegundo.

#### Railway / CORS
- **Variable `FRONTEND_URL`** actualizada en Railway: `capacitor://localhost,http://localhost:3000,http://localhost:5173` para permitir desarrollo local y app Android simultáneamente.

---

## [1.2.0] — 2026-03-27

### Bloque 5 — Push Notifications con Firebase Cloud Messaging (FCM)

**Por qué:** Google Play Store requiere que las apps notifiquen al usuario cuando su pedido cambia de estado. Sin notificaciones push, el usuario tiene que abrir la app manualmente para saber si su pedido está listo.

#### Backend
- **`utils/firebase.js`** → Nuevo. Inicializa Firebase Admin SDK. En desarrollo usa el archivo `firebase-service-account.json` local; en producción (Railway) lee la variable de entorno `FIREBASE_SERVICE_ACCOUNT` (JSON serializado).
- **`utils/notifications.js`** → Nuevo. Funciones `sendPushNotification`, `notifyOrderReady`, `notifyOrderPreparing`. Errores de token inválido se logean pero no rompen el flujo del pedido.
- **`Controllers/auth.controller.js`** → Nuevo endpoint `saveFcmToken`: guarda el token FCM del dispositivo en `users.fcm_token` al hacer login.
- **`Controllers/order.controller.js`** → `updateOrderStatus` ahora envía notificación push al usuario cuando el empleado cambia el estado a `preparing` o `prepared`.
- **`Routes/authRoutes.js`** → Nueva ruta `POST /api/auth/fcm-token` (requiere auth).

#### Frontend
- **`utils/pushNotifications.js`** → Nuevo. `registerPushNotifications(onToken)` solicita permisos al usuario, registra en FCM y devuelve el token. `removePushListeners()` limpia listeners al cerrar sesión. Solo activo en dispositivo nativo (no en navegador).
- **`Pages/Login.jsx`** → Tras login exitoso, llama `registerPushNotifications` y guarda el token en el backend via `authService.saveFcmToken`.
- **`services/api.js`** → `authService.saveFcmToken(fcmToken)`.
- **`android/app/build.gradle`** → Añadidas dependencias `firebase-bom:33.0.0` y `firebase-messaging`.

#### Firebase / Supabase
- Proyecto Firebase **CaffesApp** creado en `console.firebase.google.com`.
- `google-services.json` añadido en `frontend/android/app/`.
- `firebase-service-account.json` añadido en `backend/` (en `.gitignore` — nunca se sube a GitHub).
- SQL ejecutado en Supabase: `ALTER TABLE users ADD COLUMN IF NOT EXISTS fcm_token TEXT`.
- Variable `FIREBASE_SERVICE_ACCOUNT` añadida en Railway con el JSON completo de la cuenta de servicio.

**Flujo completo:**
1. Usuario hace login → app pide permisos de notificación → token FCM guardado en BD
2. Empleado pulsa "Empezar preparación" → backend envía push: *"👨‍🍳 Preparando tu pedido — #CAF-XXXX"*
3. Empleado pulsa "Marcar como listo" → backend envía push: *"☕ ¡Tu pedido está listo! — #CAF-XXXX"*

---

## [1.1.0] — 2026-03-27

### Bloque 4 — Git + GitHub + Railway (backend en producción)

**Por qué:** Google Play Store exige HTTPS real. La app en el móvil no puede conectar a `http://localhost`. Railway proporciona el backend en internet con HTTPS automático.

#### Infraestructura
- **Repositorio GitHub** → `https://github.com/keeanu-spec/CaffesAppTestRemote` creado y primer push realizado.
- **Railway** → Proyecto desplegado desde GitHub. Root directory configurado a `backend/`. Deploy automático en cada push a `main`.
- **Variables de entorno en Railway** → `NODE_ENV`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `RESEND_API_KEY`, `FRONTEND_URL`, `FRONTEND_BASE_URL`.
- **URL de producción** → `https://caffesapptestremote-production.up.railway.app`

#### Frontend
- **`frontend/.env`** → `VITE_API_URL` actualizado a la URL de Railway para producción.
- **`capacitor.config.json`** → `androidScheme: http` para el emulador; `allowMixedContent` configurado.
- Build + `npx cap sync android` realizados con la URL de producción.

#### `.gitignore` (raíz y backend)
- `firebase-service-account.json` añadido al `.gitignore` del backend — clave privada que nunca debe subirse a GitHub.

---

## [1.0.0] — 2026-03-27

### Bloque 3 — Flujos obligatorios para Google Play Store

**Por qué:** Google Play Store rechaza apps sin política de privacidad, términos de uso y flujo de recuperación de contraseña. Estos flujos son requisito mínimo para publicar.

#### Backend
- **`utils/email.js`** → Nuevo. Integración con Resend SDK. Funciones `sendPasswordResetEmail` y `sendVerificationEmail`. Sender: `CaffeApp <onboarding@resend.dev>` (sin dominio propio necesario en desarrollo).
- **`Controllers/auth.controller.js`** → Tres nuevas funciones:
  - `forgotPassword` — genera token de 32 bytes, lo guarda con expiración de 1h, envía email. Respuesta siempre genérica (anti-enumeración de emails).
  - `resetPassword` — verifica token válido y no expirado, hashea nueva contraseña, limpia token.
  - `verifyEmail` — verifica token, marca `email_verified: true`, limpia token.
  - `register` → ahora envía email de verificación y devuelve `emailVerified: false`.
- **`Routes/authRoutes.js`** → Nuevas rutas: `POST /forgot-password`, `POST /reset-password`, `POST /verify-email`.

#### Frontend
- **`Pages/ForgotPassword.jsx`** → Formulario de email. Respuesta genérica en éxito ("Revisa tu bandeja de entrada"). Link de vuelta al login.
- **`Pages/ResetPassword.jsx`** → Lee `?token=` de la URL. Formulario de nueva contraseña con confirmación. Si token ausente muestra error con link a `/forgot-password`. Redirige al login en éxito.
- **`Pages/VerifyEmail.jsx`** → Verifica el token automáticamente en `useEffect` al cargar. Estados: cargando (spinner), éxito, error.
- **`Pages/Legal.jsx`** → Política de privacidad + Términos de uso en pestañas. Contenido completo adaptado a la app (GDPR, Stripe como procesador de pagos, alérgenos).
- **`Pages/Onboarding.jsx`** → 4 slides animados con gradientes de color. Botón "Saltar". Marca `caffeapp_onboarding_done` en localStorage al terminar.
- **`Pages/Login.jsx`** → Links a `/forgot-password`, `/legal` (privacidad y términos), `/onboarding` (visible solo si no se ha visto antes).
- **`App.jsx`** → 5 nuevas rutas públicas: `/forgot-password`, `/reset-password`, `/verify-email`, `/legal`, `/onboarding`.
- **`services/api.js`** → `authService.forgotPassword`, `authService.resetPassword`, `authService.verifyEmail`.

#### Supabase
```sql
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
  ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS email_verification_token VARCHAR(255);
```

---

## [0.9.0] — 2026-03-27

### Bloque 2 — Pasarela de pago real con Stripe

**Por qué:** La app necesita cobrar antes de crear el pedido. Sin pago real no se puede publicar en Play Store ni usar en producción.

#### Backend
- **`Controllers/order.controller.js`** → Reescrito completamente:
  - `createPaymentIntent` → valida productos y stock, calcula total, crea `PaymentIntent` en Stripe (en céntimos), devuelve `clientSecret`.
  - `createOrder` → ahora requiere `paymentIntentId`. Recupera el PI de Stripe, verifica `status === 'succeeded'`, comprueba que el PI no fue usado antes (anti-duplicado con tabla `transaction`), verifica que el importe coincide con el total calculado (anti-manipulación de precios desde el frontend). Guarda `payment_reference`.
  - Helper `alumnoCanOrderNow(shift)` extraído para evitar duplicación de código.
- **`Routes/orderRoutes.js`** → Nueva ruta `POST /orders/create-payment-intent` (requiere auth).

#### Frontend
- **`Pages/Checkout.jsx`** → Reescrito con Stripe Elements:
  - `loadStripe(VITE_STRIPE_PUBLIC_KEY)` inicializado fuera del componente (evita recrear en cada render).
  - Elementos individuales: `CardNumberElement`, `CardExpiryElement`, `CardCvcElement` — formulario visual de tarjeta real con campos separados.
  - Flujo: carrito → `createPaymentIntent` (obtiene `clientSecret`) → `stripe.confirmCardPayment` → `orderService.create(items, paymentIntentId)` → ticket de éxito.
  - Estados: `'cart'` | `'loadingPayment'` | `'payment'` | `'success'`.
- **`services/api.js`** → `orderService.createPaymentIntent(items)`, `orderService.create(items, paymentIntentId)`.
- **`frontend/.env`** → `VITE_STRIPE_PUBLIC_KEY` añadida.
- **`Checkout.css`** → Estilos para los campos Stripe, banner de error de pago y resumen mini.

#### Backend `.env`
- `STRIPE_SECRET_KEY` añadida.
- `RESEND_API_KEY` añadida.
- `FRONTEND_BASE_URL` añadida.
- `NODE_ENV=development` añadida (limiter 50 intentos/h en dev vs 5 en producción).

**Tarjetas de prueba Stripe:** `4242 4242 4242 4242` (éxito), `4000 0000 0000 0002` (rechazada).

---

## Pendiente (próximas iteraciones)

- [x] Conectar páginas de cliente a la API real
- [x] Carrito global con persistencia en localStorage
- [x] Ticket físico ESC/POS + ticket digital en pantalla
- [x] Pasarela de pago real con Stripe (anti-fraude, anti-duplicado)
- [x] Flujos Play Store: forgot password, verify email, legal, onboarding
- [x] Backend en producción (Railway + HTTPS)
- [x] Push notifications con Firebase FCM (canal Android 8+, banner primer plano)
- [x] Protección de rutas por rol
- [x] Corrección pantalla en blanco Checkout (CardCvcElement duplicado)
- [x] Listeners FCM limpiados correctamente en logout
- [ ] Bloque 6: Icono app (taza café), splash screen, Sentry, Morgan logging
- [ ] Bloque 7: Keystore, AAB firmado, Google Play Console, publicación
- [ ] Pendiente producción: `FRONTEND_BASE_URL` en Railway → URL real frontend desplegado
