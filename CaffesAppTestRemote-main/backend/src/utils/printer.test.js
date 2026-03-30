// backend/src/utils/printer.test.js
// Genera una representación en texto de los tickets de cocina para cada rol.
// No requiere impresora ni conexión de red.
// Uso: node src/utils/printer.test.js

'use strict';

const WIDTH = 32; // columnas de la impresora

// ── Helpers de formato ─────────────────────────────────────────────────────

const center  = (s)    => s.slice(0, WIDTH).padStart(Math.floor((WIDTH + s.length) / 2)).padEnd(WIDTH);
const left    = (s)    => String(s).slice(0, WIDTH).padEnd(WIDTH);
const sep     = ()     => '-'.repeat(WIDTH);
const sep2    = ()     => '='.repeat(WIDTH);
const lf      = ()     => '';

// Línea producto: nombre a la izquierda, precio a la derecha, total 32 chars
const itemLine = (label, price) => {
    const p = price !== undefined ? parseFloat(price).toFixed(2) + 'EUR' : '';
    const maxLabel = WIDTH - p.length - 1;
    return label.slice(0, maxLabel).padEnd(WIDTH - p.length) + p;
};

// ── Generador de ticket alumno ─────────────────────────────────────────────
function buildAlumnoText(order) {
    const { user = {}, items = [] } = order;
    const now     = new Date(order.createdAt || Date.now());
    const dateStr = now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const full    = [user.name, user.surname].filter(Boolean).join(' ') || 'Alumno';
    const curso   = user.course || '—';
    const allergs = Array.isArray(user.allergens) && user.allergens.length > 0
        ? user.allergens : null;

    const lines = [
        sep2(),
        center('CaffeApp'),
        sep2(),
        center(dateStr + '  ' + timeStr),
        lf(),
        center('Pedido #' + order.orderNumber),
        sep2(),
        lf(),
        left('ALUMNO'),
        left('Nombre: ' + full),
        left('Rol:    Alumno'),
        left('Curso:  ' + curso),
        sep(),
        lf(),
        left('PEDIDO'),
    ];

    for (const item of items) {
        const label = `${item.quantity}x ${item.productName || item.name || 'Producto'}`;
        lines.push(itemLine(label, item.itemTotal));
        if (item.removedIngredients && item.removedIngredients.length > 0) {
            lines.push(left('  Sin: ' + item.removedIngredients.join(', ')));
        }
        for (const e of (item.extras || [])) {
            const q = (e.qty || 1) > 1 ? ` x${e.qty}` : '';
            lines.push(left(`  + ${e.name}${q}`));
        }
    }

    lines.push(
        sep(),
        center('TOTAL: ' + (order.total || 0).toFixed(2) + ' EUR'),
        sep(),
        lf(),
        center('! ALERGENOS DEL CLIENTE !'),
    );

    if (allergs) {
        // Agrupar en líneas de máx 30 chars
        let cur = '';
        for (const a of allergs) {
            const tok = (cur ? ', ' : '') + a;
            if ((cur + tok).length > 28) {
                lines.push(left('  ' + cur));
                cur = a;
            } else {
                cur += tok;
            }
        }
        if (cur) lines.push(left('  ' + cur));
    } else {
        lines.push(left('  Sin alergenos registrados'));
    }

    lines.push(lf(), lf());
    return lines;
}

// ── Generador de ticket profesor / PAS ────────────────────────────────────
function buildProfesorText(order) {
    const { user = {}, items = [] } = order;
    const now     = new Date(order.createdAt || Date.now());
    const dateStr = now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const full    = [user.name, user.surname].filter(Boolean).join(' ') || 'Usuario';
    const rolLabel = user.role === 'profesor' ? 'Profesor' : 'PAS';

    const lines = [
        sep2(),
        center('CaffeApp'),
        sep2(),
        center(dateStr + '  ' + timeStr),
        lf(),
        center('Pedido #' + order.orderNumber),
        sep2(),
        lf(),
        left(rolLabel.toUpperCase()),
        left('Nombre: ' + full),
        left('Rol:    ' + rolLabel),
        sep(),
        lf(),
        left('PEDIDO'),
    ];

    for (const item of items) {
        const label = `${item.quantity}x ${item.productName || item.name || 'Producto'}`;
        lines.push(itemLine(label, item.itemTotal));
        if (item.removedIngredients && item.removedIngredients.length > 0) {
            lines.push(left('  Sin: ' + item.removedIngredients.join(', ')));
        }
        for (const e of (item.extras || [])) {
            const q = (e.qty || 1) > 1 ? ` x${e.qty}` : '';
            lines.push(left(`  + ${e.name}${q}`));
        }
    }

    lines.push(
        sep(),
        center('TOTAL: ' + (order.total || 0).toFixed(2) + ' EUR'),
        sep(),
        lf(), lf(), lf(),
    );

    return lines;
}

