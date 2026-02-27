'use strict';

const admin = require('firebase-admin');
const crypto = require('crypto');
const functions = require('firebase-functions');

const db = admin.firestore;

/**
 * POST /payments/create
 * Creates a PagSeguro payment (PIX or credit card).
 */
async function createPayment(req, res) {
  const { plan, method } = req.body; // plan: 'monthly'|'annual', method: 'pix'|'card'
  const uid = req.user.uid;

  if (!plan || !method) {
    return res.status(400).json({ error: 'Missing plan or method' });
  }

  try {
    const settingsDoc = await admin.firestore().collection('adminSettings').doc('default').get();
    const settings = settingsDoc.exists ? settingsDoc.data() : {};
    const amount = plan === 'annual'
      ? (settings.subscriptionPriceAnnual || 49900)
      : (settings.subscriptionPriceMonthly || 4990);

    const userDoc = await admin.firestore().collection('users').doc(uid).get();
    const user = userDoc.data() || {};

    const apiKey = functions.config().pagseguro
      ? functions.config().pagseguro.api_key
      : process.env.PAGSEGURO_API_KEY;

    const payload = {
      reference_id: `sub_${uid}_${Date.now()}`,
      customer: {
        name: user.name || 'Cliente',
        email: user.email || req.user.email,
        tax_id: user.cpf || '00000000000',
        phones: user.phone ? [{ country: '55', area: user.phone.slice(0, 2), number: user.phone.slice(2) }] : []
      },
      items: [
        {
          reference_id: plan,
          name: plan === 'annual' ? 'Assinatura Anual Master Ranking' : 'Assinatura Mensal Master Ranking',
          quantity: 1,
          unit_amount: amount
        }
      ],
      payment_methods: method === 'pix'
        ? [{ type: 'PIX', installments: 1 }]
        : [{ type: 'CREDIT_CARD', installments: 1 }],
      notification_urls: [`https://us-central1-master-ranking.cloudfunctions.net/api/payments/webhook`]
    };

    const response = await fetch('https://sandbox.api.pagseguro.com/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error('PagSeguro error:', errBody);
      return res.status(502).json({ error: 'Payment provider error' });
    }

    const order = await response.json();

    // Store payment record
    await admin.firestore().collection('payments').add({
      uid,
      plan,
      method,
      amount,
      orderId: order.id,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return res.json({
      orderId: order.id,
      status: order.status,
      qrCode: order.qr_codes ? order.qr_codes[0] : null,
      links: order.links || []
    });
  } catch (err) {
    console.error('createPayment error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /payments/webhook
 * Handles PagSeguro payment status notifications.
 */
async function webhook(req, res) {
  const webhookSecret = functions.config().pagseguro
    ? functions.config().pagseguro.webhook_secret
    : process.env.PAGSEGURO_WEBHOOK_SECRET;

  // Validate signature
  const signature = req.headers['x-pagseguro-signature'] || '';
  const rawBody = JSON.stringify(req.body);
  const expected = crypto
    .createHmac('sha256', webhookSecret || '')
    .update(rawBody)
    .digest('hex');

  if (webhookSecret && signature !== expected) {
    console.warn('Invalid PagSeguro webhook signature');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  const event = req.body;
  const orderId = event.id;
  const status = event.status;

  try {
    // Find payment record
    const paymentQuery = await admin.firestore()
      .collection('payments')
      .where('orderId', '==', orderId)
      .limit(1)
      .get();

    if (paymentQuery.empty) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const paymentDoc = paymentQuery.docs[0];
    const payment = paymentDoc.data();

    await paymentDoc.ref.update({ status, updatedAt: admin.firestore.FieldValue.serverTimestamp() });

    if (status === 'PAID') {
      const { activateForUid } = require('./subscriptions');
      await activateForUid(payment.uid, payment.plan);
    }

    return res.json({ received: true });
  } catch (err) {
    console.error('webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { createPayment, webhook };
