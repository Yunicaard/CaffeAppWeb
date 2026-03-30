-- ============================================================
-- CAFETERÍA IES JOSÉ ZERPA — BASE DE DATOS v3
-- Script completo: borra todo y recrea desde cero
-- ============================================================
-- Uso: ejecutar en Supabase SQL Editor o psql
-- Para regenerar hashes de contraseña:
--   node -e "const b=require('bcryptjs'); console.log(b.hashSync('password',10))"
-- ============================================================

-- ============================================================
-- 1. LIMPIAR ESQUEMA ANTERIOR
-- ============================================================

-- Triggers
DROP TRIGGER IF EXISTS orders_updated_at ON orders;

-- Funciones
DROP FUNCTION IF EXISTS update_order_timestamp() CASCADE;
DROP FUNCTION IF EXISTS reset_daily_stock() CASCADE;

-- Tablas (CASCADE elimina FKs dependientes automáticamente)
DROP TABLE IF EXISTS order_item_extra     CASCADE;
DROP TABLE IF EXISTS order_item_removed   CASCADE;
DROP TABLE IF EXISTS order_item           CASCADE;
DROP TABLE IF EXISTS transaction          CASCADE;
DROP TABLE IF EXISTS orders               CASCADE;
DROP TABLE IF EXISTS product_extra        CASCADE;
DROP TABLE IF EXISTS product_ingredient   CASCADE;
DROP TABLE IF EXISTS product_allergen     CASCADE;
DROP TABLE IF EXISTS product              CASCADE;
DROP TABLE IF EXISTS user_allergen        CASCADE;
DROP TABLE IF EXISTS role_code            CASCADE;
DROP TABLE IF EXISTS category             CASCADE;
DROP TABLE IF EXISTS users                CASCADE;
DROP TABLE IF EXISTS allergen             CASCADE;
DROP TABLE IF EXISTS institution          CASCADE;

-- Tipos ENUM
DROP TYPE IF EXISTS shift_type          CASCADE;
DROP TYPE IF EXISTS role_type           CASCADE;
DROP TYPE IF EXISTS order_status_type   CASCADE;
DROP TYPE IF EXISTS customization_type  CASCADE;

-- ============================================================
-- 2. TIPOS ENUM
-- ============================================================

CREATE TYPE shift_type AS ENUM ('morning', 'afternoon', 'night');

-- 'pas' = Personal de Administración y Servicios
CREATE TYPE role_type AS ENUM ('alumno', 'profesor', 'pas', 'empleado', 'admin');

CREATE TYPE order_status_type AS ENUM ('ordered', 'preparing', 'prepared');

CREATE TYPE customization_type AS ENUM ('extra', 'removed');

-- ============================================================
-- 3. TABLAS
-- ============================================================

