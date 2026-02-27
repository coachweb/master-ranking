// app.js — Main application entry point

const App = (() => {
  // ── Bootstrap ──────────────────────────────────────────────────────────────────

  /**
   * Initialise the application.
   * Called once the DOM is ready (see DOMContentLoaded listener at the bottom).
   */
  async function init() {
    // Initialise payment SDK
    Payments.init();

    // Handle Mercado Pago payment return if applicable
    if (window.location.search.includes("status=")) {
      await Payments.handleReturn();
    }

    // Wire up navigation click handlers
    _bindNavLinks();

    // Wire up form submit handlers
    _bindForms();

    // Subscribe to auth state — drives nav-bar and default view
    Auth.onAuthStateChanged(async user => {
      UI.updateNav(user);
      if (user) {
        await loadHome();
      } else {
        UI.showView("home");
      }
    });
  }

  // ── Views ──────────────────────────────────────────────────────────────────────

  async function loadHome() {
    UI.setLoading(true);
    try {
      const [rankings, tournaments] = await Promise.all([
        Firestore.getRankings(),
        Firestore.getTournaments()
      ]);
      UI.renderRankings(rankings, "ranking-tbody-home");
      UI.renderTournaments(tournaments, "tournament-list-home");
      UI.showView("home");
    } catch (err) {
      console.error("loadHome error:", err);
      UI.showError("Erro ao carregar dados. Verifique sua conexão.");
    } finally {
      UI.setLoading(false);
    }
  }

  async function loadRankings() {
    UI.setLoading(true);
    try {
      const rankings = await Firestore.getRankings();
      UI.renderRankings(rankings);
      UI.showView("rankings");
    } catch (err) {
      console.error("loadRankings error:", err);
      UI.showError("Erro ao carregar ranking.");
    } finally {
      UI.setLoading(false);
    }
  }

  async function loadTournaments() {
    UI.setLoading(true);
    try {
      const tournaments = await Firestore.getTournaments();
      UI.renderTournaments(tournaments);
      UI.showView("tournaments");
    } catch (err) {
      console.error("loadTournaments error:", err);
      UI.showError("Erro ao carregar torneios.");
    } finally {
      UI.setLoading(false);
    }
  }

  /**
   * Open the detail view for a specific tournament.
   * @param {string} tournamentId
   */
  async function openTournament(tournamentId) {
    UI.setLoading(true);
    try {
      const tournament = await Firestore.getTournament(tournamentId);
      if (!tournament) {
        UI.showError("Torneio não encontrado.");
        return;
      }
      const nameEl = document.getElementById("tournament-detail-name");
      const infoEl = document.getElementById("tournament-detail-info");
      if (nameEl) nameEl.textContent = tournament.name;
      if (infoEl) {
        infoEl.innerHTML = `
          <p><strong>Local:</strong> ${tournament.location || "—"}</p>
          <p><strong>Data:</strong> ${tournament.date ? new Date(tournament.date.seconds * 1000).toLocaleDateString("pt-BR") : "—"}</p>
          <p><strong>Categoria:</strong> ${tournament.category || "—"}</p>
          <p><strong>Taxa de inscrição:</strong> R$ ${(tournament.fee || 0).toFixed(2)}</p>
          <p>${tournament.description || ""}</p>
        `;
      }
      // Store tournament ID for registration form
      const regForm = document.getElementById("registration-form");
      if (regForm) regForm.dataset.tournamentId = tournamentId;

      UI.showView("tournament-detail");
    } catch (err) {
      console.error("openTournament error:", err);
      UI.showError("Erro ao carregar torneio.");
    } finally {
      UI.setLoading(false);
    }
  }

  async function loadProfile() {
    Guards.requireAuth(async user => {
      UI.setLoading(true);
      try {
        const player = await Firestore.getPlayer(user.uid);
        UI.renderPlayerProfile(player || { displayName: user.displayName });
        UI.showView("profile");
      } catch (err) {
        console.error("loadProfile error:", err);
        UI.showError("Erro ao carregar perfil.");
      } finally {
        UI.setLoading(false);
      }
    });
  }

  // ── Forms ──────────────────────────────────────────────────────────────────────

  function _bindForms() {
    // Login form
    const loginForm = document.getElementById("login-form");
    if (loginForm) {
      loginForm.addEventListener("submit", async e => {
        e.preventDefault();
        const email    = loginForm.querySelector("[name=email]").value.trim();
        const password = loginForm.querySelector("[name=password]").value;
        UI.setLoading(true);
        try {
          await Auth.login(email, password);
          // onAuthStateChanged will handle the redirect
        } catch (err) {
          UI.showError(_authErrorMessage(err.code));
        } finally {
          UI.setLoading(false);
        }
      });
    }

    // Register form
    const registerForm = document.getElementById("register-form");
    if (registerForm) {
      registerForm.addEventListener("submit", async e => {
        e.preventDefault();
        const name     = registerForm.querySelector("[name=name]").value.trim();
        const email    = registerForm.querySelector("[name=email]").value.trim();
        const password = registerForm.querySelector("[name=password]").value;
        UI.setLoading(true);
        try {
          const credential = await Auth.register(email, password, name);
          await Firestore.savePlayer(credential.user.uid, {
            displayName: name,
            email,
            points: 0,
            wins: 0,
            losses: 0,
            role: "player"
          });
        } catch (err) {
          UI.showError(_authErrorMessage(err.code));
        } finally {
          UI.setLoading(false);
        }
      });
    }

    // Tournament registration form
    const regForm = document.getElementById("registration-form");
    if (regForm) {
      regForm.addEventListener("submit", async e => {
        e.preventDefault();
        Guards.requireAuth(async user => {
          const tournamentId = regForm.dataset.tournamentId;
          const category     = regForm.querySelector("[name=category]")?.value;
          UI.setLoading(true);
          try {
            const tournament = await Firestore.getTournament(tournamentId);
            const regRef = await Firestore.registerForTournament(tournamentId, user.uid, { category });
            await Payments.checkout({
              tournamentId,
              registrationId: regRef.id,
              amount:      tournament.fee || 0,
              description: `Inscrição: ${tournament.name}`,
              playerEmail: user.email
            });
          } catch (err) {
            console.error("Registration error:", err);
            UI.showError("Erro ao processar inscrição.");
          } finally {
            UI.setLoading(false);
          }
        });
      });
    }
  }

  // ── Navigation ─────────────────────────────────────────────────────────────────

  function _bindNavLinks() {
    document.querySelectorAll("[data-nav]").forEach(link => {
      link.addEventListener("click", e => {
        e.preventDefault();
        const target = link.dataset.nav;
        switch (target) {
          case "home":        loadHome();        break;
          case "rankings":    loadRankings();    break;
          case "tournaments": loadTournaments(); break;
          case "profile":     loadProfile();     break;
          case "login":       UI.showView("login");    break;
          case "register":    UI.showView("register"); break;
          case "logout":
            Auth.logout().then(() => UI.showView("home"));
            break;
        }
      });
    });
  }

  // ── Auth error messages ────────────────────────────────────────────────────────

  function _authErrorMessage(code) {
    const messages = {
      "auth/user-not-found":       "Usuário não encontrado.",
      "auth/wrong-password":       "Senha incorreta.",
      "auth/email-already-in-use": "E-mail já cadastrado.",
      "auth/weak-password":        "A senha deve ter pelo menos 6 caracteres.",
      "auth/invalid-email":        "E-mail inválido.",
      "auth/too-many-requests":    "Muitas tentativas. Tente novamente mais tarde."
    };
    return messages[code] || "Ocorreu um erro. Tente novamente.";
  }

  return { init, loadHome, loadRankings, loadTournaments, openTournament, loadProfile };
})();

// ── Start ─────────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", App.init);
