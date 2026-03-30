// src/Config/supabase.js
//
// IMPORTANTE: usar siempre la clave `service_role`, NUNCA la `anon`.
// Razón: el backend es un servidor de confianza que gestiona su propia
// autorización mediante JWT. La service_role bypass Row Level Security (RLS)
// y da acceso completo — correcto para un servidor que ya valida roles.
// La clave `anon` es para clientes públicos (navegador sin autenticar) y
// en producción puede exponer datos si RLS no está perfectamente configurado.
//
// Obtener en: Supabase Dashboard → Project Settings → API
//             → "Project API keys" → service_role (secret)

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl        = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Error: SUPABASE_URL y SUPABASE_SERVICE_KEY son requeridos');
    console.error('   → Obtén la service_role key en: Supabase Dashboard → Settings → API');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        // El backend gestiona su propia auth vía JWT — desactivar la gestión
        // de sesión automática de Supabase para evitar conflictos.
        autoRefreshToken:    false,
        persistSession:      false,
        detectSessionInUrl:  false,
    },
});

module.exports = supabase;
