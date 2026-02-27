// payments.js — Payment integration helpers
// Uses Mercado Pago (common in Brazil) for processing tournament registration fees.
// Requires the Mercado Pago JS SDK loaded in index.html.

const Payments = (() => {
  // Public key for the Mercado Pago SDK (replace with your actual public key).
  const MP_PUBLIC_KEY = "YOUR_MERCADO_PAGO_PUBLIC_KEY";

  let mp = null;

  /**
   * Initialize the Mercado Pago SDK.
   * Call this once after the page loads.
   */
  function init() {
    if (typeof MercadoPago !== "undefined") {
      mp = new MercadoPago(MP_PUBLIC_KEY, { locale: "pt-BR" });
    } else {
      console.warn("Mercado Pago SDK not loaded. Payment features will be unavailable.");
    }
  }

  /**
   * Create a payment preference via your backend Cloud Function and redirect the
   * user to Mercado Pago's checkout page.
   *
   * @param {Object} options
   * @param {string} options.tournamentId   Firestore tournament document ID.
   * @param {string} options.registrationId Firestore registration document ID.
   * @param {number} options.amount         Payment amount in BRL (centavos NOT used — full R$).
   * @param {string} options.description    Human-readable item description.
   * @param {string} options.playerEmail    Payer's e-mail address.
   * @returns {Promise<void>}               Redirects browser on success.
   */
  async function checkout({ tournamentId, registrationId, amount, description, playerEmail }) {
    try {
      // Call your Firebase Cloud Function to create the preference server-side.
      const createPreference = firebase.functions().httpsCallable("createPaymentPreference");
      const result = await createPreference({
        tournamentId,
        registrationId,
        amount,
        description,
        playerEmail
      });

      const { init_point } = result.data;
      // Redirect to Mercado Pago checkout.
      window.location.href = init_point;
    } catch (error) {
      console.error("Payment error:", error);
      UI.showError("Erro ao processar pagamento. Tente novamente.");
    }
  }

  /**
   * Handle the return from Mercado Pago after checkout.
   * Reads URL query parameters and updates the registration status accordingly.
   *
   * @returns {Promise<void>}
   */
  async function handleReturn() {
    const params = new URLSearchParams(window.location.search);
    const status         = params.get("status");
    const registrationId = params.get("external_reference");

    if (!registrationId) return;

    const statusMap = {
      approved: "confirmed",
      pending:  "pending_payment",
      failure:  "cancelled"
    };

    const newStatus = statusMap[status] || "pending_payment";

    try {
      await Firestore.updateRegistrationStatus(registrationId, newStatus);
      UI.showMessage(
        status === "approved"
          ? "✅ Pagamento confirmado! Inscrição realizada com sucesso."
          : status === "pending"
          ? "⏳ Pagamento pendente. Confirmaremos em breve."
          : "❌ Pagamento não aprovado. Tente novamente."
      );
    } catch (err) {
      console.error("Error updating registration status:", err);
    }
  }

  return { init, checkout, handleReturn };
})();
