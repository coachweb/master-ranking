// SPA Router and page implementations

let currentUser = null;
let currentUserProfile = null;

// ── Router ────────────────────────────────────────────────────────────────────

const routes = {
  '/': renderHome,
  '/login': renderLogin,
  '/signup': renderSignup,
  '/dashboard': renderDashboard,
  '/profile': renderProfile,
  '/subscription': renderSubscription,
  '/leveling': renderLeveling,
  '/leveling-slots': renderLevelingSlots,
  '/enroll': renderEnroll,
  '/schedule-match': renderScheduleMatch,
  '/my-matches': renderMyMatches,
  '/submit-result': renderSubmitResult,
  '/standings': renderStandings,
  '/regulations': renderRegulations,
  '/admin': renderAdmin,
  '/forgot-password': renderForgotPassword
};

function navigate(path) {
  window.history.pushState({}, '', path);
  renderPage(path);
  window.scrollTo(0, 0);
}

function renderPage(path) {
  // Strip query string for routing
  const cleanPath = path.split('?')[0];
  const handler = routes[cleanPath] || renderNotFound;
  handler(path);
}

// Initialize app
async function initApp() {
  // Initialize Firebase services
  firebase.initializeApp(firebaseConfig);
  initAuth();
  initFirestore();
  initHamburger();

  // Handle browser back/forward
  window.addEventListener('popstate', () => renderPage(window.location.pathname));

  // Listen for auth state changes
  onAuthStateChanged(async user => {
    currentUser = user;
    if (user) {
      try {
        currentUserProfile = await getUserDocument(user.uid);
      } catch (e) {
        currentUserProfile = null;
      }
    } else {
      currentUserProfile = null;
    }
    updateNav();
  });

  // Render current page
  renderPage(window.location.pathname);
}

function updateNav() {
  const authLinks = document.getElementById('nav-auth-links');
  const userLinks = document.getElementById('nav-user-links');
  const adminLink = document.getElementById('nav-admin-link');

  if (currentUser) {
    if (authLinks) authLinks.style.display = 'none';
    if (userLinks) userLinks.style.display = 'flex';
    if (adminLink) {
      adminLink.style.display = (currentUserProfile && currentUserProfile.role === 'admin') ? 'block' : 'none';
    }
  } else {
    if (authLinks) authLinks.style.display = 'flex';
    if (userLinks) userLinks.style.display = 'none';
    if (adminLink) adminLink.style.display = 'none';
  }
}

function getContent() {
  return document.getElementById('page-content');
}

// ── Home Page ─────────────────────────────────────────────────────────────────

function renderHome() {
  const content = getContent();
  content.innerHTML = `
    <section class="hero">
      <div class="hero-content">
        <h1>Master Ranking</h1>
        <p class="hero-subtitle">A plataforma completa de ranking de tênis singles</p>
        <p class="hero-desc">Organize partidas, acompanhe seu ranking, evolua seu jogo.</p>
        <div class="hero-ctas">
          <a href="/signup" onclick="navigate('/signup'); return false;" class="btn btn-primary btn-lg">Começar Agora</a>
          <a href="/standings" onclick="navigate('/standings'); return false;" class="btn btn-outline btn-lg">Ver Rankings</a>
        </div>
      </div>
    </section>

    <section class="features">
      <div class="container">
        <h2>Por que o Master Ranking?</h2>
        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">🏆</div>
            <h3>Ranking Oficial</h3>
            <p>Sistema de pontuação automático por vitórias, calculado por classe.</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">📅</div>
            <h3>Agendamento Fácil</h3>
            <p>Agende partidas com outros jogadores e confirme os resultados online.</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">📊</div>
            <h3>Estatísticas</h3>
            <p>Acompanhe seu histórico de partidas, vitórias e evolução no ranking.</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">🎾</div>
            <h3>Nível por Classe</h3>
            <p>Competições separadas por classe A, B, C e D para jogos equilibrados.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="cta-section">
      <div class="container">
        <h2>Pronto para competir?</h2>
        <p>Assine e participe da temporada atual.</p>
        <a href="/signup" onclick="navigate('/signup'); return false;" class="btn btn-primary btn-lg">Criar Conta</a>
      </div>
    </section>
  `;
}

// ── Login Page ────────────────────────────────────────────────────────────────

async function renderLogin() {
  const ok = await redirectIfAuthenticated();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <h2>Entrar</h2>
        <form id="login-form">
          <div class="form-group">
            <label for="login-email">Email</label>
            <input type="email" id="login-email" class="form-control" required placeholder="seu@email.com" />
          </div>
          <div class="form-group">
            <label for="login-password">Senha</label>
            <input type="password" id="login-password" class="form-control" required placeholder="Sua senha" />
          </div>
          <div id="login-error" class="alert alert-error" style="display:none;"></div>
          <button type="submit" class="btn btn-primary btn-block">Entrar</button>
        </form>
        <div class="auth-links">
          <a href="/forgot-password" onclick="navigate('/forgot-password'); return false;">Esqueceu a senha?</a>
          <a href="/signup" onclick="navigate('/signup'); return false;">Criar conta</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errDiv = document.getElementById('login-error');
    errDiv.style.display = 'none';
    showLoading();

    try {
      await signIn(email, password);
      navigate('/dashboard');
    } catch (err) {
      errDiv.textContent = translateAuthError(err.code || err.message);
      errDiv.style.display = 'block';
    } finally {
      hideLoading();
    }
  });
}

// ── Signup Page ───────────────────────────────────────────────────────────────

