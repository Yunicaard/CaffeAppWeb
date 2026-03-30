// src/Controllers/order.controller.js
const supabase     = require('../Config/supabase');
const { printTicket } = require('../utils/printer');
const stripe       = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { notifyOrderReady, notifyOrderPreparing } = require('../utils/notifications');

// ============================================
// HORARIOS POR TURNO
// ============================================
const SCHEDULES = {
    morning:   { start: 8,    end: 14   },   // 08:00 - 14:00
    afternoon: { start: 14.5, end: 20.5 },   // 14:30 - 20:30
    night:     { start: 23,   end: 6    }    // 23:00 - 06:00
};

// Helper interno: comprueba si un alumno puede pedir ahora según su turno
const alumnoCanOrderNow = (shift) => {
    const now         = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    const schedule    = SCHEDULES[shift];

    if (!schedule) return { canOrder: true };

    if (shift === 'night') {
        const canOrder = currentHour >= 6 && currentHour < 23;
        return {
            canOrder,
            error: canOrder ? null : 'No puedes pedir fuera del horario permitido (06:00 - 23:00)'
        };
    }

    const inSchool = currentHour >= schedule.start && currentHour < schedule.end;
    return {
        canOrder: !inSchool,
        error: inSchool
            ? `No puedes pedir durante tu horario escolar (${schedule.start}:00 - ${schedule.end}:00)`
            : null
    };
};

// ============================================
// VERIFICAR SI PUEDE PEDIR
// ============================================
const checkCanOrder = async (req, res) => {
    try {
        const { data: user } = await supabase
            .from('users')
            .select('role, shift')
            .eq('id', req.user.id)
            .single();

        if (['profesor', 'pas', 'admin', 'empleado'].includes(user.role)) {
            return res.json({ success: true, canOrder: true, message: 'Puedes realizar pedidos en cualquier momento' });
        }

        const { canOrder, error } = alumnoCanOrderNow(user.shift);
        res.json({
            success: true,
            canOrder,
            message: canOrder ? 'Puedes realizar pedidos' : error
        });

    } catch (error) {
        console.error('Error verificando horario:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CREAR PAYMENT INTENT (Stripe)
// Paso 1 del flujo de pago: calcular total y crear intención de pago en Stripe.
// Devuelve el clientSecret que el frontend usará para confirmar el pago.
// ============================================
const createPaymentIntent = async (req, res) => {
    try {
        const { items } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, error: 'El pedido debe tener al menos un producto' });
        }

        // Verificar horario para alumnos
        const { data: user } = await supabase
            .from('users')
            .select('role, shift')
            .eq('id', req.user.id)
            .single();

        if (user.role === 'alumno') {
            const { canOrder, error } = alumnoCanOrderNow(user.shift);
            if (!canOrder) return res.status(400).json({ success: false, error });
        }

        // Calcular total y verificar disponibilidad
        let total = 0;
        for (const item of items) {
            const { data: product } = await supabase
                .from('product')
                .select('id, name, price, available, max_stock, current_stock')
                .eq('id', item.productId)
                .single();

            if (!product || !product.available) {
                return res.status(400).json({
                    success: false,
                    error: `El producto no está disponible en este momento`
                });
            }

            // Verificar stock si aplica
            if (product.max_stock !== null) {
                const isHalf = product.name.toLowerCase().includes('medio');
                const units  = isHalf ? item.quantity * 0.5 : item.quantity;
                if (product.current_stock < units) {
                    return res.status(400).json({
                        success: false,
                        error: `Stock insuficiente de "${product.name}". Solo quedan ${product.current_stock} unidades.`
                    });
                }
            }

            const extrasTotal = (item.extras || []).reduce((s, e) => s + (e.price * (e.qty || 1)), 0);
            total += (parseFloat(product.price) + extrasTotal) * item.quantity;
        }

        // Stripe trabaja en céntimos (enteros)
        const amountInCents = Math.round(total * 100);

        const paymentIntent = await stripe.paymentIntents.create({
            amount:   amountInCents,
            currency: 'eur',
            metadata: {
                userId:    String(req.user.id),
                itemCount: String(items.length)
            }
        });

        res.json({
            success:      true,
            clientSecret: paymentIntent.client_secret,
            amount:       total
        });

    } catch (error) {
        console.error('Error creando PaymentIntent:', error);
        res.status(500).json({ success: false, error: 'Error al iniciar el proceso de pago' });
    }
};