-- Instituciones educativas
CREATE TABLE institution (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    address     VARCHAR(200),
    phone       VARCHAR(20),
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Usuarios del sistema
CREATE TABLE users (
    id                SERIAL PRIMARY KEY,
    institution_id    INTEGER REFERENCES institution(id),
    name              VARCHAR(50)  NOT NULL,
    surname           VARCHAR(100) NOT NULL,
    email             VARCHAR(100) UNIQUE NOT NULL,
    password          VARCHAR(255) NOT NULL,
    course            VARCHAR(50),                        -- Solo alumnos
    shift             shift_type,                         -- Solo alumnos
    role              role_type NOT NULL DEFAULT 'alumno',
    active            BOOLEAN NOT NULL DEFAULT TRUE,      -- Para activar/desactivar cuentas
    profile_icon      VARCHAR(10) DEFAULT '☕',
    fcm_token                  VARCHAR(255),              -- Token FCM para notificaciones push (Android)
    last_shift_change          TIMESTAMP,
    -- Recuperación de contraseña
    reset_token                VARCHAR(255),
    reset_token_expires        TIMESTAMPTZ,
    -- Verificación de email
    email_verified             BOOLEAN NOT NULL DEFAULT FALSE,
    email_verification_token   VARCHAR(255),
    created_at                 TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14 Alérgenos oficiales UE
CREATE TABLE allergen (
    id      SERIAL PRIMARY KEY,
    name    VARCHAR(50) NOT NULL,
    icon    VARCHAR(10) NOT NULL
);

-- Alérgenos del usuario (relación N:M)
CREATE TABLE user_allergen (
    user_id     INTEGER REFERENCES users(id)    ON DELETE CASCADE,
    allergen_id INTEGER REFERENCES allergen(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, allergen_id)
);

-- Categorías de productos
CREATE TABLE category (
    id            VARCHAR(50) PRIMARY KEY,
    name          VARCHAR(50) NOT NULL,
    icon          VARCHAR(10) NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER DEFAULT 0
);

-- Productos
CREATE TABLE product (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    description   TEXT,
    price         DECIMAL(6,2) NOT NULL,
    image         VARCHAR(10) DEFAULT '🍽️',
    category_id   VARCHAR(50) REFERENCES category(id),
    available     BOOLEAN NOT NULL DEFAULT TRUE,
    max_stock     INTEGER,                               -- NULL = sin límite de stock
    current_stock INTEGER,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alérgenos del producto (relación N:M)
CREATE TABLE product_allergen (
    product_id  INTEGER REFERENCES product(id)  ON DELETE CASCADE,
    allergen_id INTEGER REFERENCES allergen(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, allergen_id)
);

-- Ingredientes del producto (removable = el cliente puede pedirlo sin ese ingrediente)
CREATE TABLE product_ingredient (
    id         SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES product(id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    removable  BOOLEAN DEFAULT FALSE
);

-- Extras del producto (precio adicional)
CREATE TABLE product_extra (
    id         SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES product(id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    price      DECIMAL(6,2) NOT NULL,
    icon       VARCHAR(10) DEFAULT '➕'
);

-- Pedidos
CREATE TABLE orders (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,  -- NULL si el usuario se elimina
    institution_id INTEGER REFERENCES institution(id),
    status         order_status_type NOT NULL DEFAULT 'ordered',
    subtotal       DECIMAL(8,2) NOT NULL,
    service_fee    DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    total          DECIMAL(8,2) NOT NULL,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Líneas de pedido
CREATE TABLE order_item (
    id           SERIAL PRIMARY KEY,
    order_id     INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id   INTEGER REFERENCES product(id),
    product_name VARCHAR(100) NOT NULL,
    base_price   DECIMAL(6,2) NOT NULL,
    quantity     INTEGER NOT NULL DEFAULT 1,
    item_total   DECIMAL(8,2) NOT NULL
);

-- Ingredientes eliminados de un item
CREATE TABLE order_item_removed (
    id              SERIAL PRIMARY KEY,
    order_item_id   INTEGER REFERENCES order_item(id) ON DELETE CASCADE,
    ingredient_name VARCHAR(100) NOT NULL
);

-- Extras añadidos a un item
CREATE TABLE order_item_extra (
    id            SERIAL PRIMARY KEY,
    order_item_id INTEGER REFERENCES order_item(id) ON DELETE CASCADE,
    extra_name    VARCHAR(100) NOT NULL,
    extra_price   DECIMAL(6,2) NOT NULL,
    quantity      INTEGER NOT NULL DEFAULT 1
);

-- Transacciones de pago
CREATE TABLE transaction (
    id                SERIAL PRIMARY KEY,
    order_id          INTEGER UNIQUE REFERENCES orders(id),
    amount            DECIMAL(8,2) NOT NULL,
    payment_reference VARCHAR(100),
    card_last_four    VARCHAR(4),
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Códigos de rol (para que alumnos suban a profesor/PAS)
-- 'role' indica exactamente qué rol se asigna al canjear
CREATE TABLE role_code (
    id         SERIAL PRIMARY KEY,
    code       VARCHAR(20) UNIQUE NOT NULL,
    role       role_type NOT NULL DEFAULT 'profesor',
    active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 4. DATOS INICIALES — INSTITUCIONES
-- ============================================================

INSERT INTO institution (name, address, phone) VALUES
('IES José Zerpa',  'C/ Ejemplo 123, Las Palmas',    '928123456'),
('IES Gran Vía',    'Av. Gran Vía 45, Las Palmas',   '928654321'),
('IES Politécnico', 'C/ Politécnico 78, Las Palmas', '928111222'),
('CIFP Hespérides', 'C/ Hespérides 12, Las Palmas',  '928333444');

-- ============================================================
-- 5. DATOS INICIALES — ALÉRGENOS (14 oficiales UE)
-- ============================================================

INSERT INTO allergen (id, name, icon) VALUES
(1,  'Gluten',       '🌾'),
(2,  'Crustáceos',   '🦐'),
(3,  'Huevos',       '🥚'),
(4,  'Pescado',      '🐟'),
(5,  'Cacahuetes',   '🥜'),
(6,  'Soja',         '🫘'),
(7,  'Lácteos',      '🥛'),
(8,  'Frutos secos', '🌰'),
(9,  'Apio',         '🥬'),
(10, 'Mostaza',      '🟡'),
(11, 'Sésamo',       '🫓'),
(12, 'Sulfitos',     '🍷'),
(13, 'Altramuces',   '🌿'),
(14, 'Moluscos',     '🐚');

-- ============================================================
-- 6. DATOS INICIALES — CATEGORÍAS
-- ============================================================

INSERT INTO category (id, name, icon, display_order) VALUES
('bebidas-calientes', 'Bebidas Calientes', '☕', 1),
('bebidas-frias',     'Bebidas Frías',     '🧊', 2),
('bolleria',          'Bollería',          '🥐', 3),
('comida',            'Comida',            '🥪', 4),
('postres',           'Postres',           '🍰', 5);

-- ============================================================
-- 7. DATOS INICIALES — PRODUCTOS
-- ============================================================

INSERT INTO product (id, name, description, price, image, category_id, available) VALUES
(1,  'Café Espresso',       'Café espresso intenso y cremoso, preparado con granos selectos tostados artesanalmente.',         2.50, '☕', 'bebidas-calientes', true),
(2,  'Café Latte',          'Suave café latte con leche espumosa y un toque cremoso irresistible.',                            3.50, '☕', 'bebidas-calientes', true),
(3,  'Cappuccino',          'Espresso clásico con espuma de leche densa y cremosa.',                                           3.50, '☕', 'bebidas-calientes', true),
(4,  'Chocolate Caliente',  'Chocolate fundido con leche caliente, intenso y reconfortante.',                                  3.00, '🍫', 'bebidas-calientes', true),
(5,  'Té Verde',            'Té verde japonés orgánico.',                                                                      2.00, '🍵', 'bebidas-calientes', true),
(6,  'Zumo de Naranja',     'Zumo natural recién exprimido.',                                                                  2.75, '🍊', 'bebidas-frias',     true),
(7,  'Smoothie de Fresa',   'Smoothie cremoso con fresas frescas.',                                                            4.00, '🍓', 'bebidas-frias',     true),
(8,  'Agua Mineral',        'Agua mineral natural.',                                                                           1.50, '💧', 'bebidas-frias',     true),
(9,  'Croissant',           'Croissant de mantequilla francés, hojaldrado y dorado al horno.',                                 2.25, '🥐', 'bolleria',          true),
(10, 'Muffin de Arándanos', 'Muffin esponjoso con arándanos.',                                                                 2.75, '🧁', 'bolleria',          true),
(11, 'Tostada con Tomate',  'Pan tostado con tomate y AOVE.',                                                                  3.00, '🍞', 'comida',            true),
(12, 'Sándwich Mixto',      'Sándwich clásico de jamón cocido y queso fundido a la plancha.',                                  4.50, '🥪', 'comida',            true),
(13, 'Ensalada César',      'Ensalada fresca con lechuga, pollo a la plancha, parmesano y croutons crujientes.',               5.50, '🥗', 'comida',            true),
(14, 'Wrap Vegetal',        'Tortilla con hummus y verduras.',                                                                  4.75, '🌯', 'comida',            true),
(15, 'Brownie',             'Brownie de chocolate intenso, denso y jugoso con trozos de nuez.',                                3.00, '🍫', 'postres',           true),
(16, 'Galletas de Avena',   'Galletas artesanas con chips de chocolate.',                                                      2.00, '🍪', 'postres',           true);

-- Productos con stock limitado (bocadillos)
INSERT INTO product (id, name, description, price, image, category_id, available, max_stock, current_stock) VALUES
(17, 'Bocadillo de Tortilla',       'Bocadillo con tortilla española casera.', 3.50, '🥖', 'comida', true, 35, 35),
(18, 'Medio Bocadillo de Tortilla', 'Medio bocadillo con tortilla española casera.', 2.00, '🥖', 'comida', true, 35, 35);

-- ============================================================
-- 8. DATOS INICIALES — ALÉRGENOS DE PRODUCTOS
-- ============================================================

INSERT INTO product_allergen (product_id, allergen_id) VALUES
(2,  7),                             -- Café Latte: Lácteos
(3,  7),                             -- Cappuccino: Lácteos
(4,  1), (4,  7),                    -- Chocolate Caliente: Gluten, Lácteos
(7,  7),                             -- Smoothie de Fresa: Lácteos
(9,  1), (9,  3), (9,  7),          -- Croissant: Gluten, Huevos, Lácteos
(10, 1), (10, 3), (10, 7),          -- Muffin de Arándanos: Gluten, Huevos, Lácteos
(11, 1),                             -- Tostada con Tomate: Gluten
(12, 1), (12, 7),                    -- Sándwich Mixto: Gluten, Lácteos
(13, 1), (13, 3), (13, 4), (13, 7), -- Ensalada César: Gluten, Huevos, Pescado, Lácteos
(14, 1), (14, 11),                   -- Wrap Vegetal: Gluten, Sésamo
(15, 1), (15, 3), (15, 7), (15, 8), -- Brownie: Gluten, Huevos, Lácteos, Frutos secos
(16, 1), (16, 3), (16, 7),          -- Galletas de Avena: Gluten, Huevos, Lácteos
(17, 1), (17, 3),                    -- Bocadillo de Tortilla: Gluten, Huevos
(18, 1), (18, 3);                    -- Medio Bocadillo: Gluten, Huevos

-- ============================================================
-- 9. DATOS INICIALES — INGREDIENTES DE PRODUCTOS
-- ============================================================

INSERT INTO product_ingredient (product_id, name, removable) VALUES
-- Café Espresso
(1, 'Café arábica molido', false),
(1, 'Agua filtrada',       false),
-- Café Latte
(2, 'Café arábica molido', false),
(2, 'Leche entera',        true),
(2, 'Espuma de leche',     true),
-- Cappuccino
(3, 'Café arábica molido',   false),
(3, 'Leche entera',          true),
(3, 'Espuma densa de leche', true),
(3, 'Cacao en polvo',        true),
-- Chocolate Caliente
(4, 'Chocolate negro', false),
(4, 'Leche entera',    true),
(4, 'Azúcar',          true),
-- Croissant
(9, 'Harina de trigo', false),
(9, 'Mantequilla',     false),
(9, 'Huevo',           false),
-- Sándwich Mixto
(12, 'Pan de molde',  false),
(12, 'Jamón cocido',  true),
(12, 'Queso fundido', true),
(12, 'Mantequilla',   true),
-- Ensalada César
(13, 'Lechuga romana',   false),
(13, 'Pechuga de pollo', true),
(13, 'Queso parmesano',  true),
(13, 'Croutons',         true),
(13, 'Salsa César',      true),
-- Brownie
(15, 'Chocolate negro', false),
(15, 'Harina de trigo', false),
(15, 'Huevo',           false),
(15, 'Mantequilla',     false),
(15, 'Nueces',          true),
(15, 'Azúcar moreno',   false);

-- ============================================================
-- 10. DATOS INICIALES — EXTRAS DE PRODUCTOS
-- ============================================================

INSERT INTO product_extra (product_id, name, price, icon) VALUES
-- Café Espresso
(1, 'Shot extra de café', 0.50, '☕'),
(1, 'Leche espumada',     0.60, '🥛'),
(1, 'Sirope de vainilla', 0.40, '🍶'),
(1, 'Sirope de caramelo', 0.40, '🍯'),
(1, 'Nata montada',       0.50, '🍦'),
-- Café Latte
(2, 'Shot extra de café', 0.50, '☕'),
(2, 'Leche de avena',     0.40, '🌾'),
(2, 'Sirope de vainilla', 0.40, '🍶'),
(2, 'Canela',             0.20, '🫚'),
(2, 'Nata montada',       0.50, '🍦'),
-- Cappuccino
(3, 'Shot extra de café',  0.50, '☕'),
(3, 'Sirope de chocolate', 0.50, '🍫'),
(3, 'Canela',              0.20, '🫚'),
(3, 'Nata montada',        0.50, '🍦'),
-- Chocolate Caliente
(4, 'Nata montada',  0.50, '🍦'),
(4, 'Marshmallows',  0.40, '🍡'),
(4, 'Canela',        0.20, '🫚'),
(4, 'Leche de avena',0.40, '🌾'),
-- Croissant
(9, 'Relleno de chocolate',     0.75, '🍫'),
(9, 'Relleno de jamón y queso', 1.00, '🧀'),
(9, 'Mermelada',                0.40, '🍓'),
(9, 'Mantequilla extra',        0.30, '🧈'),
-- Sándwich Mixto
(12, 'Huevo frito',    0.75, '🍳'),
(12, 'Tomate natural', 0.30, '🍅'),
(12, 'Lechuga',        0.20, '🥬'),
(12, 'Bacon',          0.80, '🥓'),
(12, 'Queso extra',    0.50, '🧀'),
-- Ensalada César
(13, 'Huevo duro',       0.50, '🥚'),
(13, 'Aguacate',         0.80, '🥑'),
(13, 'Bacon crujiente',  0.80, '🥓'),
(13, 'Tomates cherry',   0.40, '🍅'),
-- Brownie
(15, 'Helado de vainilla',   1.00, '🍦'),
(15, 'Nata montada',         0.50, '🍨'),
(15, 'Sirope de chocolate',  0.40, '🍫');

-- ============================================================
-- 11. DATOS INICIALES — CÓDIGOS DE ROL
-- ============================================================

INSERT INTO role_code (code, role, active) VALUES
('PROF2024IES',  'profesor', true),   -- Código para profesores
('PAS2024ZERPA', 'pas',      true);   -- Código para PAS

-- ============================================================
-- 12. USUARIOS DE SISTEMA
-- ============================================================
-- Todos los usuarios de prueba tienen contraseña: password
-- Hash bcrypt generado con 10 rondas (bcryptjs):
--   $2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy
--
-- Para regenerar: node -e "const b=require('bcryptjs'); console.log(b.hashSync('password',10))"
-- ============================================================

-- Admin (Severina)
-- email: admin@caffeapp.com  |  password: password
INSERT INTO users (institution_id, name, surname, email, password, role, active, profile_icon) VALUES
(1, 'Severina', 'Administrador',
 'admin@caffeapp.com',
 '$2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy',
 'admin', true, '👩‍🍳');

-- Empleado (Pedro de la cafetería)
-- email: empleado@caffeapp.com  |  password: password
INSERT INTO users (institution_id, name, surname, email, password, role, active, profile_icon) VALUES
(1, 'Pedro', 'Trabajador Cafetería',
 'empleado@caffeapp.com',
 '$2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy',
 'empleado', true, '👨‍🍳');

-- Alumno (María — turno mañana, 1º DAW, con alérgenos)
-- email: alumno@caffeapp.com  |  password: password
INSERT INTO users (institution_id, name, surname, email, password, course, shift, role, active, profile_icon) VALUES
(1, 'María', 'García López',
 'alumno@caffeapp.com',
 '$2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy',
 '1º DAW', 'morning', 'alumno', true, '🎓');

-- Profesor (Carlos)
-- email: profesor@caffeapp.com  |  password: password
INSERT INTO users (institution_id, name, surname, email, password, role, active, profile_icon) VALUES
(1, 'Carlos', 'López Martínez',
 'profesor@caffeapp.com',
 '$2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy',
 'profesor', true, '👨‍🏫');

-- PAS (Ana — Personal de Administración y Servicios)
-- email: pas@caffeapp.com  |  password: password
INSERT INTO users (institution_id, name, surname, email, password, role, active, profile_icon) VALUES
(1, 'Ana', 'Martínez Ruiz',
 'pas@caffeapp.com',
 '$2a$10$g9nCHtZK0GuWuacA4nnfweN4EpZFeIYlN/tjsQ/6KUUma2WnzPTXy',
 'pas', true, '👩‍💼');

-- Alérgenos de la alumna María: Gluten (1) y Lácteos (7)
-- (se insertan después de los usuarios para poder referenciar el id)
INSERT INTO user_allergen (user_id, allergen_id)
SELECT u.id, a.allergen_id
FROM (SELECT id FROM users WHERE email = 'alumno@caffeapp.com') u,
     (VALUES (1), (7)) AS a(allergen_id);

-- ============================================================
-- 13. FUNCIONES Y TRIGGERS
-- ============================================================

-- Resetear stock diario de bocadillos (invocar desde cron cada mañana)
CREATE OR REPLACE FUNCTION reset_daily_stock()
RETURNS void AS $$
BEGIN
    UPDATE product
    SET current_stock = max_stock
    WHERE max_stock IS NOT NULL;
END;
$$ LANGUAGE plpgsql;

-- Actualizar updated_at automáticamente al modificar un pedido
CREATE OR REPLACE FUNCTION update_order_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_order_timestamp();

-- ============================================================
-- 14. ÍNDICES
-- ============================================================

-- Usuarios
CREATE INDEX idx_users_email        ON users(email);
CREATE INDEX idx_users_institution  ON users(institution_id);
CREATE INDEX idx_users_role         ON users(role);
CREATE INDEX idx_users_active       ON users(active);

-- Pedidos
CREATE INDEX idx_orders_user        ON orders(user_id);
CREATE INDEX idx_orders_institution ON orders(institution_id);
CREATE INDEX idx_orders_status      ON orders(status);
CREATE INDEX idx_orders_created     ON orders(created_at);

-- Productos
CREATE INDEX idx_product_category   ON product(category_id);
CREATE INDEX idx_product_available  ON product(available);

-- Alérgenos (consultas frecuentes en tickets y perfil)
CREATE INDEX idx_user_allergen_user     ON user_allergen(user_id);
CREATE INDEX idx_product_allergen_prod  ON product_allergen(product_id);

-- Items de pedido
CREATE INDEX idx_order_item_order ON order_item(order_id);