async function renderSignup() {
  const ok = await redirectIfAuthenticated();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <h2>Criar Conta</h2>
        <form id="signup-form">
          <div class="form-group">
            <label for="signup-name">Nome Completo</label>
            <input type="text" id="signup-name" class="form-control" required placeholder="Seu nome completo" />
          </div>
          <div class="form-group">
            <label for="signup-email">Email</label>
            <input type="email" id="signup-email" class="form-control" required placeholder="seu@email.com" />
          </div>
          <div class="form-group">
            <label for="signup-phone">Telefone</label>
            <input type="tel" id="signup-phone" class="form-control" placeholder="(11) 99999-9999" />
          </div>
          <div class="form-group">
            <label for="signup-cpf">CPF</label>
            <input type="text" id="signup-cpf" class="form-control" placeholder="000.000.000-00" maxlength="14" />
          </div>
          <div class="form-group">
            <label for="signup-class">Classe</label>
            <select id="signup-class" class="form-control" required>
              <option value="">Selecione sua classe</option>
              <option value="A">Classe A (Avançado)</option>
              <option value="B">Classe B (Intermediário Avançado)</option>
              <option value="C">Classe C (Intermediário)</option>
              <option value="D">Classe D (Iniciante)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="signup-password">Senha</label>
            <input type="password" id="signup-password" class="form-control" required placeholder="Mínimo 6 caracteres" minlength="6" />
          </div>
          <div class="form-group">
            <label for="signup-confirm">Confirmar Senha</label>
            <input type="password" id="signup-confirm" class="form-control" required placeholder="Repita a senha" />
          </div>
          <div id="signup-error" class="alert alert-error" style="display:none;"></div>
          <button type="submit" class="btn btn-primary btn-block">Criar Conta</button>
        </form>
        <div class="auth-links">
          <a href="/login" onclick="navigate('/login'); return false;">Já tenho conta</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('signup-cpf').addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    else if (v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{0,3})/, '$1.$2.$3');
    else if (v.length > 3) v = v.replace(/(\d{3})(\d{0,3})/, '$1.$2');
    e.target.value = v;
  });

  document.getElementById('signup-form').addEventListener('submit', async e => {
    e.preventDefault();
    const errDiv = document.getElementById('signup-error');
    errDiv.style.display = 'none';

    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    if (password !== confirm) {
      errDiv.textContent = 'As senhas não coincidem.';
      errDiv.style.display = 'block';
      return;
    }

    showLoading();
    try {
      await signUp({
        email: document.getElementById('signup-email').value.trim(),
        password,
        name: document.getElementById('signup-name').value.trim(),
        phone: document.getElementById('signup-phone').value.trim(),
        cpf: document.getElementById('signup-cpf').value.trim(),
        playerClass: document.getElementById('signup-class').value
      });
      navigate('/dashboard');
    } catch (err) {
      errDiv.textContent = translateAuthError(err.code || err.message);
      errDiv.style.display = 'block';
    } finally {
      hideLoading();
    }
  });
}

// ── Forgot Password Page ──────────────────────────────────────────────────────

