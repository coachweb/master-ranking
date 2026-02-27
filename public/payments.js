// Payment integration (PagSeguro)

/**
 * Make an authenticated API call to the backend.
 */
async function apiCall(method, path, body) {
  const token = await getIdToken();
  const url = `${API_BASE_URL}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erro desconhecido' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

/**
 * Create a payment order (PIX or credit card).
 */
async function createPayment(plan, method) {
  return apiCall('POST', '/payments/create', { plan, method });
}

/**
 * Render the PIX payment section with QR code.
 */
function renderPixPayment(container, order) {
  if (!order.qrCode) {
    container.innerHTML = '<p class="alert alert-info">Aguardando geração do QR Code...</p>';
    return;
  }

  const { text, links } = order.qrCode;
  container.innerHTML = `
    <div class="pix-payment">
      <h3>Pagamento via PIX</h3>
      <p>Escaneie o QR Code abaixo ou copie o código:</p>
      ${links && links.length > 0
        ? `<img src="${links[0].href}" alt="QR Code PIX" class="qr-code" />`
        : '<div class="qr-placeholder">QR Code</div>'
      }
      <div class="pix-code-wrapper">
        <input type="text" readonly value="${text || ''}" id="pix-code" class="form-control" />
        <button class="btn btn-secondary" onclick="copyPixCode()">Copiar</button>
      </div>
      <p class="text-muted small">O pagamento é processado automaticamente após a confirmação do PIX.</p>
    </div>
  `;
}

/**
 * Copy PIX code to clipboard.
 */
function copyPixCode() {
  const input = document.getElementById('pix-code');
  if (!input) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(input.value)
      .then(() => showToast('Código PIX copiado!', 'success'))
      .catch(() => showToast('Não foi possível copiar.', 'error'));
  } else {
    input.select();
    // Fallback for older browsers
    try {
      document.execCommand('copy');
      showToast('Código PIX copiado!', 'success');
    } catch (e) {
      showToast('Não foi possível copiar.', 'error');
    }
  }
}

/**
 * Render credit card payment form.
 */
function renderCardPayment(container, plan) {
  container.innerHTML = `
    <div class="card-payment">
      <h3>Pagamento com Cartão de Crédito</h3>
      <form id="card-form">
        <div class="form-group">
          <label>Número do Cartão</label>
          <input type="text" id="card-number" class="form-control" placeholder="0000 0000 0000 0000" maxlength="19" required />
        </div>
        <div class="form-row">
          <div class="form-group half">
            <label>Validade</label>
            <input type="text" id="card-expiry" class="form-control" placeholder="MM/AA" maxlength="5" required />
          </div>
          <div class="form-group half">
            <label>CVV</label>
            <input type="text" id="card-cvv" class="form-control" placeholder="123" maxlength="4" required />
          </div>
        </div>
        <div class="form-group">
          <label>Nome no Cartão</label>
          <input type="text" id="card-name" class="form-control" placeholder="NOME SOBRENOME" required />
        </div>
        <button type="submit" class="btn btn-primary btn-block">Pagar</button>
      </form>
    </div>
  `;

  document.getElementById('card-form').addEventListener('submit', async e => {
    e.preventDefault();
    showLoading();
    try {
      const order = await createPayment(plan, 'card');
      showToast('Pagamento enviado para processamento!', 'success');
      renderPaymentConfirmation(container, order);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  // Format card number with spaces
  document.getElementById('card-number').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = v.replace(/(.{4})/g, '$1 ').trim();
  });

  // Format expiry
  document.getElementById('card-expiry').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2);
    e.target.value = v;
  });
}

/**
 * Render payment confirmation.
 */
function renderPaymentConfirmation(container, order) {
  container.innerHTML = `
    <div class="payment-confirmation">
      <div class="success-icon">✓</div>
      <h3>Pagamento Recebido!</h3>
      <p>Seu pagamento foi enviado. A assinatura será ativada automaticamente após a confirmação.</p>
      <p class="text-muted">ID do pedido: ${order.orderId || '-'}</p>
      <a href="/dashboard" onclick="navigate('/dashboard'); return false;" class="btn btn-primary">Ir para o Dashboard</a>
    </div>
  `;
}
