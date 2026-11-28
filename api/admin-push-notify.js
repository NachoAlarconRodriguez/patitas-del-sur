import { createClient } from '@supabase/supabase-js';

let cachedWebPush = null;
async function getWebPush() {
  if (!cachedWebPush) {
    const mod = await import('web-push');
    cachedWebPush = mod.default || mod;
  }
  return cachedWebPush;
}

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://onouflypoewijovavkec.supabase.co';

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ub3VmbHlwb2V3aWpvdmF2a2VjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzOTA5MzksImV4cCI6MjEwNzk2NjkzOX0.CgguuTDxIPqNYHQePsivaDMowZo6nkdmD24J1LzZ8mQ';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function getVapidConfig() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:patitasdelsur.cl@gmail.com').trim();
  return { publicKey, privateKey, subject };
}

function formatCLPServer(val) {
  return '$' + Math.round(Number(val) || 0).toLocaleString('es-CL');
}

function normalizeEmail(val) {
  return String(val || '').trim().toLowerCase();
}

function getShortActorName(actorName) {
  const clean = String(actorName || '').trim();
  if (!clean) return '';
  return clean.split(/\s+/)[0];
}

/**
 * Filtra las suscripciones activas excluyendo los dispositivos del socio emisor
 * (por endpoint exacto, user_id o admin_email). Suscripciones antiguas sin email/user_id
 * se mantienen activas salvo que coincidan con excludeEndpoint.
 */
export function filterPushSubscriptions(
  subscriptions = [],
  { excludeAdminEmail = null, excludeUserId = null, excludeEndpoint = null } = {}
) {
  const cleanExcludeEmail = normalizeEmail(excludeAdminEmail);
  const cleanExcludeUserId = String(excludeUserId || '').trim();
  const cleanExcludeEndpoint = String(excludeEndpoint || '').trim();

  return (Array.isArray(subscriptions) ? subscriptions : []).filter((sub) => {
    if (!sub?.endpoint) return false;
    if (cleanExcludeEndpoint && String(sub.endpoint).trim() === cleanExcludeEndpoint) {
      return false;
    }
    if (cleanExcludeUserId && sub.user_id && String(sub.user_id).trim() === cleanExcludeUserId) {
      return false;
    }
    if (cleanExcludeEmail && sub.admin_email && normalizeEmail(sub.admin_email) === cleanExcludeEmail) {
      return false;
    }
    return true;
  });
}

/**
 * Construye el payload JSON de la notificación Push según el tipo de evento
 * ('new_web_order' | 'new_manual_order' | 'new_pos_sale' | 'payment_approved').
 */
