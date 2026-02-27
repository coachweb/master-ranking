// guards.js — Route / page access guards

const Guards = (() => {
  /**
   * Require the user to be authenticated.
   * If not, redirect to the login view.
   *
   * @param {function} next  Callback to invoke when the guard passes.
   */
  function requireAuth(next) {
    const user = Auth.currentUser();
    if (!user) {
      UI.showView("login");
      return;
    }
    next(user);
  }

  /**
   * Require the user to be an admin (role stored in Firestore player document).
   * Falls back to the home view if the check fails.
   *
   * @param {function} next  Callback to invoke with the user when the guard passes.
   */
  async function requireAdmin(next) {
    const user = Auth.currentUser();
    if (!user) {
      UI.showView("login");
      return;
    }

    try {
      const player = await Firestore.getPlayer(user.uid);
      if (player && player.role === "admin") {
        next(user);
      } else {
        UI.showError("Acesso negado. Apenas administradores podem acessar esta área.");
        UI.showView("home");
      }
    } catch (err) {
      console.error("Admin guard error:", err);
      UI.showView("home");
    }
  }

  /**
   * Require the user NOT to be authenticated (e.g. login/register pages).
   * If already logged in, redirect to the home view.
   *
   * @param {function} next  Callback to invoke when the guard passes.
   */
  function requireGuest(next) {
    const user = Auth.currentUser();
    if (user) {
      UI.showView("home");
      return;
    }
    next();
  }

  return { requireAuth, requireAdmin, requireGuest };
})();
