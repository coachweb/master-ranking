/* js/guards.js – Route protection helpers */

const Guards = (() => {

  /**
   * Ensure the user is authenticated before running callback.
   * Redirects to #login if not signed in.
   * @param {Function} callback  – called with the current Firebase user
   */
  function requireAuth(callback) {
    const user = Auth.getCurrentUser();
    if (!user) {
      window.location.hash = '#login';
      return;
    }
    callback(user);
  }

  /**
   * Ensure the user has role === 'admin' in Firestore.
   * Redirects to #dashboard if not an admin.
   * @param {Function} callback  – called with (firebaseUser, firestoreUserDoc)
   */
  async function requireAdmin(callback) {
    const user = Auth.getCurrentUser();
    if (!user) {
      window.location.hash = '#login';
      return;
    }
    try {
      const userData = await Firestore.getUser(user.uid);
      if (!userData || userData.role !== 'admin') {
        UI.showAlert('Acesso restrito a administradores.', 'error');
        window.location.hash = '#dashboard';
        return;
      }
      callback(user, userData);
    } catch (err) {
      UI.showAlert('Erro ao verificar permissões.', 'error');
      window.location.hash = '#dashboard';
    }
  }

  /**
   * Ensure the user has an active subscription.
   * Redirects to #subscription if the subscription is missing or inactive.
   * @param {Function} callback  – called with (firebaseUser, subscription)
   */
  async function requireSubscription(callback) {
    const user = Auth.getCurrentUser();
    if (!user) {
      window.location.hash = '#login';
      return;
    }
    try {
      const sub = await Firestore.getSubscription(user.uid);
      if (!sub || sub.status !== 'active') {
        UI.showAlert('É necessário uma assinatura ativa para acessar esta funcionalidade.', 'warning');
        window.location.hash = '#subscription';
        return;
      }
      callback(user, sub);
    } catch (err) {
      UI.showAlert('Erro ao verificar assinatura.', 'error');
      window.location.hash = '#subscription';
    }
  }

  return { requireAuth, requireAdmin, requireSubscription };
})();