export function buildOrderPushPayload({
  orderId,
  customerName,
  total,
  city,
  deliverySlot,
  event = 'new_web_order',
  paymentMethod,
  actorName,
} = {}) {
  const isUrgent = /urgente|domingo/i.test(String(deliverySlot || ''));
  const cleanId = orderId || 'Nuevo';
  const cleanCustomer =
    customerName || (event === 'new_pos_sale' ? 'Cliente de Paso (POS)' : 'Cliente Web');
  const cleanCity = city || 'Frutillar';
  const formattedTotal = formatCLPServer(total);
  const actorShort = getShortActorName(actorName);

  let title = isUrgent
    ? `⚡ Pedido Urgente Web ${cleanId}`
    : `🐾 Nuevo Pedido Web ${cleanId}`;
  let body = `${cleanCustomer} · ${formattedTotal} · ${cleanCity}`;

  if (event === 'payment_approved') {
    title = isUrgent
      ? `⚡✅ Pago Urgente Aprobado ${cleanId}`
      : `✅ Pago Web Aprobado ${cleanId}`;
    body = deliverySlot
      ? `${cleanCustomer} pagó ${formattedTotal} · ${cleanCity} (${deliverySlot})`
      : `${cleanCustomer} pagó ${formattedTotal} (${paymentMethod || 'Mercado Pago'}) · ${cleanCity}`;
  } else if (event === 'new_manual_order') {
    title = isUrgent
      ? `⚡📝 Pedido Manual Urgente ${cleanId}`
      : `📝 Nuevo Pedido Manual ${cleanId}`;
    const slotPart = deliverySlot ? ` (${deliverySlot})` : '';
    const actorPart = actorShort ? ` · Por ${actorShort}` : '';
    body = `${cleanCustomer} · ${formattedTotal} · ${cleanCity}${slotPart}${actorPart}`;
  } else if (event === 'new_pos_sale') {
    title = `🧾 Nueva Venta POS ${cleanId}`;
    const methodPart = paymentMethod ? ` (${paymentMethod})` : '';
    const actorPart = actorShort ? ` · Por ${actorShort}` : '';
    body = `${cleanCustomer} · ${formattedTotal}${methodPart}${actorPart}`;
  } else if (deliverySlot) {
    body = `${cleanCustomer} · ${formattedTotal} · ${cleanCity} (${deliverySlot})`;
  }

  return {
    title,
    body,
    tag: `patitas-order-${cleanId}-${event}`,
    renotify: event !== 'payment_approved',
    orderId: cleanId,
    url: `/admin?tab=pedidos&order=${encodeURIComponent(cleanId)}`,
    icon: '/pwa-icon-192.png',
    badge: '/pwa-icon-192.png',
    requireInteraction: isUrgent,
  };
}

/**
 * Envía una notificación Web Push a los dispositivos de administradores suscritos.
 * Puede invocarse tanto desde el endpoint HTTP /api/admin-push-notify como directamente desde
 * otros endpoints serverless (ej. /api/mercadopago-webhook).
 */
export async function sendAdminOrderPushNotification({
  orderId,
  customerName,
  total,
  city,
  deliverySlot,
  event = 'new_web_order',
  paymentMethod,
  actorName,
  excludeAdminEmail,
  excludeUserId,
  excludeEndpoint,
} = {}) {
  const { publicKey, privateKey, subject } = getVapidConfig();

  if (!publicKey || !privateKey) {
    return {
      sent: 0,
      skipped: true,
      reason: 'VAPID keys not configured (set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY)',
    };
  }

  const webpush = await getWebPush();
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const { data: subscriptions, error: subErr } = await supabase
    .from('admin_push_subscriptions')
    .select('id, user_id, admin_email, endpoint, p256dh, auth')
    .eq('active', true);

  if (subErr) {
    console.warn('Error leyendo admin_push_subscriptions:', subErr.message);
    return { sent: 0, error: subErr.message };
  }

  if (!Array.isArray(subscriptions) || subscriptions.length === 0) {
    return { sent: 0, totalSubscriptions: 0 };
  }

  const targetSubscriptions = filterPushSubscriptions(subscriptions, {
    excludeAdminEmail,
    excludeUserId,
    excludeEndpoint,
  });

  if (targetSubscriptions.length === 0) {
    return {
      sent: 0,
      totalSubscriptions: subscriptions.length,
      excludedCount: subscriptions.length,
    };
  }

  const isUrgent = /urgente|domingo/i.test(String(deliverySlot || ''));
  const payloadObj = buildOrderPushPayload({
    orderId,
    customerName,
    total,
    city,
    deliverySlot,
    event,
    paymentMethod,
    actorName,
  });
  const payload = JSON.stringify(payloadObj);

  let sent = 0;
  const expiredIds = [];

  await Promise.all(
    targetSubscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload,
          { TTL: 3600, urgency: isUrgent ? 'high' : 'normal' }
        );
        sent += 1;
      } catch (pushErr) {
        const statusCode = pushErr?.statusCode || pushErr?.status;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        } else {
          console.warn('Error enviando Web Push a dispositivo admin:', statusCode, pushErr?.message);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await supabase
      .from('admin_push_subscriptions')
      .update({ active: false, updated_at: new Date().toISOString() })
      .in('id', expiredIds);
  }

  return {
    sent,
    totalSubscriptions: subscriptions.length,
    targetedSubscriptions: targetSubscriptions.length,
    excludedCount: subscriptions.length - targetSubscriptions.length,
    pruned: expiredIds.length,
  };
}