async function renderForgotPassword() {
  const content = getContent();
  content.innerHTML = `
    <div class="auth-container">
      <div class="auth-card">
        <h2>Recuperar Senha</h2>
        <form id="forgot-form">
          <div class="form-group">
            <label for="forgot-email">Email</label>
            <input type="email" id="forgot-email" class="form-control" required placeholder="seu@email.com" />
          </div>
          <div id="forgot-message" class="alert" style="display:none;"></div>
          <button type="submit" class="btn btn-primary btn-block">Enviar Link</button>
        </form>
        <div class="auth-links">
          <a href="/login" onclick="navigate('/login'); return false;">Voltar ao login</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('forgot-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value.trim();
    const msgDiv = document.getElementById('forgot-message');
    showLoading();

    try {
      await resetPassword(email);
      msgDiv.className = 'alert alert-success';
      msgDiv.textContent = 'Link de recuperação enviado para seu email!';
      msgDiv.style.display = 'block';
    } catch (err) {
      msgDiv.className = 'alert alert-error';
      msgDiv.textContent = translateAuthError(err.code || err.message);
      msgDiv.style.display = 'block';
    } finally {
      hideLoading();
    }
  });
}

// ── Dashboard Page ────────────────────────────────────────────────────────────

async function renderDashboard() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const profile = await getUserDocument(currentUser.uid);
    currentUserProfile = profile;

    const [enrollments, matches] = await Promise.all([
      getUserEnrollments(currentUser.uid),
      getMatchesForUser(currentUser.uid)
    ]);

    const pendingMatches = matches.filter(m => m.status === 'pending' && m.playerB === currentUser.uid);
    const recentMatches = matches.slice(0, 5);

    content.innerHTML = `
      <div class="container">
        <h1>Dashboard</h1>
        <p>Olá, <strong>${profile.name}</strong>!</p>

        <div class="dashboard-grid">
          <div class="dashboard-card subscription-card ${profile.subscriptionActive ? 'active' : 'inactive'}">
            <h3>Assinatura</h3>
            <p class="status-badge ${profile.subscriptionActive ? 'badge-success' : 'badge-warning'}">
              ${profile.subscriptionActive ? 'Ativa' : 'Inativa'}
            </p>
            ${profile.subscriptionExpiresAt
              ? `<p class="small">Válida até: ${formatDate(profile.subscriptionExpiresAt)}</p>`
              : ''
            }
            ${!profile.subscriptionActive
              ? `<a href="/subscription" onclick="navigate('/subscription'); return false;" class="btn btn-primary btn-sm">Assinar</a>`
              : ''
            }
          </div>

          <div class="dashboard-card">
            <h3>Classe</h3>
            <p class="class-badge">${getClassLabel(profile.class)}</p>
          </div>

          <div class="dashboard-card">
            <h3>Partidas</h3>
            <p class="stat-number">${matches.length}</p>
            <p class="small">Total agendadas</p>
          </div>

          <div class="dashboard-card">
            <h3>Temporadas</h3>
            <p class="stat-number">${enrollments.length}</p>
            <p class="small">Inscrições</p>
          </div>
        </div>

        ${pendingMatches.length > 0 ? `
          <div class="alert alert-info">
            <strong>${pendingMatches.length} partida(s) aguardando sua confirmação.</strong>
            <a href="/my-matches" onclick="navigate('/my-matches'); return false;" class="btn btn-sm btn-primary ml-2">Ver Partidas</a>
          </div>
        ` : ''}

        <div class="quick-actions">
          <h2>Ações Rápidas</h2>
          <div class="actions-grid">
            <a href="/schedule-match" onclick="navigate('/schedule-match'); return false;" class="action-card">
              <span class="action-icon">📅</span>
              <span>Agendar Partida</span>
            </a>
            <a href="/my-matches" onclick="navigate('/my-matches'); return false;" class="action-card">
              <span class="action-icon">🎾</span>
              <span>Minhas Partidas</span>
            </a>
            <a href="/standings" onclick="navigate('/standings'); return false;" class="action-card">
              <span class="action-icon">🏆</span>
              <span>Rankings</span>
            </a>
            <a href="/enroll" onclick="navigate('/enroll'); return false;" class="action-card">
              <span class="action-icon">📋</span>
              <span>Inscrição</span>
            </a>
          </div>
        </div>

        ${recentMatches.length > 0 ? `
          <div class="recent-matches">
            <h2>Partidas Recentes</h2>
            <div class="matches-list">
              ${recentMatches.map(m => `
                <div class="match-item">
                  <div class="match-info">
                    <span class="match-date">${m.scheduledAt ? formatDateTime(m.scheduledAt) : 'A definir'}</span>
                    <span class="match-location">${m.location || '-'}</span>
                  </div>
                  <span class="match-status status-${m.status}">${translateStatus(m.status)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro ao carregar dashboard: ${err.message}</div></div>`;
  }
}

// ── Profile Page ──────────────────────────────────────────────────────────────

async function renderProfile() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const profile = await getUserDocument(currentUser.uid);
    const matches = await getMatchesForUser(currentUser.uid);

    const wins = matches.filter(m => m.status === 'completed' && m.winnerId === currentUser.uid).length;
    const losses = matches.filter(m => m.status === 'completed' && m.winnerId && m.winnerId !== currentUser.uid).length;

    content.innerHTML = `
      <div class="container">
        <h1>Perfil</h1>
        <div class="profile-card">
          <div class="profile-header">
            <div class="avatar">${(profile.name || 'U')[0].toUpperCase()}</div>
            <div class="profile-info">
              <h2>${profile.name}</h2>
              <p>${profile.email}</p>
              <span class="class-badge">${getClassLabel(profile.class)}</span>
            </div>
          </div>

          <div class="profile-stats">
            <div class="stat">
              <span class="stat-value">${matches.length}</span>
              <span class="stat-label">Partidas</span>
            </div>
            <div class="stat">
              <span class="stat-value">${wins}</span>
              <span class="stat-label">Vitórias</span>
            </div>
            <div class="stat">
              <span class="stat-value">${losses}</span>
              <span class="stat-label">Derrotas</span>
            </div>
          </div>

          <div class="profile-details">
            <div class="detail-row">
              <span class="detail-label">Telefone:</span>
              <span>${profile.phone || '-'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">CPF:</span>
              <span>${profile.cpf ? formatCPF(profile.cpf) : '-'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Membro desde:</span>
              <span>${formatDate(profile.createdAt)}</span>
            </div>
          </div>

          <a href="/subscription" onclick="navigate('/subscription'); return false;" class="btn btn-outline">
            Gerenciar Assinatura
          </a>
        </div>
      </div>
    `;
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro ao carregar perfil: ${err.message}</div></div>`;
  }
}

// ── Subscription Page ─────────────────────────────────────────────────────────

async function renderSubscription() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [profile, settings] = await Promise.all([
      getUserDocument(currentUser.uid),
      getAdminSettings()
    ]);

    const monthlyPrice = formatCurrency(settings.subscriptionPriceMonthly || 4990);
    const annualPrice = formatCurrency(settings.subscriptionPriceAnnual || 49900);

    content.innerHTML = `
      <div class="container">
        <h1>Assinatura</h1>

        ${profile.subscriptionActive ? `
          <div class="alert alert-success">
            Sua assinatura está ativa${profile.subscriptionExpiresAt ? ` até ${formatDate(profile.subscriptionExpiresAt)}` : ''}.
          </div>
        ` : ''}

        <div class="plans-grid">
          <div class="plan-card">
            <h3>Mensal</h3>
            <div class="plan-price">${monthlyPrice}</div>
            <p class="plan-period">por mês</p>
            <ul class="plan-features">
              <li>✓ Acesso completo à plataforma</li>
              <li>✓ Agendamento de partidas</li>
              <li>✓ Rankings em tempo real</li>
              <li>✓ Histórico de resultados</li>
            </ul>
            <div class="plan-actions">
              <button class="btn btn-primary" onclick="startPayment('monthly', 'pix')">PIX</button>
              <button class="btn btn-secondary" onclick="startPayment('monthly', 'card')">Cartão</button>
            </div>
          </div>

          <div class="plan-card featured">
            <div class="plan-badge">Melhor Valor</div>
            <h3>Anual</h3>
            <div class="plan-price">${annualPrice}</div>
            <p class="plan-period">por ano</p>
            <ul class="plan-features">
              <li>✓ Tudo do plano mensal</li>
              <li>✓ 2 meses grátis</li>
              <li>✓ Prioridade no suporte</li>
            </ul>
            <div class="plan-actions">
              <button class="btn btn-primary" onclick="startPayment('annual', 'pix')">PIX</button>
              <button class="btn btn-secondary" onclick="startPayment('annual', 'card')">Cartão</button>
            </div>
          </div>
        </div>

        <div id="payment-section"></div>
      </div>
    `;

    window.startPayment = async (plan, method) => {
      const section = document.getElementById('payment-section');
      section.innerHTML = '<div class="loading-spinner"></div>';
      showLoading();
      try {
        const order = await createPayment(plan, method);
        if (method === 'pix') {
          renderPixPayment(section, order);
        } else {
          renderCardPayment(section, plan);
        }
      } catch (err) {
        section.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
      } finally {
        hideLoading();
      }
    };
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Leveling Page ─────────────────────────────────────────────────────────────

async function renderLeveling() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = `
    <div class="container">
      <h1>Avaliação de Nível</h1>
      <div class="info-card">
        <h2>Como funciona?</h2>
        <p>A avaliação de nível é realizada por um avaliador credenciado. Durante a sessão, seu desempenho será avaliado e você será classificado na classe adequada ao seu nível de jogo.</p>
        <ul>
          <li>Duração: aproximadamente 1 hora</li>
          <li>Local: quadra disponível na sua região</li>
          <li>Necessário: raquete e vestimenta adequada</li>
        </ul>
        <h3>Classes</h3>
        <div class="classes-grid">
          <div class="class-card class-a">
            <strong>Classe A</strong>
            <p>Nível avançado. Jogadores com alto nível técnico e competitivo.</p>
          </div>
          <div class="class-card class-b">
            <strong>Classe B</strong>
            <p>Intermediário avançado. Bom controle técnico e tático.</p>
          </div>
          <div class="class-card class-c">
            <strong>Classe C</strong>
            <p>Intermediário. Fundamentos sólidos, em desenvolvimento.</p>
          </div>
          <div class="class-card class-d">
            <strong>Classe D</strong>
            <p>Iniciante. Aprendendo os fundamentos do tênis.</p>
          </div>
        </div>
        <a href="/leveling-slots" onclick="navigate('/leveling-slots'); return false;" class="btn btn-primary">
          Agendar Avaliação
        </a>
      </div>
    </div>
  `;
}

// ── Leveling Slots Page ───────────────────────────────────────────────────────

async function renderLevelingSlots() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [slots, existingSession] = await Promise.all([
      getLevelingSlots(),
      getUserLevelingSession(currentUser.uid)
    ]);

    if (existingSession) {
      content.innerHTML = `
        <div class="container">
          <h1>Agendamento de Avaliação</h1>
          <div class="alert alert-success">
            Você já possui uma avaliação agendada. Em breve entraremos em contato.
          </div>
          <a href="/dashboard" onclick="navigate('/dashboard'); return false;" class="btn btn-outline">Voltar ao Dashboard</a>
        </div>
      `;
      return;
    }

    content.innerHTML = `
      <div class="container">
        <h1>Horários Disponíveis</h1>
        ${slots.length === 0
          ? '<p class="text-muted">Nenhum horário disponível no momento. Tente novamente mais tarde.</p>'
          : `<div class="slots-grid">
              ${slots.map(slot => `
                <div class="slot-card">
                  <div class="slot-info">
                    <strong>${formatDateTime(slot.startAt)}</strong>
                    <span>${slot.evaluatorName || 'Avaliador'}</span>
                    <span>${slot.location || 'A definir'}</span>
                  </div>
                  <button class="btn btn-primary" onclick="bookSlot('${slot.id}')">Reservar</button>
                </div>
              `).join('')}
            </div>`
        }
      </div>
    `;

    window.bookSlot = async slotId => {
      showLoading();
      try {
        const profile = await getUserDocument(currentUser.uid);
        await bookLevelingSlot(slotId, currentUser.uid, profile.name);
        showToast('Horário reservado com sucesso!', 'success');
        navigate('/dashboard');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Season Enrollment Page ────────────────────────────────────────────────────

async function renderEnroll() {
  const ok = await requireSubscription();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [seasons, enrollments, profile] = await Promise.all([
      getSeasons(),
      getUserEnrollments(currentUser.uid),
      getUserDocument(currentUser.uid)
    ]);

    const enrolledYears = enrollments.map(e => e.year);

    content.innerHTML = `
      <div class="container">
        <h1>Inscrição na Temporada</h1>
        <div class="seasons-list">
          ${seasons.map(season => {
            const isEnrolled = enrolledYears.includes(season.year);
            return `
              <div class="season-card ${isEnrolled ? 'enrolled' : ''}">
                <div class="season-info">
                  <h3>${season.name}</h3>
                  <p>${season.startDate} a ${season.endDate}</p>
                  <p>Classes: ${(season.classes || []).join(', ')}</p>
                </div>
                ${isEnrolled
                  ? '<span class="badge badge-success">Inscrito</span>'
                  : season.status === 'active'
                    ? `<button class="btn btn-primary" onclick="enrollSeason(${season.year}, '${season.name}')">Inscrever-se</button>`
                    : '<span class="badge badge-secondary">Encerrado</span>'
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    window.enrollSeason = async (year, seasonName) => {
      showLoading();
      try {
        await enrollInSeason(currentUser.uid, year, profile.class, profile.name);
        showToast(`Inscrito na ${seasonName}!`, 'success');
        renderEnroll();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Schedule Match Page ───────────────────────────────────────────────────────

async function renderScheduleMatch() {
  const ok = await requireSubscription();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [allUsers, profile, activeSeason] = await Promise.all([
      getAllUsers(),
      getUserDocument(currentUser.uid),
      getActiveSeason()
    ]);

    const opponents = allUsers.filter(u =>
      u.uid !== currentUser.uid &&
      u.class === profile.class &&
      u.subscriptionActive
    );

    content.innerHTML = `
      <div class="container">
        <h1>Agendar Partida</h1>
        ${!activeSeason ? '<div class="alert alert-warning">Nenhuma temporada ativa no momento.</div>' : ''}
        <form id="schedule-form">
          <div class="form-group">
            <label>Adversário</label>
            <select id="match-opponent" class="form-control" required>
              <option value="">Selecione o adversário</option>
              ${opponents.map(u => `<option value="${u.uid}">${u.name} - ${getClassLabel(u.class)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Data e Hora</label>
            <input type="datetime-local" id="match-datetime" class="form-control" required
              min="${new Date().toISOString().slice(0, 16)}" />
          </div>
          <div class="form-group">
            <label>Local</label>
            <input type="text" id="match-location" class="form-control" required placeholder="Nome da quadra / endereço" />
          </div>
          <div id="schedule-error" class="alert alert-error" style="display:none;"></div>
          <button type="submit" class="btn btn-primary btn-block">Agendar</button>
        </form>
      </div>
    `;

    document.getElementById('schedule-form').addEventListener('submit', async e => {
      e.preventDefault();
      const errDiv = document.getElementById('schedule-error');
      errDiv.style.display = 'none';
      showLoading();

      try {
        const opponentId = document.getElementById('match-opponent').value;
        const datetime = document.getElementById('match-datetime').value;
        const location = document.getElementById('match-location').value.trim();

        if (!opponentId || !datetime || !location) {
          throw new Error('Preencha todos os campos.');
        }

        await scheduleMatch({
          playerA: currentUser.uid,
          playerB: opponentId,
          scheduledAt: firebase.firestore.Timestamp.fromDate(new Date(datetime)),
          location,
          year: activeSeason ? activeSeason.year : new Date().getFullYear(),
          class: profile.class,
          status: 'pending'
        });

        showToast('Partida agendada! Aguardando confirmação do adversário.', 'success');
        navigate('/my-matches');
      } catch (err) {
        errDiv.textContent = err.message;
        errDiv.style.display = 'block';
      } finally {
        hideLoading();
      }
    });
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── My Matches Page ───────────────────────────────────────────────────────────

async function renderMyMatches() {
  const ok = await requireAuth();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [matches, allUsers] = await Promise.all([
      getMatchesForUser(currentUser.uid),
      getAllUsers()
    ]);

    const usersMap = Object.fromEntries(allUsers.map(u => [u.uid, u]));

    content.innerHTML = `
      <div class="container">
        <h1>Minhas Partidas</h1>
        <div class="matches-actions">
          <a href="/schedule-match" onclick="navigate('/schedule-match'); return false;" class="btn btn-primary">
            + Nova Partida
          </a>
        </div>

        ${matches.length === 0
          ? '<p class="text-muted">Nenhuma partida encontrada.</p>'
          : `<div class="matches-table-wrapper">
              <table class="table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Adversário</th>
                    <th>Local</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${matches.map(m => {
                    const opponentId = m.playerA === currentUser.uid ? m.playerB : m.playerA;
                    const opponent = usersMap[opponentId];
                    const canConfirm = m.status === 'pending' && m.playerB === currentUser.uid;
                    const canSubmit = m.status === 'confirmed';
                    const canCancel = m.status === 'pending' && m.playerA === currentUser.uid;
                    return `
                      <tr>
                        <td>${m.scheduledAt ? formatDateTime(m.scheduledAt) : '-'}</td>
                        <td>${opponent ? opponent.name : opponentId}</td>
                        <td>${m.location || '-'}</td>
                        <td><span class="status-badge status-${m.status}">${translateStatus(m.status)}</span></td>
                        <td class="actions-cell">
                          ${canConfirm ? `<button class="btn btn-success btn-sm" onclick="confirmMatchAction('${m.id}')">Confirmar</button>` : ''}
                          ${canSubmit ? `<button class="btn btn-primary btn-sm" onclick="navigate('/submit-result?matchId=${m.id}')">Resultado</button>` : ''}
                          ${canCancel ? `<button class="btn btn-danger btn-sm" onclick="cancelMatchAction('${m.id}')">Cancelar</button>` : ''}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>`
        }
      </div>
    `;

    window.confirmMatchAction = async matchId => {
      showLoading();
      try {
        await confirmMatch(matchId);
        showToast('Partida confirmada!', 'success');
        renderMyMatches();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };

    window.cancelMatchAction = async matchId => {
      if (!confirm('Cancelar esta partida?')) return;
      showLoading();
      try {
        await cancelMatch(matchId);
        showToast('Partida cancelada.', 'info');
        renderMyMatches();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Submit Result Page ────────────────────────────────────────────────────────

async function renderSubmitResult(path) {
  const ok = await requireAuth();
  if (!ok) return;

  const params = new URLSearchParams(path.split('?')[1]);
  const matchId = params.get('matchId');

  if (!matchId) {
    navigate('/my-matches');
    return;
  }

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [match, allUsers] = await Promise.all([
      getMatch(matchId),
      getAllUsers()
    ]);

    if (!match) {
      content.innerHTML = '<div class="container"><div class="alert alert-error">Partida não encontrada.</div></div>';
      return;
    }

    const usersMap = Object.fromEntries(allUsers.map(u => [u.uid, u]));
    const playerA = usersMap[match.playerA] || { name: match.playerA };
    const playerB = usersMap[match.playerB] || { name: match.playerB };

    content.innerHTML = `
      <div class="container">
        <h1>Registrar Resultado</h1>
        <div class="match-header">
          <span>${playerA.name}</span>
          <span class="vs">vs</span>
          <span>${playerB.name}</span>
        </div>

        <form id="result-form">
          <h3>Sets</h3>
          <div id="sets-container">
            ${[1, 2, 3].map(n => `
              <div class="set-row" id="set-${n}-row" ${n === 3 ? 'style="display:none;"' : ''}>
                <label>${n}º Set</label>
                <div class="set-scores">
                  <input type="number" id="set${n}-a" class="form-control set-input" min="0" max="7" placeholder="${playerA.name.split(' ')[0]}" />
                  <span class="set-separator">×</span>
                  <input type="number" id="set${n}-b" class="form-control set-input" min="0" max="7" placeholder="${playerB.name.split(' ')[0]}" />
                </div>
              </div>
            `).join('')}
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="has-tiebreak" />
              3º set foi tie-break
            </label>
          </div>
          <div id="result-error" class="alert alert-error" style="display:none;"></div>
          <button type="submit" class="btn btn-primary btn-block">Registrar</button>
        </form>
      </div>
    `;

    document.getElementById('has-tiebreak').addEventListener('change', e => {
      document.getElementById('set-3-row').style.display = e.target.checked ? 'flex' : 'none';
    });

    // Show 3rd set when 1st and 2nd sets are filled
    ['set1-a', 'set1-b', 'set2-a', 'set2-b'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => {
        const s1a = parseInt(document.getElementById('set1-a').value) || 0;
        const s1b = parseInt(document.getElementById('set1-b').value) || 0;
        const s2a = parseInt(document.getElementById('set2-a').value) || 0;
        const s2b = parseInt(document.getElementById('set2-b').value) || 0;

        const winsA = (s1a > s1b ? 1 : 0) + (s2a > s2b ? 1 : 0);
        const winsB = (s1b > s1a ? 1 : 0) + (s2b > s2a ? 1 : 0);

        if (winsA === 1 && winsB === 1) {
          document.getElementById('set-3-row').style.display = 'flex';
        }
      });
    });

    document.getElementById('result-form').addEventListener('submit', async e => {
      e.preventDefault();
      const errDiv = document.getElementById('result-error');
      errDiv.style.display = 'none';

      const s1a = parseInt(document.getElementById('set1-a').value);
      const s1b = parseInt(document.getElementById('set1-b').value);
      const s2a = parseInt(document.getElementById('set2-a').value);
      const s2b = parseInt(document.getElementById('set2-b').value);
      const hasTiebreak = document.getElementById('has-tiebreak').checked;
      const s3a = hasTiebreak ? parseInt(document.getElementById('set3-a').value) || 0 : null;
      const s3b = hasTiebreak ? parseInt(document.getElementById('set3-b').value) || 0 : null;

      if (isNaN(s1a) || isNaN(s1b) || isNaN(s2a) || isNaN(s2b)) {
        errDiv.textContent = 'Preencha os scores dos sets.';
        errDiv.style.display = 'block';
        return;
      }

      const winsA = (s1a > s1b ? 1 : 0) + (s2a > s2b ? 1 : 0) + (hasTiebreak && s3a > s3b ? 1 : 0);
      const winsB = (s1b > s1a ? 1 : 0) + (s2b > s2a ? 1 : 0) + (hasTiebreak && s3b > s3a ? 1 : 0);

      let winnerId = null;
      let loserId = null;
      let isDraw = false;

      if (winsA > winsB) { winnerId = match.playerA; loserId = match.playerB; }
      else if (winsB > winsA) { winnerId = match.playerB; loserId = match.playerA; }
      else { isDraw = true; }

      showLoading();
      try {
        const sets = [
          { setNumber: 1, scoreA: s1a, scoreB: s1b },
          { setNumber: 2, scoreA: s2a, scoreB: s2b }
        ];
        if (hasTiebreak) sets.push({ setNumber: 3, scoreA: s3a, scoreB: s3b, isTiebreak: true });

        await submitResult({
          matchId,
          playerA: match.playerA,
          playerB: match.playerB,
          year: match.year,
          class: match.class,
          sets,
          winnerId,
          loserId,
          isDraw,
          submittedBy: currentUser.uid
        });

        // Update match status
        await db.collection('matches').doc(matchId).update({
          status: 'completed',
          winnerId,
          completedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        showToast('Resultado registrado!', 'success');
        navigate('/my-matches');
      } catch (err) {
        errDiv.textContent = err.message;
        errDiv.style.display = 'block';
      } finally {
        hideLoading();
      }
    });
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Standings Page ────────────────────────────────────────────────────────────

async function renderStandings() {
  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const year = new Date().getFullYear();
    const selectedClass = new URLSearchParams(window.location.search).get('class') || 'A';

    content.innerHTML = `
      <div class="container">
        <h1>Rankings</h1>
        <div class="standings-filters">
          <label>Temporada:</label>
          <select id="standings-year" class="form-control inline">
            <option value="${year}">${year}</option>
            <option value="${year - 1}">${year - 1}</option>
          </select>
          <label>Classe:</label>
          <div class="class-tabs">
            ${['A', 'B', 'C', 'D'].map(c => `
              <button class="tab-btn ${c === selectedClass ? 'active' : ''}"
                onclick="loadStandings(document.getElementById('standings-year').value, '${c}', this)">
                ${c}
              </button>
            `).join('')}
          </div>
        </div>
        <div id="standings-table"></div>
      </div>
    `;

    window.loadStandings = async (yr, cls, btnEl) => {
      const tableDiv = document.getElementById('standings-table');
      tableDiv.innerHTML = '<div class="loading-spinner"></div>';

      // Update active tab
      document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
      if (btnEl) btnEl.classList.add('active');

      try {
        const standings = await getStandings(yr, cls);

        if (standings.length === 0) {
          tableDiv.innerHTML = '<p class="text-muted">Nenhum dado disponível para esta temporada/classe.</p>';
          return;
        }

        tableDiv.innerHTML = `
          <table class="table standings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Jogador</th>
                <th>PJ</th>
                <th>V</th>
                <th>E</th>
                <th>D</th>
                <th>Pts</th>
              </tr>
            </thead>
            <tbody>
              ${standings.map(s => `
                <tr ${s.uid === currentUser?.uid ? 'class="highlight"' : ''}>
                  <td class="rank">${s.rank}</td>
                  <td>${s.name}</td>
                  <td>${s.matchesPlayed || 0}</td>
                  <td>${s.wins || 0}</td>
                  <td>${s.draws || 0}</td>
                  <td>${s.losses || 0}</td>
                  <td><strong>${s.points || 0}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } catch (err) {
        tableDiv.innerHTML = `<div class="alert alert-error">Erro ao carregar rankings: ${err.message}</div>`;
      }
    };

    await window.loadStandings(year, selectedClass, null);
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── Regulations Page ──────────────────────────────────────────────────────────

function renderRegulations() {
  const content = getContent();
  content.innerHTML = `
    <div class="container regulations">
      <h1>Regulamento</h1>

      <section>
        <h2>1. Objetivo</h2>
        <p>O Master Ranking é um sistema de classificação de tênis singles que organiza partidas entre jogadores de mesmo nível, apurado através de uma tabela de pontuação.</p>
      </section>

      <section>
        <h2>2. Participação</h2>
        <p>Para participar, o jogador deve:</p>
        <ul>
          <li>Ter conta ativa na plataforma</li>
          <li>Possuir assinatura vigente</li>
          <li>Estar inscrito na temporada em curso</li>
          <li>Ter passado por avaliação de nível (para novos jogadores)</li>
        </ul>
      </section>

      <section>
        <h2>3. Classes</h2>
        <p>Os jogadores são divididos em quatro classes:</p>
        <ul>
          <li><strong>Classe A:</strong> Nível avançado</li>
          <li><strong>Classe B:</strong> Nível intermediário avançado</li>
          <li><strong>Classe C:</strong> Nível intermediário</li>
          <li><strong>Classe D:</strong> Nível iniciante</li>
        </ul>
      </section>

      <section>
        <h2>4. Pontuação</h2>
        <p>O sistema de pontos padrão é:</p>
        <ul>
          <li>Vitória: 3 pontos</li>
          <li>Empate: 1 ponto</li>
          <li>Derrota: 0 pontos</li>
        </ul>
      </section>

      <section>
        <h2>5. Formato das Partidas</h2>
        <p>As partidas são disputadas em melhor de 3 sets. Em caso de 1×1 nos sets, o terceiro set pode ser disputado em tie-break (10 pontos).</p>
      </section>

      <section>
        <h2>6. Agendamento</h2>
        <p>O desafiante (jogador que agenda a partida) propõe data, hora e local. O adversário deve confirmar a partida pela plataforma.</p>
      </section>

      <section>
        <h2>7. Registro de Resultados</h2>
        <p>O resultado deve ser registrado na plataforma em até 48 horas após a partida. Apenas jogadores participantes podem registrar o resultado.</p>
      </section>

      <section>
        <h2>8. Conduta</h2>
        <p>Todos os jogadores devem manter conduta esportiva durante as partidas. Reclamações devem ser enviadas ao administrador da plataforma.</p>
      </section>

      <section>
        <h2>9. Premiação</h2>
        <p>Os três primeiros colocados de cada classe ao final da temporada serão premiados em cerimônia de encerramento.</p>
      </section>
    </div>
  `;
}

// ── Admin Dashboard ───────────────────────────────────────────────────────────

async function renderAdmin() {
  const ok = await requireAdmin();
  if (!ok) return;

  const content = getContent();
  content.innerHTML = '<div class="loading-spinner"></div>';

  try {
    const [users, settings, seasons] = await Promise.all([
      getAllUsers(),
      getAdminSettings(),
      getSeasons()
    ]);

    content.innerHTML = `
      <div class="container">
        <h1>Administração</h1>

        <div class="admin-tabs">
          <button class="tab-btn active" onclick="showAdminTab('users', this)">Usuários</button>
          <button class="tab-btn" onclick="showAdminTab('seasons', this)">Temporadas</button>
          <button class="tab-btn" onclick="showAdminTab('settings', this)">Configurações</button>
        </div>

        <div id="admin-tab-users" class="admin-tab-content active">
          <h2>Usuários (${users.length})</h2>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr><th>Nome</th><th>Email</th><th>Classe</th><th>Papel</th><th>Assinatura</th><th>Ações</th></tr>
              </thead>
              <tbody>
                ${users.map(u => `
                  <tr>
                    <td>${u.name || '-'}</td>
                    <td>${u.email || '-'}</td>
                    <td>${u.class || '-'}</td>
                    <td>
                      <select class="form-control inline" onchange="updateUserRole('${u.uid}', this.value)">
                        <option value="user" ${u.role === 'user' ? 'selected' : ''}>Usuário</option>
                        <option value="evaluator" ${u.role === 'evaluator' ? 'selected' : ''}>Avaliador</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                      </select>
                    </td>
                    <td><span class="badge ${u.subscriptionActive ? 'badge-success' : 'badge-secondary'}">${u.subscriptionActive ? 'Ativa' : 'Inativa'}</span></td>
                    <td>
                      ${!u.subscriptionActive
                        ? `<button class="btn btn-success btn-sm" onclick="adminActivateSub('${u.uid}')">Ativar</button>`
                        : `<button class="btn btn-danger btn-sm" onclick="adminRevokeSub('${u.uid}')">Revogar</button>`
                      }
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div id="admin-tab-seasons" class="admin-tab-content">
          <h2>Temporadas</h2>
          <form id="create-season-form" class="inline-form">
            <input type="number" id="new-season-year" class="form-control inline" placeholder="Ano" min="2020" max="2030" required />
            <input type="text" id="new-season-name" class="form-control inline" placeholder="Nome da temporada" required />
            <input type="date" id="new-season-start" class="form-control inline" required />
            <input type="date" id="new-season-end" class="form-control inline" required />
            <button type="submit" class="btn btn-primary">Criar Temporada</button>
          </form>
          <div class="seasons-list mt-4">
            ${seasons.map(s => `
              <div class="season-card">
                <strong>${s.name}</strong>
                <span>${s.startDate} - ${s.endDate}</span>
                <span class="badge badge-${s.status === 'active' ? 'success' : 'secondary'}">${s.status}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div id="admin-tab-settings" class="admin-tab-content">
          <h2>Configurações</h2>
          <form id="settings-form">
            <div class="form-group">
              <label>Pontos por Vitória</label>
              <input type="number" id="points-win" class="form-control" value="${settings.pointsWin || 3}" min="0" />
            </div>
            <div class="form-group">
              <label>Pontos por Empate</label>
              <input type="number" id="points-draw" class="form-control" value="${settings.pointsDraw || 1}" min="0" />
            </div>
            <div class="form-group">
              <label>Pontos por Derrota</label>
              <input type="number" id="points-loss" class="form-control" value="${settings.pointsLoss || 0}" min="0" />
            </div>
            <div class="form-group">
              <label>Preço Mensal (centavos)</label>
              <input type="number" id="price-monthly" class="form-control" value="${settings.subscriptionPriceMonthly || 4990}" min="0" />
            </div>
            <div class="form-group">
              <label>Preço Anual (centavos)</label>
              <input type="number" id="price-annual" class="form-control" value="${settings.subscriptionPriceAnnual || 49900}" min="0" />
            </div>
            <button type="submit" class="btn btn-primary">Salvar Configurações</button>
          </form>
        </div>
      </div>
    `;

    // Tab switching
    window.showAdminTab = (tab, btn) => {
      document.querySelectorAll('.admin-tab-content').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.admin-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      document.getElementById(`admin-tab-${tab}`).classList.add('active');
      btn.classList.add('active');
    };

    // Update user role
    window.updateUserRole = async (uid, role) => {
      showLoading();
      try {
        await updateUserDocument(uid, { role });
        showToast('Papel atualizado.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };

    // Activate subscription
    window.adminActivateSub = async uid => {
      showLoading();
      try {
        const token = await getIdToken();
        const res = await fetch(`${API_BASE_URL}/subscriptions/activate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ uid, plan: 'monthly' })
        });
        if (!res.ok) throw new Error('Erro ao ativar');
        showToast('Assinatura ativada.', 'success');
        renderAdmin();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };

    // Revoke subscription
    window.adminRevokeSub = async uid => {
      if (!confirm('Revogar assinatura deste usuário?')) return;
      showLoading();
      try {
        const token = await getIdToken();
        const res = await fetch(`${API_BASE_URL}/subscriptions/revoke`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ uid })
        });
        if (!res.ok) throw new Error('Erro ao revogar');
        showToast('Assinatura revogada.', 'success');
        renderAdmin();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    };

    // Create season
    document.getElementById('create-season-form').addEventListener('submit', async e => {
      e.preventDefault();
      showLoading();
      try {
        const token = await getIdToken();
        const res = await fetch(`${API_BASE_URL}/admin/seasons`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            year: parseInt(document.getElementById('new-season-year').value),
            name: document.getElementById('new-season-name').value,
            startDate: document.getElementById('new-season-start').value,
            endDate: document.getElementById('new-season-end').value,
            classes: ['A', 'B', 'C', 'D']
          })
        });
        if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
        showToast('Temporada criada!', 'success');
        renderAdmin();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });

    // Save settings
    document.getElementById('settings-form').addEventListener('submit', async e => {
      e.preventDefault();
      showLoading();
      try {
        await updateAdminSettings({
          pointsWin: parseInt(document.getElementById('points-win').value),
          pointsDraw: parseInt(document.getElementById('points-draw').value),
          pointsLoss: parseInt(document.getElementById('points-loss').value),
          subscriptionPriceMonthly: parseInt(document.getElementById('price-monthly').value),
          subscriptionPriceAnnual: parseInt(document.getElementById('price-annual').value)
        });
        showToast('Configurações salvas!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });
  } catch (err) {
    content.innerHTML = `<div class="container"><div class="alert alert-error">Erro: ${err.message}</div></div>`;
  }
}

// ── 404 Page ──────────────────────────────────────────────────────────────────

function renderNotFound() {
  const content = getContent();
  content.innerHTML = `
    <div class="container not-found">
      <h1>404</h1>
      <p>Página não encontrada.</p>
      <a href="/" onclick="navigate('/'); return false;" class="btn btn-primary">Voltar ao Início</a>
    </div>
  `;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function translateAuthError(code) {
  const messages = {
    'auth/user-not-found': 'Usuário não encontrado.',
    'auth/wrong-password': 'Senha incorreta.',
    'auth/email-already-in-use': 'Email já cadastrado.',
    'auth/invalid-email': 'Email inválido.',
    'auth/weak-password': 'Senha muito fraca.',
    'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde.',
    'auth/network-request-failed': 'Erro de conexão. Verifique sua internet.'
  };
  return messages[code] || code || 'Ocorreu um erro. Tente novamente.';
}

function translateStatus(status) {
  const labels = {
    pending: 'Pendente',
    confirmed: 'Confirmada',
    completed: 'Concluída',
    cancelled: 'Cancelada'
  };
  return labels[status] || status;
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
