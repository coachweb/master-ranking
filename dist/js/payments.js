/* js/payments.js – PagSeguro payment helpers */

const PAGSEGURO_BASE_URL = 'https://pagseguro.uol.com.br/checkout/v2/payment.html';
const PAGSEGURO_EMAIL    = 'seu@email.com';

const PLANS = {
  monthly: {
    label:       'Mensal',
    amount:      '49.90',
    reference:   'MASTER_MONTHLY',
    description: 'Assinatura Master Ranking – Mensal'
  },
  annual: {
    label:       'Anual',
    amount:      '499.00',
    reference:   'MASTER_ANNUAL',
    description: 'Assinatura Master Ranking – Anual'
  }
};

const Payments = (() => {

  /**
   * Build a PagSeguro checkout URL for the selected plan.
   * @param {'monthly'|'annual'} plan
   * @param {string} userEmail
   * @param {string} userId
   * @returns {string} PagSeguro URL
   */
  function getSubscriptionUrl(plan, userEmail, userId) {
    const p = PLANS[plan];
    if (!p) throw new Error(`Plano inválido: ${plan}`);

    const params = new URLSearchParams({
      email:              PAGSEGURO_EMAIL,
      'itemId1':          '1',
      'itemDescription1': p.description,
      'itemAmount1':      p.amount,
      'itemQuantity1':    '1',
      'reference':        `${p.reference}_${userId}`,
      'senderEmail':      userEmail,
      'redirectURL':      `${window.location.origin}${window.location.pathname}#subscription?payment=success`,
      'notificationURL':  `${window.location.origin}/api/pagseguro-notify`
    });

    return `${PAGSEGURO_BASE_URL}?${params.toString()}`;
  }

  /**
   * Create a pending payment record in Firestore, then redirect to PagSeguro.
   * @param {'monthly'|'annual'} plan
   * @param {{ uid: string, email: string }} user
   */
  async function redirectToPayment(plan, user) {
    const p = PLANS[plan];
    if (!p) {
      UI.showAlert('Plano inválido.', 'error');
      return;
    }

    UI.showLoading(true);
    try {
      const paymentId = await Firestore.createPayment({
        uid:    user.uid,
        email:  user.email,
        plan,
        amount: parseFloat(p.amount),
        description: p.description
      });

      // Persist paymentId in sessionStorage so we can display it on return
      sessionStorage.setItem('lastPaymentId', paymentId);

      const url = getSubscriptionUrl(plan, user.email, user.uid);
      window.location.href = url;
    } catch (err) {
      UI.showLoading(false);
      UI.showAlert('Erro ao iniciar pagamento: ' + err.message, 'error');
    }
  }

  /**
   * Check URL query params on return from PagSeguro and show a feedback message.
   * Should be called on page load of the subscription page.
   */
  function checkPaymentReturn() {
    const params      = new URLSearchParams(window.location.search);
    const hashParts   = window.location.hash.split('?');
    const hashParams  = new URLSearchParams(hashParts[1] || '');
    const paymentStatus = params.get('payment') || hashParams.get('payment');
    const notifCode     = params.get('notificationCode') || hashParams.get('notificationCode');

    if (paymentStatus === 'success' || notifCode) {
      UI.showAlert(
        'Pagamento recebido! Seu acesso será liberado após a confirmação (pode levar alguns minutos).',
        'success'
      );
      // Clean the URL hash params
      if (hashParts[1]) {
        window.history.replaceState(null, '', `${window.location.pathname}#subscription`);
      }
    }
  }

  return { getSubscriptionUrl, redirectToPayment, checkPaymentReturn };
})();
