// src/utils/printer.js
// Servicio de impresión térmica vía TCP/IP (protocolo ESC/POS)
// No requiere dependencias externas — usa el módulo 'net' de Node.js
const net = require('net');

const PRINTER_IP      = process.env.PRINTER_IP      || '192.168.1.100';
const PRINTER_PORT    = parseInt(process.env.PRINTER_PORT || '9100', 10);
const PRINTER_ENABLED = process.env.PRINTER_ENABLED !== 'false';

// ============================================
// COMANDOS ESC/POS
// ============================================
const CMD = {
    INIT:       Buffer.from([0x1B, 0x40]),         // Inicializar impresora
    CODE_PAGE:  Buffer.from([0x1B, 0x74, 0x10]),   // WPC1252 — soporte caracteres españoles
    BOLD_ON:    Buffer.from([0x1B, 0x21, 0x08]),   // Texto en negrita
    BOLD_OFF:   Buffer.from([0x1B, 0x21, 0x00]),   // Texto normal
    CENTER:     Buffer.from([0x1B, 0x61, 0x01]),   // Alineación centrada
    LEFT:       Buffer.from([0x1B, 0x61, 0x00]),   // Alineación izquierda
    BIG_ON:     Buffer.from([0x1D, 0x21, 0x11]),   // Doble ancho + alto
    BIG_OFF:    Buffer.from([0x1D, 0x21, 0x00]),   // Tamaño normal
    INVERT_ON:  Buffer.from([0x1D, 0x42, 0x01]),   // Fondo negro (texto invertido)
    INVERT_OFF: Buffer.from([0x1D, 0x42, 0x00]),   // Fondo normal
    CUT:        Buffer.from([0x1D, 0x56, 0x00]),   // Corte completo del papel
    LF:         Buffer.from([0x0A]),                // Salto de línea
};

const txt   = (str)    => Buffer.from(String(str), 'latin1');
const line  = (str='') => Buffer.concat([txt(str), CMD.LF]);
const sep   = ()       => line('-'.repeat(32));
const sep2  = ()       => line('='.repeat(32));

// Trunca y rellena un string a exactamente `len` caracteres
const pad   = (str, len) => String(str).slice(0, len).padEnd(len);

// Formatea una línea de artículo con precio alineado a la derecha en 32 chars
const itemLine = (label, price) => {
    const p = price ? (parseFloat(price).toFixed(2) + 'EUR') : '';
    const spaces = Math.max(1, 32 - label.length - p.length);
    return txt(label + ' '.repeat(spaces) + p);
};

// ============================================
// TICKET DE COCINA — ALUMNO
// Incluye: nombre, rol, curso, fecha/hora,
//          pedido completo, sección de alérgenos
// ============================================
const buildAlumnoTicket = (order) => {
    const { user = {}, items = [] } = order;
    const now     = new Date(order.createdAt || Date.now());
    const dateStr = now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    const fullName  = [user.name, user.surname].filter(Boolean).join(' ') || 'Alumno';
    const curso     = user.course || '—';
    const allergens = Array.isArray(user.allergens) && user.allergens.length > 0
        ? user.allergens
        : null;

    const parts = [
        CMD.INIT,
        CMD.CODE_PAGE,

        // ---- Cabecera ----
        CMD.CENTER,
        CMD.BIG_ON, CMD.BOLD_ON,
        line('CaffeApp'),
        CMD.BIG_OFF, CMD.BOLD_OFF,
        sep2(),
        line(dateStr + '  ' + timeStr),
        CMD.LF,
        CMD.BOLD_ON, line('Pedido #' + order.orderNumber), CMD.BOLD_OFF,
        sep2(),
        CMD.LF,

        // ---- Datos del alumno ----
        CMD.LEFT,
        CMD.BOLD_ON, line('ALUMNO'), CMD.BOLD_OFF,
        line(pad('Nombre: ' + fullName, 32)),
        line(pad('Rol:    Alumno',       32)),
        line(pad('Curso:  ' + curso,    32)),
        sep(),
        CMD.LF,

        // ---- Artículos ----
        CMD.BOLD_ON, line('PEDIDO'), CMD.BOLD_OFF,
    ];

    for (const item of items) {
        const label = `${item.quantity}x ${item.productName || item.name || 'Producto'}`;
        parts.push(
            CMD.BOLD_ON,
            itemLine(label, item.itemTotal),
            CMD.LF,
            CMD.BOLD_OFF
        );

        if (item.removedIngredients && item.removedIngredients.length > 0) {
            const sinStr = ('  Sin: ' + item.removedIngredients.join(', ')).slice(0, 32);
            parts.push(line(sinStr));
        }

        for (const e of (item.extras || [])) {
            const qtyStr = (e.qty || 1) > 1 ? ` x${e.qty}` : '';
            parts.push(line((`  + ${e.name}${qtyStr}`).slice(0, 32)));
        }
    }

    parts.push(
        sep(),
        CMD.CENTER,
        CMD.BOLD_ON,
        line('TOTAL: ' + (order.total || 0).toFixed(2) + ' EUR'),
        CMD.BOLD_OFF,
        sep(),
        CMD.LF,
    );

    // ---- Sección de alérgenos (solo si tiene) ----
    if (allergens) {
        parts.push(
            CMD.CENTER,
            CMD.INVERT_ON,
            CMD.BOLD_ON,
            line('  ! ALERGENOS DEL CLIENTE !  '),
            CMD.BOLD_OFF,
            CMD.INVERT_OFF,
            CMD.LEFT,
        );

        // Agrupar alérgenos en líneas de max 32 chars
        let currentLine = '';
        for (const allergen of allergens) {
            const token = (currentLine ? ', ' : '') + allergen;
            if ((currentLine + token).length > 30) {
                parts.push(line('  ' + currentLine));
                currentLine = allergen;
            } else {
                currentLine += token;
            }
        }
        if (currentLine) parts.push(line('  ' + currentLine));

        parts.push(CMD.LF);
    } else {
        parts.push(
            CMD.CENTER,
            line('Sin alergenos registrados'),
            CMD.LF,
        );
    }

    parts.push(
        CMD.LF,
        CMD.LF,
        CMD.CUT,
    );

    return Buffer.concat(parts);
};

