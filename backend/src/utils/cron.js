// src/utils/cron.js
// Tareas programadas del servidor.
//
// reset_daily_stock — se ejecuta cada día a las 06:00 (hora del servidor).
// Llama a la función SQL reset_daily_stock() que restaura current_stock = max_stock
// en todos los productos con stock limitado (bocadillos, etc.).
//
// Si el servidor está apagado a las 06:00, la tarea no se ejecuta ese día.
// Para producción en servidor dedicado esto es suficiente; si necesitas
// garantía absoluta, añade pg_cron directamente en Supabase.

const cron = require('node-cron');
const supabase = require('../Config/supabase');

const initCron = () => {
    // ── Reset stock diario ────────────────────────────────────────────────
    // Expresión: '0 6 * * *' → minuto 0, hora 6, cualquier día/mes/díasemana
    // Cambia la hora según cuándo abra la cafetería (06:00 es seguro antes de apertura)
    cron.schedule('0 6 * * *', async () => {
        console.log('⏰ [CRON] Iniciando reset de stock diario...');

        const { error } = await supabase.rpc('reset_daily_stock');

        if (error) {
            console.error('❌ [CRON] Error en reset_daily_stock:', error.message);
        } else {
            console.log('✅ [CRON] Stock diario reseteado correctamente');
        }
    }, {
        timezone: 'Europe/Madrid'   // Hora española (ajusta si el servidor está en otra zona)
    });

    console.log('📅 [CRON] Tareas programadas iniciadas — reset stock: 06:00 (Europe/Madrid)');
};

module.exports = { initCron };