// ============================================
// CREAR PEDIDO
// Paso 2 del flujo de pago: verificar el PaymentIntent con Stripe y crear el pedido.
// Solo se crea el pedido si Stripe confirma que el pago fue exitoso.
// ============================================
const createOrder = async (req, res) => {
    try {
        const { items, paymentIntentId } = req.body;

        // Verificar que viene el ID del pago confirmado
        if (!paymentIntentId) {
            return res.status(400).json({ success: false, error: 'Se requiere confirmación de pago' });
        }

        // Verificar el PaymentIntent con Stripe
        let stripePI;
        try {
            stripePI = await stripe.paymentIntents.retrieve(paymentIntentId);
        } catch {
            return res.status(400).json({ success: false, error: 'No se pudo verificar el pago con Stripe' });
        }

        if (stripePI.status !== 'succeeded') {
            return res.status(400).json({ success: false, error: 'El pago no ha sido completado correctamente' });
        }

        // Verificar que este PaymentIntent no ha sido usado antes (previene duplicados)
        const { data: existingTx } = await supabase
            .from('transaction')
            .select('id')
            .eq('payment_reference', paymentIntentId)
            .maybeSingle();

        if (existingTx) {
            return res.status(400).json({ success: false, error: 'Este pago ya ha sido procesado anteriormente' });
        }

        // Obtener datos del usuario
        const { data: user } = await supabase
            .from('users')
            .select('id, name, surname, email, role, shift, institution_id, course')
            .eq('id', req.user.id)
            .single();

        // Segunda verificación de horario (por si cambió entre el PI y la creación del pedido)
        if (user.role === 'alumno') {
            const { canOrder, error } = alumnoCanOrderNow(user.shift);
            if (!canOrder) return res.status(400).json({ success: false, error });
        }

        // Calcular totales, verificar stock y descontarlo
        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            const { data: product } = await supabase
                .from('product')
                .select('*')
                .eq('id', item.productId)
                .single();

            if (!product || !product.available) {
                return res.status(400).json({ success: false, error: `Producto no disponible` });
            }

            if (product.max_stock !== null) {
                const isHalf = product.name.toLowerCase().includes('medio');
                const units  = isHalf ? item.quantity * 0.5 : item.quantity;
                if (product.current_stock < units) {
                    return res.status(400).json({
                        success: false,
                        error: `Stock insuficiente de ${product.name}. Disponible: ${product.current_stock}`
                    });
                }
                await supabase
                    .from('product')
                    .update({ current_stock: product.current_stock - units })
                    .eq('id', product.id);
            }

            const extrasTotal = (item.extras || []).reduce((s, e) => s + (e.price * (e.qty || 1)), 0);
            const itemTotal   = (parseFloat(product.price) + extrasTotal) * item.quantity;
            subtotal += itemTotal;

            orderItems.push({
                productId:          product.id,
                productName:        product.name,
                basePrice:          parseFloat(product.price),
                quantity:           item.quantity,
                itemTotal,
                removedIngredients: item.removedIngredients || [],
                extras:             item.extras || []
            });
        }

        const total = subtotal;

        // Verificar que el importe cobrado por Stripe coincide con el pedido (seguridad anti-manipulación)
        const expectedCents = Math.round(total * 100);
        if (stripePI.amount !== expectedCents) {
            console.error(`[Stripe] Discrepancia de importe: esperado ${expectedCents} céntimos, cobrado ${stripePI.amount}`);
            return res.status(400).json({ success: false, error: 'El importe del pago no coincide con el pedido' });
        }

        // Crear pedido
        const { data: order, error: orderError } = await supabase
            .from('orders')
            .insert({
                user_id:       req.user.id,
                institution_id: user.institution_id,
                status:        'ordered',
                subtotal,
                service_fee:   0,
                total
            })
            .select()
            .single();

        if (orderError) throw orderError;

        // Crear items del pedido
        for (const item of orderItems) {
            const { data: orderItem, error: itemError } = await supabase
                .from('order_item')
                .insert({
                    order_id:     order.id,
                    product_id:   item.productId,
                    product_name: item.productName,
                    base_price:   item.basePrice,
                    quantity:     item.quantity,
                    item_total:   item.itemTotal
                })
                .select()
                .single();

            if (itemError) throw itemError;

            if (item.removedIngredients.length > 0) {
                await supabase.from('order_item_removed').insert(
                    item.removedIngredients.map(name => ({
                        order_item_id:   orderItem.id,
                        ingredient_name: name
                    }))
                );
            }

            if (item.extras.length > 0) {
                await supabase.from('order_item_extra').insert(
                    item.extras.map(e => ({
                        order_item_id: orderItem.id,
                        extra_name:    e.name,
                        extra_price:   e.price,
                        quantity:      e.qty || 1
                    }))
                );
            }
        }

        // Registrar transacción con la referencia de Stripe
        const { error: txError } = await supabase
            .from('transaction')
            .insert({
                order_id:          order.id,
                amount:            total,
                payment_reference: paymentIntentId,
                card_last_four:    null   // Stripe gestiona los datos de tarjeta; nunca los guardamos
            });

        if (txError) throw txError;

        const orderNumber = `CAF-${String(order.id).padStart(4, '0')}`;

        // Alérgenos del usuario para el ticket (solo alumnos)
        let userAllergens = [];
        if (user.role === 'alumno') {
            const { data: allergenRows } = await supabase
                .from('user_allergen')
                .select('allergen:allergen_id(name)')
                .eq('user_id', req.user.id);
            userAllergens = (allergenRows || []).map(r => r.allergen?.name).filter(Boolean);
        }

        // Imprimir ticket en impresora térmica (asíncrono — no bloquea la respuesta)
        printTicket({
            orderNumber,
            total:     parseFloat(order.total),
            createdAt: order.created_at,
            user: {
                name:      user.name,
                surname:   user.surname,
                role:      user.role,
                course:    user.course || null,
                allergens: userAllergens
            },
            items: orderItems.map(i => ({
                productName:        i.productName,
                quantity:           i.quantity,
                itemTotal:          i.itemTotal,
                removedIngredients: i.removedIngredients,
                extras:             i.extras
            }))
        }).catch(err => console.error(`[Printer] Error imprimiendo #${orderNumber}:`, err.message));

        res.status(201).json({
            success: true,
            message: 'Pedido creado correctamente',
            order: {
                id: order.id,
                orderNumber,
                status:    order.status,
                total:     parseFloat(order.total),
                items:     orderItems,
                createdAt: order.created_at
            }
        });

    } catch (error) {
        console.error('Error creando pedido:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER MIS PEDIDOS (Usuario)
// ============================================
const getMyOrders = async (req, res) => {
    try {
        const { data: orders, error } = await supabase
            .from('orders')
            .select(`
                *,
                items:order_item(
                    *,
                    removed:order_item_removed(*),
                    extras:order_item_extra(*)
                )
            `)
            .eq('user_id', req.user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const formattedOrders = orders.map(order => ({
            id:         order.id,
            orderNumber: `CAF-${String(order.id).padStart(4, '0')}`,
            status:     order.status,
            subtotal:   parseFloat(order.subtotal),
            serviceFee: parseFloat(order.service_fee),
            total:      parseFloat(order.total),
            createdAt:  order.created_at,
            items: order.items.map(item => ({
                id:                 item.id,
                productName:        item.product_name,
                basePrice:          parseFloat(item.base_price),
                quantity:           item.quantity,
                itemTotal:          parseFloat(item.item_total),
                removedIngredients: item.removed.map(r => r.ingredient_name),
                extras:             item.extras.map(e => ({
                    name:  e.extra_name,
                    price: parseFloat(e.extra_price),
                    qty:   e.quantity
                }))
            }))
        }));

        res.json({ success: true, orders: formattedOrders });

    } catch (error) {
        console.error('Error obteniendo pedidos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// OBTENER PEDIDOS POR INSTITUCIÓN (Admin/Empleado)
// ============================================
const getOrdersByInstitution = async (req, res) => {
    try {
        const { institutionId } = req.params;
        const { status, date }  = req.query;

        const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
        const from  = (page - 1) * limit;
        const to    = from + limit - 1;

        const targetDate = date || new Date().toISOString().slice(0, 10);

        let query = supabase
            .from('orders')
            .select(`
                *,
                user:user_id(id, name, surname, profile_icon),
                items:order_item(
                    *,
                    removed:order_item_removed(*),
                    extras:order_item_extra(*)
                )
            `, { count: 'exact' })
            .eq('institution_id', institutionId)
            .order('created_at', { ascending: false })
            .range(from, to);

        if (status) query = query.eq('status', status);

        const startDate = new Date(targetDate); startDate.setHours(0,  0,  0,   0);
        const endDate   = new Date(targetDate); endDate.setHours(23,  59, 59, 999);
        query = query
            .gte('created_at', startDate.toISOString())
            .lte('created_at', endDate.toISOString());

        const { data: orders, count, error } = await query;
        if (error) throw error;

        const formattedOrders = orders.map(order => ({
            id:          order.id,
            orderNumber: `CAF-${String(order.id).padStart(4, '0')}`,
            status:      order.status,
            total:       parseFloat(order.total),
            createdAt:   order.created_at,
            user: {
                id:   order.user?.id,
                name: `${order.user?.name || ''} ${order.user?.surname || ''}`.trim(),
                icon: order.user?.profile_icon
            },
            items: order.items.map(item => ({
                productName:        item.product_name,
                quantity:           item.quantity,
                removedIngredients: item.removed.map(r => r.ingredient_name),
                extras:             item.extras.map(e => ({ name: e.extra_name, qty: e.quantity }))
            }))
        }));

        res.json({
            success: true,
            orders:  formattedOrders,
            pagination: { page, limit, total: count || 0, totalPages: Math.ceil((count || 0) / limit), date: targetDate }
        });

    } catch (error) {
        console.error('Error obteniendo pedidos:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// CAMBIAR ESTADO DE PEDIDO (Admin/Empleado)
// ============================================
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const { error } = await supabase
            .from('orders')
            .update({ status })
            .eq('id', id);

        if (error) throw error;

        // Enviar notificación push al usuario si tiene FCM token
        try {
            const { data: order } = await supabase
                .from('orders')
                .select('user_id, id')
                .eq('id', id)
                .single();

            if (order) {
                const { data: user } = await supabase
                    .from('users')
                    .select('fcm_token')
                    .eq('id', order.user_id)
                    .single();

                const orderNumber = `CAF-${String(order.id).padStart(4, '0')}`;

                if (user?.fcm_token) {
                    if (status === 'preparing') {
                        await notifyOrderPreparing(user.fcm_token, orderNumber);
                    } else if (status === 'prepared') {
                        await notifyOrderReady(user.fcm_token, orderNumber);
                    }
                }
            }
        } catch (notifErr) {
            console.warn('Error enviando notificación:', notifErr.message);
        }

        res.json({ success: true, message: 'Estado actualizado correctamente', newStatus: status });

    } catch (error) {
        console.error('Error actualizando estado:', error);
        res.status(500).json({ success: false, error: 'Error interno del servidor' });
    }
};

// ============================================
// REIMPRIMIR TICKET (Admin/Empleado)
// ============================================
const reprintOrderTicket = async (req, res) => {
    try {
        const { id } = req.params;

        const { data: order, error } = await supabase
            .from('orders')
            .select(`*, items:order_item(*, removed:order_item_removed(*), extras:order_item_extra(*))`)
            .eq('id', id)
            .single();

        if (error || !order) {
            return res.status(404).json({ success: false, error: 'Pedido no encontrado' });
        }

        const { data: orderUser } = await supabase
            .from('users')
            .select('id, name, surname, role, course')
            .eq('id', order.user_id)
            .single();

        let userAllergens = [];
        if (orderUser?.role === 'alumno') {
            const { data: allergenRows } = await supabase
                .from('user_allergen')
                .select('allergen:allergen_id(name)')
                .eq('user_id', order.user_id);
            userAllergens = (allergenRows || []).map(r => r.allergen?.name).filter(Boolean);
        }

        const formattedOrder = {
            orderNumber: `CAF-${String(order.id).padStart(4, '0')}`,
            total:       parseFloat(order.total),
            createdAt:   order.created_at,
            user: {
                name:      orderUser?.name    || '',
                surname:   orderUser?.surname || '',
                role:      orderUser?.role    || 'alumno',
                course:    orderUser?.course  || null,
                allergens: userAllergens
            },
            items: order.items.map(item => ({
                productName:        item.product_name,
                quantity:           item.quantity,
                itemTotal:          parseFloat(item.item_total),
                removedIngredients: item.removed.map(r => r.ingredient_name),
                extras:             item.extras.map(e => ({ name: e.extra_name, qty: e.quantity }))
            }))
        };

        await printTicket(formattedOrder);

        res.json({ success: true, message: `Ticket #${formattedOrder.orderNumber} reimpreso correctamente` });

    } catch (error) {
        console.error('Error reimprimiendo ticket:', error);
        res.status(500).json({ success: false, error: 'Error al imprimir: ' + error.message });
    }
};

module.exports = {
    checkCanOrder,
    createPaymentIntent,
    createOrder,
    getMyOrders,
    getOrdersByInstitution,
    updateOrderStatus,
    reprintOrderTicket
};