// ============================================
// TICKET DE COCINA — PROFESOR / PAS
// Incluye: nombre, rol, fecha/hora, pedido completo
// Sin alérgenos, sin curso
// ============================================
const buildProfesorTicket = (order) => {
    const { user = {}, items = [] } = order;
    const now     = new Date(order.createdAt || Date.now());
    const dateStr = now.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

    const fullName = [user.name, user.surname].filter(Boolean).join(' ') || 'Usuario';
    const rolLabel = user.role === 'profesor' ? 'Profesor' : 'PAS';

    const parts = [
        CMD.INIT,
        CMD.CODE_PAGE,

        // ---- Cabecera ----
        CMD.CENTER,
        CMD.BIG_ON, CMD.BOLD_ON,
        line('CaffeApp'),
        CMD.BIG_OFF, CMD.BOLD_OFF,
        sep2(),
        line(dateStr + '  ' + timeStr),
        CMD.LF,
        CMD.BOLD_ON, line('Pedido #' + order.orderNumber), CMD.BOLD_OFF,
        sep2(),
        CMD.LF,

        // ---- Datos del usuario ----
        CMD.LEFT,
        CMD.BOLD_ON, line(rolLabel.toUpperCase()), CMD.BOLD_OFF,
        line(pad('Nombre: ' + fullName, 32)),
        line(pad('Rol:    ' + rolLabel,  32)),
        sep(),
        CMD.LF,

        // ---- Artículos ----
        CMD.BOLD_ON, line('PEDIDO'), CMD.BOLD_OFF,
    ];

    for (const item of items) {
        const label = `${item.quantity}x ${item.productName || item.name || 'Producto'}`;
        parts.push(
            CMD.BOLD_ON,
            itemLine(label, item.itemTotal),
            CMD.LF,
            CMD.BOLD_OFF
        );

        if (item.removedIngredients && item.removedIngredients.length > 0) {
            const sinStr = ('  Sin: ' + item.removedIngredients.join(', ')).slice(0, 32);
            parts.push(line(sinStr));
        }

        for (const e of (item.extras || [])) {
            const qtyStr = (e.qty || 1) > 1 ? ` x${e.qty}` : '';
            parts.push(line((`  + ${e.name}${qtyStr}`).slice(0, 32)));
        }
    }

    parts.push(
        sep(),
        CMD.CENTER,
        CMD.BOLD_ON,
        line('TOTAL: ' + (order.total || 0).toFixed(2) + ' EUR'),
        CMD.BOLD_OFF,
        sep(),
        CMD.LF,
        CMD.LF,
        CMD.LF,
        CMD.CUT,
    );

    return Buffer.concat(parts);
};

// ============================================
// SELECTOR DE FORMATO POR ROL
// ============================================
const buildTicket = (order) => {
    const role = order.user?.role;

    if (role === 'alumno') {
        return buildAlumnoTicket(order);
    }

    if (role === 'profesor' || role === 'pas') {
        return buildProfesorTicket(order);
    }

    // Fallback genérico (admin, empleado, rol desconocido)
    return buildProfesorTicket(order);
};

// ============================================
// ENVIAR TICKET A LA IMPRESORA
// ============================================
const printTicket = (order) => {
    return new Promise((resolve, reject) => {
        if (!PRINTER_ENABLED) {
            console.log('[Printer] Impresion desactivada (PRINTER_ENABLED=false)');
            return resolve({ skipped: true });
        }

        let resolved = false;
        const done = (result) => {
            if (!resolved) { resolved = true; resolve(result); }
        };
        const fail = (err) => {
            if (!resolved) { resolved = true; reject(err); }
        };

        const ticketBuffer = buildTicket(order);
        const client       = new net.Socket();

        const timeout = setTimeout(() => {
            client.destroy();
            fail(new Error(`Timeout conectando a impresora ${PRINTER_IP}:${PRINTER_PORT}`));
        }, 5000);

        client.connect(PRINTER_PORT, PRINTER_IP, () => {
            clearTimeout(timeout);
            client.write(ticketBuffer, () => {
                client.destroy();
                console.log(`[Printer] Ticket #${order.orderNumber} (${order.user?.role || 'desconocido'}) enviado a ${PRINTER_IP}:${PRINTER_PORT}`);
                done({ success: true });
            });
        });

        client.on('error', (err) => {
            clearTimeout(timeout);
            fail(err);
        });
    });
};

module.exports = { printTicket };