const ALLOWED_PUSH_EVENTS = new Set([
  'new_web_order',
  'new_manual_order',
  'new_pos_sale',
  'payment_approved',
]);

/**
 * Serverless Endpoint: /api/admin-push-notify
 * - GET: devuelve la llave pública VAPID y estado de configuración
 * - POST: valida que el pedido exista en Supabase y envía Web Push a los dispositivos admin suscritos
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { publicKey, privateKey } = getVapidConfig();

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(publicKey && privateKey),
      serviceRoleConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
      publicKey: publicKey || null,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const {
      orderId,
      event: rawEvent = 'new_web_order',
      actorName = null,
      excludeAdminEmail = null,
      excludeUserId = null,
      excludeEndpoint = null,
    } = body;

    if (!orderId) {
      return res.status(400).json({ error: 'orderId requerido' });
    }

    const event = ALLOWED_PUSH_EVENTS.has(rawEvent) ? rawEvent : 'new_web_order';

    // Verificar contra Supabase que el pedido exista realmente para evitar spam al endpoint público
    let orderRow = null;
    let orderErr = null;
    const extendedRes = await supabase
      .from('orders')
      .select(
        'id, customer_name, total, city, delivery_slot, payment_method, payment_status, mercadopago_preference_id, channel, sold_by_name, sold_by_email'
      )
      .eq('id', String(orderId))
      .maybeSingle();

    if (extendedRes.error && (extendedRes.error.code === '42703' || String(extendedRes.error.message || '').includes('column'))) {
      const baseRes = await supabase
        .from('orders')
        .select(
          'id, customer_name, total, city, delivery_slot, payment_method, payment_status, mercadopago_preference_id, channel'
        )
        .eq('id', String(orderId))
        .maybeSingle();
      orderRow = baseRes.data;
      orderErr = baseRes.error;
    } else {
      orderRow = extendedRes.data;
      orderErr = extendedRes.error;
    }

    if (orderErr || !orderRow) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    const isMercadoPagoOrder =
      Boolean(orderRow.mercadopago_preference_id) ||
      /mercado\s*pago/i.test(String(orderRow.payment_method || ''));
    const isPaidOrder = String(orderRow.payment_status || '').toLowerCase() === 'pagado';

    // Defensa en profundidad: nunca notificar intentos pendientes de Mercado Pago web
    if (event === 'new_web_order' && isMercadoPagoOrder && !isPaidOrder) {
      return res.status(200).json({
        ok: true,
        sent: 0,
        skipped: true,
        reason: 'pending_mercadopago_payment',
      });
    }

    // Validar que un aviso de payment_approved corresponda a un pedido realmente pagado en Supabase
    if (event === 'payment_approved' && !isPaidOrder) {
      return res.status(200).json({
        ok: true,
        sent: 0,
        skipped: true,
        reason: 'order_not_paid_yet',
      });
    }

    const resolvedActorName = actorName || orderRow.sold_by_name || null;
    const resolvedExcludeEmail = excludeAdminEmail || (event !== 'new_web_order' && event !== 'payment_approved' ? orderRow.sold_by_email : null);

    const result = await sendAdminOrderPushNotification({
      orderId: orderRow.id,
      customerName: orderRow.customer_name,
      total: orderRow.total,
      city: orderRow.city,
      deliverySlot: orderRow.delivery_slot,
      paymentMethod: orderRow.payment_method,
      event,
      actorName: resolvedActorName,
      excludeAdminEmail: resolvedExcludeEmail,
      excludeUserId,
      excludeEndpoint,
    });

    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    console.error('Error en /api/admin-push-notify:', err);
    return res.status(500).json({ ok: false, error: err.message });
  }
}
