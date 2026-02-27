// ui.js — UI helper functions

const UI = (() => {
  // ── View management ───────────────────────────────────────────────────────────

  /**
   * Show a named view section and hide all others.
   * Views are <section> elements with a data-view attribute.
   * @param {string} name
   */
  function showView(name) {
    document.querySelectorAll("[data-view]").forEach(el => {
      el.classList.toggle("hidden", el.dataset.view !== name);
    });
    window.scrollTo(0, 0);
  }

  // ── Notifications ─────────────────────────────────────────────────────────────

  /**
   * Show a transient success/info message at the top of the page.
   * @param {string} text
   * @param {number} [duration=4000] ms before the message fades out.
   */
  function showMessage(text, duration = 4000) {
    _showAlert(text, "success", duration);
  }

  /**
   * Show a transient error message at the top of the page.
   * @param {string} text
   * @param {number} [duration=5000]
   */
  function showError(text, duration = 5000) {
    _showAlert(text, "error", duration);
  }

  function _showAlert(text, type, duration) {
    const container = document.getElementById("alert-container");
    if (!container) return;

    const alert = document.createElement("div");
    alert.className = `alert alert--${type}`;
    alert.textContent = text;

    container.appendChild(alert);
    setTimeout(() => alert.remove(), duration);
  }

  // ── Loading spinner ────────────────────────────────────────────────────────────

  /**
   * Show or hide the global loading spinner.
   * @param {boolean} visible
   */
  function setLoading(visible) {
    const spinner = document.getElementById("loading-spinner");
    if (spinner) spinner.classList.toggle("hidden", !visible);
  }

  // ── Rendering helpers ─────────────────────────────────────────────────────────

  /**
   * Render the rankings table.
   * @param {Array}  rankings  Array of ranking objects from Firestore.
   * @param {string} [targetId="ranking-tbody"]  ID of the <tbody> to populate.
   */
  function renderRankings(rankings, targetId = "ranking-tbody") {
    const tbody = document.getElementById(targetId);
    if (!tbody) return;

    tbody.innerHTML = rankings.map((r, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${_escapeHtml(r.playerName || "—")}</td>
        <td>${_escapeHtml(r.category  || "—")}</td>
        <td>${r.points  || 0}</td>
        <td>${r.wins    || 0}</td>
        <td>${r.losses  || 0}</td>
      </tr>
    `).join("");
  }

  /**
   * Render the tournaments list.
   * @param {Array}  tournaments
   * @param {string} [targetId="tournament-list"]  ID of the container element.
   */
  function renderTournaments(tournaments, targetId = "tournament-list") {
    const list = document.getElementById(targetId);
    if (!list) return;

    list.innerHTML = tournaments.map(t => `
      <div class="card" data-tournament-id="${t.id}">
        <h3 class="card__title">${_escapeHtml(t.name)}</h3>
        <p class="card__meta">${_escapeHtml(t.location || "")} &mdash; ${_formatDate(t.date)}</p>
        <p class="card__desc">${_escapeHtml(t.description || "")}</p>
        <button class="btn btn--primary" onclick="App.openTournament('${t.id}')">
          Ver detalhes
        </button>
      </div>
    `).join("");
  }

  /**
   * Render the player profile card.
   * @param {Object} player
   */
  function renderPlayerProfile(player) {
    const container = document.getElementById("player-profile");
    if (!container) return;

    container.innerHTML = `
      <h2>${_escapeHtml(player.displayName || "Jogador")}</h2>
      <p><strong>Categoria:</strong> ${_escapeHtml(player.category || "—")}</p>
      <p><strong>Pontos:</strong> ${player.points || 0}</p>
      <p><strong>Cidade:</strong> ${_escapeHtml(player.city || "—")}</p>
      <p><strong>Vitórias:</strong> ${player.wins   || 0}</p>
      <p><strong>Derrotas:</strong> ${player.losses || 0}</p>
    `;
  }

  // ── Utilities ─────────────────────────────────────────────────────────────────

  /**
   * Update the navigation bar based on authentication state.
   * @param {firebase.User|null} user
   */
  function updateNav(user) {
    const navAuth  = document.getElementById("nav-auth");
    const navGuest = document.getElementById("nav-guest");
    const navName  = document.getElementById("nav-user-name");

    if (user) {
      if (navAuth)  navAuth.classList.remove("hidden");
      if (navGuest) navGuest.classList.add("hidden");
      if (navName)  navName.textContent = user.displayName || user.email;
    } else {
      if (navAuth)  navAuth.classList.add("hidden");
      if (navGuest) navGuest.classList.remove("hidden");
    }
  }

  function _escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function _formatDate(timestamp) {
    if (!timestamp) return "—";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("pt-BR");
  }

  return {
    showView,
    showMessage,
    showError,
    setLoading,
    renderRankings,
    renderTournaments,
    renderPlayerProfile,
    updateNav
  };
})();