// ── Selector por rol (igual que buildTicket en printer.js) ─────────────────
function buildTicketText(order) {
    const role = order.user?.role;
    if (role === 'alumno')              return buildAlumnoText(order);
    if (role === 'profesor' || role === 'pas') return buildProfesorText(order);
    return buildProfesorText(order); // fallback
}

// ── Datos de prueba ────────────────────────────────────────────────────────
const ITEMS = [
    {
        productName:        'Cafe Latte',
        quantity:           2,
        itemTotal:          7.40,
        removedIngredients: ['Espuma de leche'],
        extras:             [{ name: 'Sirope de vainilla', qty: 1 }]
    },
    {
        productName:        'Croissant',
        quantity:           1,
        itemTotal:          3.25,
        removedIngredients: [],
        extras:             [{ name: 'Jamon y queso', qty: 1 }]
    }
];

const ORDERS = [
    {
        label: 'ALUMNO — con alergenos',
        order: {
            orderNumber: 'CAF-0001',
            total:       10.65,
            createdAt:   '2026-03-26T10:30:00.000Z',
            user: { name: 'Maria', surname: 'Garcia Lopez', role: 'alumno',
                    course: '1o DAW', allergens: ['Gluten', 'Lacteos'] },
            items: ITEMS
        }
    },
    {
        label: 'ALUMNO — sin alergenos registrados',
        order: {
            orderNumber: 'CAF-0004',
            total:       10.65,
            createdAt:   '2026-03-26T12:00:00.000Z',
            user: { name: 'Luis', surname: 'Torres Perez', role: 'alumno',
                    course: '2o ASIR', allergens: [] },
            items: ITEMS
        }
    },
    {
        label: 'PROFESOR',
        order: {
            orderNumber: 'CAF-0002',
            total:       10.65,
            createdAt:   '2026-03-26T11:15:00.000Z',
            user: { name: 'Carlos', surname: 'Lopez Martinez', role: 'profesor',
                    course: null, allergens: [] },
            items: ITEMS
        }
    },
    {
        label: 'PAS — Personal de Admin. y Servicios',
        order: {
            orderNumber: 'CAF-0003',
            total:       10.65,
            createdAt:   '2026-03-26T09:45:00.000Z',
            user: { name: 'Ana', surname: 'Martinez Ruiz', role: 'pas',
                    course: null, allergens: [] },
            items: ITEMS
        }
    }
];

// ── Imprimir en consola ────────────────────────────────────────────────────
const OUTER_W = WIDTH + 4; // 2 bordes + 2 espacios

console.log('\n' + '█'.repeat(OUTER_W));
console.log('  PREVIEW TICKETS DE COCINA — CaffeApp');
console.log('  Impresora termica 32 columnas (simulado)');
console.log('█'.repeat(OUTER_W) + '\n');

for (const { label, order } of ORDERS) {
    const lines = buildTicketText(order);

    const top    = '┌' + '─'.repeat(OUTER_W - 2) + '┐';
    const header = '│ ' + (' ' + label + ' ').slice(0, OUTER_W - 4).padEnd(OUTER_W - 4) + ' │';
    const divider = '├' + '─'.repeat(OUTER_W - 2) + '┤';
    const bottom = '└' + '─'.repeat(OUTER_W - 2) + '┘';

    console.log(top);
    console.log(header);
    console.log(divider);

    for (const line of lines) {
        const content = line.padEnd(WIDTH);
        console.log('│ ' + content + ' │');
    }

    console.log(bottom);
    console.log();
}

console.log('─'.repeat(OUTER_W));
console.log('  ' + ORDERS.length + ' tickets generados correctamente');
console.log('─'.repeat(OUTER_W) + '\n');
