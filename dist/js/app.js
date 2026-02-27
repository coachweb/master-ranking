/* js/app.js – SPA Router + all page renderers */

/* ===================================================================
   STATE
   =================================================================== */
let _currentUser   = null;   // Firebase Auth user
let _currentUserDoc = null;  // Firestore user document

/* ===================================================================
   ROUTER
   =================================================================== */
function getRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return hash || 'home';
}

async function router() {
  const route = getRoute();

  // Highlight active nav link
  document.querySelectorAll('.nav-link[data-route]').forEach(a => {
    a.classList.toggle('active', a.dataset.route === route);
  });

  switch (route) {
    case 'home':              renderHome();             break;
    case 'login':             renderLogin();            break;
    case 'signup':            renderSignup();           break;
    case 'dashboard':         renderDashboard();        break;
    case 'profile':           renderProfile();          break;
    case 'subscription':      renderSubscription();     break;
    case 'leveling-request':  renderLevelingRequest();  break;
    case 'leveling-slots':    renderLevelingSlots();    break;
    case 'enrollment':        renderSeasonEnrollment(); break;
    case 'schedule':          renderScheduleMatch();    break;
    case 'my-matches':        renderMyMatches();        break;
    case 'submit-result':     renderSubmitResult();     break;
    case 'standings':         renderStandings();        break;
    case 'regulations':       renderRegulations();      break;
    case 'admin':             renderAdminDashboard();   break;
    default:                  render404();              break;
  }
}

/* ===================================================================
   NAV UPDATES
   =================================================================== */
function updateNav(user) {
  const authItems  = document.querySelectorAll('.auth-only');
  const guestItems = document.querySelectorAll('.guest-only');

  if (user) {
    authItems.forEach(el  => el.classList.remove('hidden'));
    guestItems.forEach(el => el.classList.add('hidden'));
  } else {
    authItems.forEach(el  => el.classList.add('hidden'));
    guestItems.forEach(el => el.classList.remove('hidden'));
  }
}

/* ===================================================================
   HELPERS
   =================================================================== */
function classBadge(cls) {
  const colors = { A: 'badge-danger', B: 'badge-warning', C: 'badge-primary', D: 'badge-secondary' };
  return `<span class="badge ${colors[cls] || 'badge-secondary'}">Classe ${UI.escapeHtml(cls)}</span>`;
}

function statusBadge(status) {
  const map = {
    active:           ['badge-success',   'Ativo'],
    pending:          ['badge-warning',   'Pendente'],
    inactive:         ['badge-secondary', 'Inativo'],
    confirmed:        ['badge-info',      'Confirmado'],
    completed:        ['badge-success',   'Finalizado'],
    result_submitted: ['badge-primary',   'Resultado Enviado'],
    approved:         ['badge-success',   'Aprovado'],
    rejected:         ['badge-danger',    'Rejeitado'],
    cancelled:        ['badge-danger',    'Cancelado']
  };
  const [cls, label] = map[status] || ['badge-secondary', UI.escapeHtml(status)];
  return `<span class="badge ${cls}">${label}</span>`;
}

/* ===================================================================
   PAGE 1 – HOME
   =================================================================== */
function renderHome() {
  UI.renderTemplate(`
    <section class="hero">
      <div class="hero-tag">🏓 Torneio de Pickleball</div>
      <h1>Bem-vindo ao <span>Master Ranking</span></h1>
      <p>Gerencie torneios, agende partidas, acompanhe sua classificação e evolua no pickleball.</p>
      <div class="hero-actions">
        <a href="#login"  class="btn btn-accent  btn-lg">Entrar</a>
        <a href="#signup" class="btn btn-secondary btn-lg" style="border-color:#fff;color:#fff">Cadastrar-se</a>
      </div>
    </section>

    <div class="features-grid">
      <div class="feature-card">
        <div class="feature-icon">📅</div>
        <h3>Agende Partidas</h3>
        <p>Marque jogos com outros participantes e gerencie sua agenda de torneio com facilidade.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">🏆</div>
        <h3>Classificação em Tempo Real</h3>
        <p>Acompanhe sua posição no ranking por classe (A, B, C, D) atualizada após cada partida.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">⭐</div>
        <h3>Avaliação de Nível</h3>
        <p>Solicite sessões de nivelamento para subir de classe e desafiar adversários mais fortes.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">💳</div>
        <h3>Assinatura Simplificada</h3>
        <p>Planos mensais e anuais com pagamento seguro via PagSeguro. Cancele quando quiser.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">📊</div>
        <h3>Estatísticas Detalhadas</h3>
        <p>Veja suas vitórias, derrotas, aproveitamento e histórico completo de partidas.</p>
      </div>
      <div class="feature-card">
        <div class="feature-icon">📋</div>
        <h3>Inscrição em Temporadas</h3>
        <p>Inscreva-se nas temporadas ativas e compita pelos títulos de cada classe do torneio.</p>
      </div>
    </div>

    <div class="card text-center" style="padding:2.5rem">
      <h2 style="font-size:1.5rem;margin-bottom:.75rem;color:var(--dark)">Pronto para competir?</h2>
      <p style="color:var(--gray-600);margin-bottom:1.5rem">Junte-se a centenas de jogadores no maior ranking de pickleball.</p>
      <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap">
        <a href="#signup"      class="btn btn-primary btn-lg">Criar Conta</a>
        <a href="#standings"   class="btn btn-secondary">Ver Classificação</a>
        <a href="#regulations" class="btn btn-secondary">Regulamento</a>
      </div>
    </div>
  `);
}

/* ===================================================================
   PAGE 2 – LOGIN
   =================================================================== */
function renderLogin() {
  UI.renderTemplate(`
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-logo">🏓</div>
        <h1 class="auth-title">Entrar</h1>
        <p class="auth-sub">Acesse sua conta do Master Ranking</p>

        <form id="loginForm" novalidate>
          <div class="form-group">
            <label for="loginEmail">E-mail</label>
            <input type="email" id="loginEmail" class="form-control" placeholder="seu@email.com" required autocomplete="email" />
          </div>
          <div class="form-group">
            <label for="loginPassword">Senha</label>
            <input type="password" id="loginPassword" class="form-control" placeholder="Sua senha" required autocomplete="current-password" />
          </div>
          <button type="submit" class="btn btn-primary btn-full mt-2">Entrar</button>
        </form>

        <div class="auth-footer">
          Não tem conta? <a href="#signup">Cadastre-se</a>
        </div>
      </div>
    </div>
  `);

  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
      UI.showAlert('Preencha e-mail e senha.', 'error');
      return;
    }

    UI.showLoading(true);
    try {
      await Auth.signIn(email, password);
      // Auth state listener will update nav; router will navigate
      window.location.hash = '#dashboard';
    } catch (err) {
      UI.showAlert(friendlyAuthError(err.code), 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 3 – SIGNUP
   =================================================================== */
function renderSignup() {
  UI.renderTemplate(`
    <div class="auth-wrapper">
      <div class="auth-card" style="max-width:520px">
        <div class="auth-logo">🏓</div>
        <h1 class="auth-title">Criar Conta</h1>
        <p class="auth-sub">Registre-se e comece a competir</p>

        <form id="signupForm" novalidate>
          <div class="form-row">
            <div class="form-group">
              <label for="signupName">Nome Completo *</label>
              <input type="text" id="signupName" class="form-control" placeholder="João Silva" required />
            </div>
            <div class="form-group">
              <label for="signupEmail">E-mail *</label>
              <input type="email" id="signupEmail" class="form-control" placeholder="seu@email.com" required autocomplete="email" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="signupPhone">Telefone</label>
              <input type="tel" id="signupPhone" class="form-control" placeholder="(11) 99999-9999" />
            </div>
            <div class="form-group">
              <label for="signupCpf">CPF</label>
              <input type="text" id="signupCpf" class="form-control" placeholder="000.000.000-00" maxlength="14" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="signupClass">Classe *</label>
              <select id="signupClass" class="form-control" required>
                <option value="">Selecione…</option>
                <option value="D">D – Iniciante</option>
                <option value="C">C – Intermediário</option>
                <option value="B">B – Avançado</option>
                <option value="A">A – Elite</option>
              </select>
            </div>
            <div class="form-group">
              <label for="signupPassword">Senha *</label>
              <input type="password" id="signupPassword" class="form-control" placeholder="Mínimo 6 caracteres" required autocomplete="new-password" minlength="6" />
            </div>
          </div>
          <div class="form-group">
            <label for="signupPasswordConfirm">Confirmar Senha *</label>
            <input type="password" id="signupPasswordConfirm" class="form-control" placeholder="Repita a senha" required autocomplete="new-password" />
          </div>
          <button type="submit" class="btn btn-primary btn-full mt-2">Criar Conta</button>
        </form>

        <div class="auth-footer">
          Já tem conta? <a href="#login">Entrar</a>
        </div>
      </div>
    </div>
  `);

  document.getElementById('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name     = document.getElementById('signupName').value.trim();
    const email    = document.getElementById('signupEmail').value.trim();
    const phone    = document.getElementById('signupPhone').value.trim();
    const cpf      = document.getElementById('signupCpf').value.trim();
    const cls      = document.getElementById('signupClass').value;
    const password = document.getElementById('signupPassword').value;
    const confirm  = document.getElementById('signupPasswordConfirm').value;

    if (!name || !email || !cls || !password) {
      UI.showAlert('Preencha todos os campos obrigatórios.', 'error'); return;
    }
    if (password.length < 6) {
      UI.showAlert('A senha deve ter pelo menos 6 caracteres.', 'error'); return;
    }
    if (password !== confirm) {
      UI.showAlert('As senhas não coincidem.', 'error'); return;
    }

    UI.showLoading(true);
    try {
      await Auth.signUp(email, password, { name, phone, cpf, playerClass: cls });
      UI.showAlert('Conta criada com sucesso! Bem-vindo(a)!', 'success');
      window.location.hash = '#dashboard';
    } catch (err) {
      UI.showAlert(friendlyAuthError(err.code), 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 4 – DASHBOARD
   =================================================================== */
async function renderDashboard() {
  Guards.requireAuth(async user => {
    UI.showLoading(true);
    try {
      const [userData, subscription, matches] = await Promise.all([
        Firestore.getUser(user.uid),
        Firestore.getSubscription(user.uid),
        Firestore.getMyMatches(user.uid)
      ]);
      _currentUserDoc = userData;

      const subStatus  = subscription && subscription.status === 'active' ? 'active' : 'inactive';
      const wins       = matches.filter(m => m.status === 'completed' && m.winnerId === user.uid).length;
      const losses     = matches.filter(m => m.status === 'completed' && m.winnerId && m.winnerId !== user.uid).length;
      const totalPlayed = wins + losses;

      UI.renderTemplate(`
        <div class="page-header">
          <h1>Olá, ${UI.escapeHtml(userData ? userData.name : user.email)}! 👋</h1>
          <p>Seu painel de controle do Master Ranking</p>
        </div>

        <div class="card" style="margin-bottom:1rem">
          <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap">
            <div>
              <strong>${UI.escapeHtml(userData ? userData.name : user.email)}</strong><br>
              <small style="color:var(--gray-500)">${UI.escapeHtml(user.email)}</small>
            </div>
            <div style="margin-left:auto;display:flex;gap:.5rem;flex-wrap:wrap">
              ${userData ? classBadge(userData.playerClass) : ''}
              ${statusBadge(subStatus)}
              ${userData && userData.role === 'admin' ? '<span class="badge badge-danger">Admin</span>' : ''}
            </div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${totalPlayed}</div>
            <div class="stat-label">Partidas Jogadas</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${wins}</div>
            <div class="stat-label">Vitórias</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${losses}</div>
            <div class="stat-label">Derrotas</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${totalPlayed > 0 ? Math.round(wins / totalPlayed * 100) : 0}%</div>
            <div class="stat-label">Aproveitamento</div>
          </div>
        </div>

        <h2 class="section-title">Acesso Rápido</h2>
        <div class="quick-links">
          <a href="#my-matches"   class="quick-link-card"><div class="quick-link-icon">🎾</div><span>Meus Jogos</span></a>
          <a href="#schedule"     class="quick-link-card"><div class="quick-link-icon">📅</div><span>Agendar Partida</span></a>
          <a href="#standings"    class="quick-link-card"><div class="quick-link-icon">🏆</div><span>Classificação</span></a>
          <a href="#enrollment"   class="quick-link-card"><div class="quick-link-icon">📋</div><span>Inscrição</span></a>
          <a href="#leveling-slots" class="quick-link-card"><div class="quick-link-icon">⭐</div><span>Nivelamento</span></a>
          <a href="#subscription" class="quick-link-card"><div class="quick-link-icon">💳</div><span>Assinatura</span></a>
          <a href="#profile"      class="quick-link-card"><div class="quick-link-icon">👤</div><span>Perfil</span></a>
          ${userData && userData.role === 'admin'
            ? '<a href="#admin" class="quick-link-card"><div class="quick-link-icon">🔧</div><span>Administração</span></a>'
            : ''}
        </div>

        ${subStatus !== 'active' ? `
          <div class="info-box mt-3">
            ℹ️ Você ainda não possui uma assinatura ativa.
            <a href="#subscription" style="margin-left:.5rem;font-weight:700">Assine agora →</a>
          </div>` : ''}
      `);
    } catch (err) {
      UI.showAlert('Erro ao carregar painel: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 5 – PROFILE
   =================================================================== */
async function renderProfile() {
  Guards.requireAuth(async user => {
    UI.showLoading(true);
    try {
      const userData = await Firestore.getUser(user.uid);

      UI.renderTemplate(`
        <div class="page-header">
          <h1>👤 Meu Perfil</h1>
          <p>Gerencie suas informações pessoais</p>
        </div>

        <div class="card">
          <div class="card-header">
            <span class="card-title">Informações Pessoais</span>
            ${userData ? classBadge(userData.playerClass) : ''}
          </div>
          <form id="profileForm">
            <div class="form-row">
              <div class="form-group">
                <label for="profName">Nome Completo</label>
                <input type="text" id="profName" class="form-control" value="${UI.escapeHtml(userData ? userData.name : '')}" required />
              </div>
              <div class="form-group">
                <label for="profEmail">E-mail</label>
                <input type="email" id="profEmail" class="form-control" value="${UI.escapeHtml(user.email)}" disabled />
                <p class="form-hint">O e-mail não pode ser alterado aqui.</p>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="profPhone">Telefone</label>
                <input type="tel" id="profPhone" class="form-control" value="${UI.escapeHtml(userData ? userData.phone : '')}" />
              </div>
              <div class="form-group">
                <label for="profCpf">CPF</label>
                <input type="text" id="profCpf" class="form-control" value="${UI.escapeHtml(userData ? userData.cpf : '')}" maxlength="14" />
              </div>
            </div>
            <div class="form-group">
              <label for="profClass">Classe</label>
              <select id="profClass" class="form-control">
                <option value="D" ${userData && userData.playerClass === 'D' ? 'selected' : ''}>D – Iniciante</option>
                <option value="C" ${userData && userData.playerClass === 'C' ? 'selected' : ''}>C – Intermediário</option>
                <option value="B" ${userData && userData.playerClass === 'B' ? 'selected' : ''}>B – Avançado</option>
                <option value="A" ${userData && userData.playerClass === 'A' ? 'selected' : ''}>A – Elite</option>
              </select>
              <p class="form-hint">Sua classe só pode ser alterada por um avaliador.</p>
            </div>
            <button type="submit" class="btn btn-primary">Salvar Alterações</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header"><span class="card-title">Informações da Conta</span></div>
          <p><strong>UID:</strong> <code>${UI.escapeHtml(user.uid)}</code></p>
          <p class="mt-1"><strong>Membro desde:</strong> ${UI.formatDate(userData ? userData.createdAt : null)}</p>
        </div>
      `);

      document.getElementById('profileForm').addEventListener('submit', async e => {
        e.preventDefault();
        const name  = document.getElementById('profName').value.trim();
        const phone = document.getElementById('profPhone').value.trim();
        const cpf   = document.getElementById('profCpf').value.trim();

        if (!name) { UI.showAlert('O nome é obrigatório.', 'error'); return; }

        UI.showLoading(true);
        try {
          await Auth.updateUserProfile(user.uid, { name, phone, cpf });
          UI.showAlert('Perfil atualizado com sucesso!', 'success');
        } catch (err) {
          UI.showAlert('Erro ao atualizar perfil: ' + err.message, 'error');
        } finally {
          UI.showLoading(false);
        }
      });
    } catch (err) {
      UI.showAlert('Erro ao carregar perfil: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 6 – SUBSCRIPTION
   =================================================================== */
async function renderSubscription() {
  Guards.requireAuth(async user => {
    Payments.checkPaymentReturn();
    UI.showLoading(true);
    try {
      const sub = await Firestore.getSubscription(user.uid);
      const isActive = sub && sub.status === 'active';

      UI.renderTemplate(`
        <div class="page-header">
          <h1>💳 Assinatura</h1>
          <p>Gerencie seu plano de acesso ao Master Ranking</p>
        </div>

        ${isActive ? `
          <div class="card" style="border-left:4px solid var(--success)">
            <div class="card-header">
              <span class="card-title">Assinatura Ativa</span>
              <span class="badge badge-success">✅ Ativa</span>
            </div>
            <p><strong>Plano:</strong> ${UI.escapeHtml(sub.plan === 'annual' ? 'Anual' : 'Mensal')}</p>
            <p class="mt-1"><strong>Válida até:</strong> ${UI.formatDate(sub.expiresAt)}</p>
            <p class="mt-1"><strong>Renovação automática:</strong> Não</p>
          </div>` : `
          <div class="info-box">
            ℹ️ Você não possui uma assinatura ativa. Escolha um plano abaixo para ter acesso completo.
          </div>`}

        <h2 class="section-title">Planos Disponíveis</h2>
        <div class="plans-grid">
          <div class="plan-card">
            <div class="plan-name">🗓️ Mensal</div>
            <div class="plan-price"><sup>R$</sup>49<small>,90 / mês</small></div>
            <ul class="plan-features">
              <li>Acesso a todas as funcionalidades</li>
              <li>Agendamento de partidas</li>
              <li>Inscrição em temporadas</li>
              <li>Solicitar nivelamento</li>
              <li>Suporte por e-mail</li>
            </ul>
            <button onclick="handleSubscribePlan('monthly')" class="btn btn-secondary btn-full">
              ${isActive && sub.plan === 'monthly' ? '✅ Plano Atual' : 'Assinar Mensal'}
            </button>
          </div>

          <div class="plan-card featured">
            <div class="plan-badge">🏆 Melhor Custo-Benefício</div>
            <div class="plan-name">📅 Anual</div>
            <div class="plan-price"><sup>R$</sup>499<small>,00 / ano</small></div>
            <ul class="plan-features">
              <li>Tudo do plano mensal</li>
              <li>Economia de R$99,80/ano</li>
              <li>Prioridade em nivelamentos</li>
              <li>Acesso a eventos exclusivos</li>
              <li>Suporte prioritário</li>
            </ul>
            <button onclick="handleSubscribePlan('annual')" class="btn btn-primary btn-full">
              ${isActive && sub.plan === 'annual' ? '✅ Plano Atual' : 'Assinar Anual'}
            </button>
          </div>
        </div>

        <div class="card" style="background:var(--gray-100)">
          <p style="font-size:.85rem;color:var(--gray-600)">
            🔒 Pagamentos processados com segurança via PagSeguro. Ao clicar em "Assinar" você será redirecionado para o ambiente seguro de pagamento. Após a confirmação, seu acesso é liberado automaticamente.
          </p>
        </div>
      `);

      // Expose handler to DOM
      window.handleSubscribePlan = async plan => {
        await Payments.redirectToPayment(plan, user);
      };
    } catch (err) {
      UI.showAlert('Erro ao carregar assinatura: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 7 – LEVELING REQUEST
   =================================================================== */
function renderLevelingRequest() {
  Guards.requireAuth(user => {
    Guards.requireSubscription(async (authUser, sub) => {
      UI.showLoading(true);
      try {
        const userData = await Firestore.getUser(user.uid);

        UI.renderTemplate(`
          <div class="page-header">
            <h1>⭐ Solicitar Nivelamento</h1>
            <p>Peça uma avaliação para mudar de classe</p>
          </div>
          <div class="card">
            <div class="card-header">
              <span class="card-title">Nova Solicitação</span>
              ${userData ? classBadge(userData.playerClass) : ''}
            </div>
            <div class="info-box">
              ℹ️ Uma avaliação de nivelamento é realizada por um instrutor certificado. Após a aprovação, você pode ser reclassificado para uma classe superior ou inferior.
            </div>
            <form id="levelingReqForm">
              <div class="form-group">
                <label for="lvlCurrentClass">Classe Atual</label>
                <input type="text" class="form-control" value="${UI.escapeHtml(userData ? `Classe ${userData.playerClass}` : '')}" disabled />
              </div>
              <div class="form-group">
                <label for="lvlDesiredClass">Classe Desejada *</label>
                <select id="lvlDesiredClass" class="form-control" required>
                  <option value="">Selecione…</option>
                  <option value="D">D – Iniciante</option>
                  <option value="C">C – Intermediário</option>
                  <option value="B">B – Avançado</option>
                  <option value="A">A – Elite</option>
                </select>
              </div>
              <div class="form-group">
                <label for="lvlMessage">Mensagem / Justificativa</label>
                <textarea id="lvlMessage" class="form-control" placeholder="Descreva sua experiência e motivo do pedido…" rows="4"></textarea>
              </div>
              <div style="display:flex;gap:.75rem;flex-wrap:wrap">
                <button type="submit" class="btn btn-primary">Enviar Solicitação</button>
                <a href="#leveling-slots" class="btn btn-secondary">Ver Horários Disponíveis</a>
              </div>
            </form>
          </div>
        `);

        document.getElementById('levelingReqForm').addEventListener('submit', async e => {
          e.preventDefault();
          const desiredClass = document.getElementById('lvlDesiredClass').value;
          const message      = document.getElementById('lvlMessage').value.trim();

          if (!desiredClass) { UI.showAlert('Selecione a classe desejada.', 'error'); return; }

          UI.showLoading(true);
          try {
            await Firestore.createLevelingSession({
              uid:          user.uid,
              currentClass: userData ? userData.playerClass : '',
              desiredClass,
              message
            });
            UI.showAlert('Solicitação enviada com sucesso! Aguarde o contato do avaliador.', 'success');
            window.location.hash = '#dashboard';
          } catch (err) {
            UI.showAlert('Erro ao enviar solicitação: ' + err.message, 'error');
          } finally {
            UI.showLoading(false);
          }
        });
      } catch (err) {
        UI.showAlert('Erro ao carregar página: ' + err.message, 'error');
      } finally {
        UI.showLoading(false);
      }
    });
  });
}

/* ===================================================================
   PAGE 8 – LEVELING SLOTS
   =================================================================== */
async function renderLevelingSlots() {
  Guards.requireAuth(async user => {
    UI.showLoading(true);
    try {
      const slots = await Firestore.getLevelingSlots();

      const rows = slots.length
        ? slots.map(s => `
          <tr>
            <td>${UI.formatDate(s.date)}</td>
            <td>${UI.escapeHtml(s.time || '—')}</td>
            <td>${UI.escapeHtml(s.location || '—')}</td>
            <td>${s.maxSpots || 1}</td>
            <td>${(s.maxSpots || 1) - (s.bookedCount || 0)}</td>
            <td>
              ${(s.bookedCount || 0) >= (s.maxSpots || 1)
                ? '<span class="badge badge-danger">Esgotado</span>'
                : `<button class="btn btn-primary btn-sm" onclick="bookSlot('${UI.escapeHtml(s.id)}')">Reservar</button>`}
            </td>
          </tr>`).join('')
        : '<tr><td colspan="6" class="table-empty">Nenhum horário disponível no momento.</td></tr>';

      UI.renderTemplate(`
        <div class="page-header">
          <h1>⏰ Horários de Nivelamento</h1>
          <p>Escolha um horário disponível para sua avaliação</p>
        </div>
        <div class="card">
          <a href="#leveling-request" class="btn btn-secondary mb-2" style="margin-bottom:1rem">← Solicitar Nivelamento</a>
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Data</th><th>Hora</th><th>Local</th>
                  <th>Vagas Total</th><th>Vagas Livres</th><th>Ação</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `);

      window.bookSlot = async slotId => {
        if (!confirm('Confirma a reserva deste horário?')) return;
        UI.showLoading(true);
        try {
          await Firestore.bookLevelingSlot(user.uid, slotId);
          UI.showAlert('Horário reservado com sucesso!', 'success');
          renderLevelingSlots();
        } catch (err) {
          UI.showAlert(err.message, 'error');
        } finally {
          UI.showLoading(false);
        }
      };
    } catch (err) {
      UI.showAlert('Erro ao carregar horários: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 9 – SEASON ENROLLMENT
   =================================================================== */
async function renderSeasonEnrollment() {
  Guards.requireAuth(user => {
    Guards.requireSubscription(async (authUser, sub) => {
      UI.showLoading(true);
      try {
        const [seasons, myEnrollments] = await Promise.all([
          Firestore.getSeasons(),
          Firestore.getMyEnrollments(user.uid)
        ]);

        const enrolledSeasonIds = new Set(myEnrollments.map(e => e.seasonId));

        const seasonCards = seasons.length
          ? seasons.map(s => {
              const enrolled = enrolledSeasonIds.has(s.id);
              const myEnroll = myEnrollments.find(e => e.seasonId === s.id);
              return `
                <div class="card" style="border-left:4px solid var(--primary)">
                  <div class="card-header">
                    <span class="card-title">${UI.escapeHtml(s.name || `Temporada ${s.year}`)}</span>
                    ${enrolled ? statusBadge(myEnroll.status) : '<span class="badge badge-secondary">Não inscrito</span>'}
                  </div>
                  <p><strong>Ano:</strong> ${UI.escapeHtml(String(s.year))}</p>
                  <p class="mt-1"><strong>Período:</strong> ${UI.formatDate(s.startDate)} → ${UI.formatDate(s.endDate)}</p>
                  ${s.description ? `<p class="mt-1">${UI.escapeHtml(s.description)}</p>` : ''}
                  <div class="mt-2">
                    ${enrolled
                      ? `<span class="btn btn-secondary" style="cursor:default;opacity:.7">Inscrito</span>`
                      : `<button class="btn btn-primary" onclick="enrollSeason('${UI.escapeHtml(s.id)}', '${UI.escapeHtml(String(s.year))}')">Inscrever-me</button>`}
                  </div>
                </div>`;
            }).join('')
          : '<div class="empty-state"><div class="empty-state-icon">📋</div><h3>Nenhuma temporada disponível</h3><p>Aguarde a abertura de uma nova temporada.</p></div>';

        UI.renderTemplate(`
          <div class="page-header">
            <h1>📋 Inscrição em Temporadas</h1>
            <p>Inscreva-se nas temporadas ativas e compita pelo título</p>
          </div>
          ${seasonCards}
        `);

        window.enrollSeason = async (seasonId, year) => {
          const userData = await Firestore.getUser(user.uid);
          if (!confirm(`Confirma inscrição na temporada ${year}?`)) return;
          UI.showLoading(true);
          try {
            await Firestore.enrollInSeason(user.uid, {
              seasonId,
              year:        parseInt(year, 10),
              playerClass: userData ? userData.playerClass : 'D'
            });
            UI.showAlert('Inscrição realizada com sucesso!', 'success');
            renderSeasonEnrollment();
          } catch (err) {
            UI.showAlert('Erro na inscrição: ' + err.message, 'error');
          } finally {
            UI.showLoading(false);
          }
        };
      } catch (err) {
        UI.showAlert('Erro ao carregar temporadas: ' + err.message, 'error');
      } finally {
        UI.showLoading(false);
      }
    });
  });
}

/* ===================================================================
   PAGE 10 – SCHEDULE MATCH
   =================================================================== */
async function renderScheduleMatch() {
  Guards.requireAuth(user => {
    Guards.requireSubscription(async (authUser, sub) => {
      UI.showLoading(true);
      try {
        const [allUsers, myDoc] = await Promise.all([
          Firestore.getAllUsers(),
          Firestore.getUser(user.uid)
        ]);
        const opponents = allUsers.filter(u => u.id !== user.uid && u.active !== false);

        const opponentOptions = opponents.length
          ? opponents.map(u => `<option value="${UI.escapeHtml(u.id)}">${UI.escapeHtml(u.name)} – Classe ${UI.escapeHtml(u.playerClass)}</option>`).join('')
          : '<option value="" disabled>Nenhum oponente disponível</option>';

        UI.renderTemplate(`
          <div class="page-header">
            <h1>📅 Agendar Partida</h1>
            <p>Desafie um oponente para uma partida oficial</p>
          </div>
          <div class="card">
            <form id="scheduleForm">
              <div class="form-group">
                <label for="schedOpponent">Oponente *</label>
                <select id="schedOpponent" class="form-control" required>
                  <option value="">Selecione um oponente…</option>
                  ${opponentOptions}
                </select>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="schedDate">Data *</label>
                  <input type="date" id="schedDate" class="form-control" required />
                </div>
                <div class="form-group">
                  <label for="schedTime">Hora *</label>
                  <input type="time" id="schedTime" class="form-control" required />
                </div>
              </div>
              <div class="form-group">
                <label for="schedLocation">Local *</label>
                <input type="text" id="schedLocation" class="form-control" placeholder="Ex: Quadra Central, Clube Atlético" required />
              </div>
              <div class="form-group">
                <label for="schedNotes">Observações</label>
                <textarea id="schedNotes" class="form-control" placeholder="Informações adicionais…" rows="3"></textarea>
              </div>
              <div style="display:flex;gap:.75rem">
                <button type="submit" class="btn btn-primary">Enviar Convite</button>
                <a href="#my-matches" class="btn btn-secondary">Cancelar</a>
              </div>
            </form>
          </div>
        `);

        // Set minimum date to today
        document.getElementById('schedDate').min = new Date().toISOString().split('T')[0];

        document.getElementById('scheduleForm').addEventListener('submit', async e => {
          e.preventDefault();
          const opponentId = document.getElementById('schedOpponent').value;
          const date       = document.getElementById('schedDate').value;
          const time       = document.getElementById('schedTime').value;
          const location   = document.getElementById('schedLocation').value.trim();
          const notes      = document.getElementById('schedNotes').value.trim();

          if (!opponentId || !date || !time || !location) {
            UI.showAlert('Preencha todos os campos obrigatórios.', 'error'); return;
          }

          const opponent = opponents.find(u => u.id === opponentId);

          UI.showLoading(true);
          try {
            await Firestore.scheduleMatch({
              player1Id:   user.uid,
              player1Name: myDoc ? myDoc.name : user.email,
              player2Id:   opponentId,
              player2Name: opponent ? opponent.name : opponentId,
              date,
              time,
              location,
              notes
            });
            UI.showAlert('Convite enviado! Aguarde a confirmação do oponente.', 'success');
            window.location.hash = '#my-matches';
          } catch (err) {
            UI.showAlert('Erro ao agendar partida: ' + err.message, 'error');
          } finally {
            UI.showLoading(false);
          }
        });
      } catch (err) {
        UI.showAlert('Erro ao carregar página: ' + err.message, 'error');
      } finally {
        UI.showLoading(false);
      }
    });
  });
}

/* ===================================================================
   PAGE 11 – MY MATCHES
   =================================================================== */
async function renderMyMatches() {
  Guards.requireAuth(async user => {
    UI.showLoading(true);
    try {
      const matches = await Firestore.getMyMatches(user.uid);

      const rows = matches.length
        ? matches.map(m => {
            const isP1     = m.player1Id === user.uid;
            const opponent = isP1 ? UI.escapeHtml(m.player2Name || m.player2Id) : UI.escapeHtml(m.player1Name || m.player1Id);
            const role     = isP1 ? 'Desafiante' : 'Desafiado';

            let actions = '';
            if (m.status === 'pending' && !isP1) {
              actions = `<button class="btn btn-primary btn-sm" onclick="confirmMyMatch('${UI.escapeHtml(m.id)}')">Confirmar</button>`;
            } else if (m.status === 'confirmed') {
              actions = `<a href="#submit-result?matchId=${UI.escapeHtml(m.id)}" class="btn btn-accent btn-sm">Enviar Resultado</a>`;
            }

            return `
              <tr>
                <td>${opponent}</td>
                <td><small>${role}</small></td>
                <td>${UI.escapeHtml(m.date || '—')} ${UI.escapeHtml(m.time || '')}</td>
                <td>${UI.escapeHtml(m.location || '—')}</td>
                <td>${statusBadge(m.status)}</td>
                <td>${actions}</td>
              </tr>`;
          }).join('')
        : '<tr><td colspan="6" class="table-empty">Nenhuma partida encontrada. <a href="#schedule">Agendar agora</a></td></tr>';

      UI.renderTemplate(`
        <div class="page-header">
          <h1>🎾 Meus Jogos</h1>
          <p>Histórico e partidas pendentes</p>
        </div>
        <div style="margin-bottom:1rem;display:flex;gap:.75rem;flex-wrap:wrap">
          <a href="#schedule" class="btn btn-primary">+ Agendar Partida</a>
          <a href="#submit-result" class="btn btn-secondary">Enviar Resultado</a>
        </div>
        <div class="card">
          <div class="table-responsive">
            <table>
              <thead>
                <tr><th>Oponente</th><th>Papel</th><th>Data/Hora</th><th>Local</th><th>Status</th><th>Ação</th></tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `);

      window.confirmMyMatch = async matchId => {
        if (!confirm('Confirmar esta partida?')) return;
        UI.showLoading(true);
        try {
          await Firestore.confirmMatch(matchId);
          UI.showAlert('Partida confirmada!', 'success');
          renderMyMatches();
        } catch (err) {
          UI.showAlert('Erro ao confirmar partida: ' + err.message, 'error');
        } finally {
          UI.showLoading(false);
        }
      };
    } catch (err) {
      UI.showAlert('Erro ao carregar partidas: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 12 – SUBMIT RESULT
   =================================================================== */
async function renderSubmitResult() {
  Guards.requireAuth(async user => {
    UI.showLoading(true);
    try {
      // Pre-select matchId from URL hash params
      const hashParts  = window.location.hash.split('?');
      const hashParams = new URLSearchParams(hashParts[1] || '');
      const preMatchId = hashParams.get('matchId') || '';

      const matches = (await Firestore.getMyMatches(user.uid))
        .filter(m => m.status === 'confirmed');

      const matchOptions = matches.length
        ? matches.map(m => {
            const isP1  = m.player1Id === user.uid;
            const opp   = isP1 ? (m.player2Name || m.player2Id) : (m.player1Name || m.player1Id);
            return `<option value="${UI.escapeHtml(m.id)}" ${m.id === preMatchId ? 'selected' : ''}>${UI.escapeHtml(opp)} – ${UI.escapeHtml(m.date || '?')}</option>`;
          }).join('')
        : '<option value="" disabled>Nenhuma partida confirmada</option>';

      UI.renderTemplate(`
        <div class="page-header">
          <h1>📝 Enviar Resultado</h1>
          <p>Registre o placar da partida finalizada</p>
        </div>
        <div class="card">
          ${!matches.length ? `
            <div class="empty-state">
              <div class="empty-state-icon">🎾</div>
              <h3>Nenhuma partida aguardando resultado</h3>
              <p>Confirme uma partida agendada antes de enviar o resultado.</p>
              <a href="#my-matches" class="btn btn-primary mt-2">Ver Meus Jogos</a>
            </div>` : `
            <form id="resultForm">
              <div class="form-group">
                <label for="resSel">Partida *</label>
                <select id="resSel" class="form-control" required>
                  <option value="">Selecione a partida…</option>
                  ${matchOptions}
                </select>
              </div>

              <h3 style="margin:1rem 0 .5rem;font-size:1rem;color:var(--dark)">Placar dos Sets</h3>
              <div class="form-row">
                <div class="form-group">
                  <label>Set 1 – Seus Pontos *</label>
                  <input type="number" id="set1me"  class="form-control" min="0" max="99" placeholder="Ex: 11" required />
                </div>
                <div class="form-group">
                  <label>Set 1 – Pontos Oponente *</label>
                  <input type="number" id="set1opp" class="form-control" min="0" max="99" placeholder="Ex: 9" required />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Set 2 – Seus Pontos *</label>
                  <input type="number" id="set2me"  class="form-control" min="0" max="99" placeholder="Ex: 11" required />
                </div>
                <div class="form-group">
                  <label>Set 2 – Pontos Oponente *</label>
                  <input type="number" id="set2opp" class="form-control" min="0" max="99" placeholder="Ex: 8" required />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Set 3 – Seus Pontos <small>(opcional)</small></label>
                  <input type="number" id="set3me"  class="form-control" min="0" max="99" placeholder="—" />
                </div>
                <div class="form-group">
                  <label>Set 3 – Pontos Oponente <small>(opcional)</small></label>
                  <input type="number" id="set3opp" class="form-control" min="0" max="99" placeholder="—" />
                </div>
              </div>

              <div class="form-group">
                <label for="resNotes">Observações</label>
                <textarea id="resNotes" class="form-control" rows="3" placeholder="Comentários adicionais…"></textarea>
              </div>

              <div style="display:flex;gap:.75rem">
                <button type="submit" class="btn btn-primary">Enviar Resultado</button>
                <a href="#my-matches" class="btn btn-secondary">Cancelar</a>
              </div>
            </form>`}
        </div>
      `);

      if (!matches.length) return;

      document.getElementById('resultForm').addEventListener('submit', async e => {
        e.preventDefault();
        const matchId = document.getElementById('resSel').value;
        const s1me    = parseInt(document.getElementById('set1me').value, 10);
        const s1opp   = parseInt(document.getElementById('set1opp').value, 10);
        const s2me    = parseInt(document.getElementById('set2me').value, 10);
        const s2opp   = parseInt(document.getElementById('set2opp').value, 10);
        const s3me    = document.getElementById('set3me').value;
        const s3opp   = document.getElementById('set3opp').value;
        const notes   = document.getElementById('resNotes').value.trim();

        if (!matchId) { UI.showAlert('Selecione a partida.', 'error'); return; }
        if (isNaN(s1me) || isNaN(s1opp) || isNaN(s2me) || isNaN(s2opp)) {
          UI.showAlert('Preencha o placar dos sets 1 e 2.', 'error'); return;
        }

        const match   = matches.find(m => m.id === matchId);
        const isP1    = match && match.player1Id === user.uid;
        const myWins  = (s1me > s1opp ? 1 : 0) + (s2me > s2opp ? 1 : 0) + (s3me && s3opp ? (parseInt(s3me,10) > parseInt(s3opp,10) ? 1 : 0) : 0);
        const oppWins = (s1opp > s1me ? 1 : 0) + (s2opp > s2me ? 1 : 0) + (s3me && s3opp ? (parseInt(s3opp,10) > parseInt(s3me,10) ? 1 : 0) : 0);

        const winnerId = myWins > oppWins
          ? user.uid
          : (match ? (isP1 ? match.player2Id : match.player1Id) : null);

        const sets = [
          { me: s1me, opp: s1opp },
          { me: s2me, opp: s2opp }
        ];
        if (s3me !== '' && s3opp !== '') {
          sets.push({ me: parseInt(s3me,10), opp: parseInt(s3opp,10) });
        }

        UI.showLoading(true);
        try {
          await Firestore.submitResult({ matchId, submittedBy: user.uid, sets, winnerId, notes });
          UI.showAlert('Resultado enviado! Aguardando aprovação do administrador.', 'success');
          window.location.hash = '#my-matches';
        } catch (err) {
          UI.showAlert('Erro ao enviar resultado: ' + err.message, 'error');
        } finally {
          UI.showLoading(false);
        }
      });
    } catch (err) {
      UI.showAlert('Erro ao carregar página: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   PAGE 13 – STANDINGS
   =================================================================== */
async function renderStandings() {
  UI.showLoading(true);
  try {
    const year    = new Date().getFullYear();
    const classes = ['A', 'B', 'C', 'D'];

    // Load all classes in parallel
    const results = await Promise.all(classes.map(cls => Firestore.getStandings(year, cls)));

    const tabBtns = classes.map((cls, i) =>
      `<button class="tab-btn ${i === 0 ? 'active' : ''}" data-tab="standings-${cls}">Classe ${cls}</button>`
    ).join('');

    const tabPanels = classes.map((cls, i) => {
      const standings = results[i];
      const rows = standings.length
        ? standings.map((s, idx) => {
            const pos  = idx + 1;
            const posClass = pos === 1 ? 'gold' : pos === 2 ? 'silver' : pos === 3 ? 'bronze' : '';
            const wr = s.played > 0 ? Math.round(s.wins / s.played * 100) : 0;
            return `
              <tr>
                <td><span class="standings-position ${posClass}">${pos}°</span></td>
                <td>${UI.escapeHtml(s.playerName || s.uid || '—')}</td>
                <td>${s.wins   || 0}</td>
                <td>${s.losses || 0}</td>
                <td><strong>${s.points || 0}</strong></td>
                <td>${wr}%</td>
              </tr>`;
          }).join('')
        : '<tr><td colspan="6" class="table-empty">Nenhum dado para esta classe ainda.</td></tr>';

      return `
        <div class="tab-panel ${i === 0 ? 'active' : ''}" id="standings-${cls}">
          <div class="table-responsive">
            <table>
              <thead>
                <tr><th>#</th><th>Jogador</th><th>Vitórias</th><th>Derrotas</th><th>Pontos</th><th>Aproveit.</th></tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>`;
    }).join('');

    UI.renderTemplate(`
      <div class="page-header">
        <h1>🏆 Classificação ${year}</h1>
        <p>Ranking oficial do Master Ranking por classe</p>
      </div>
      <div class="card">
        <div class="tabs" id="standingsTabs">
          <div class="tab-list">${tabBtns}</div>
          ${tabPanels}
        </div>
      </div>
    `);

    UI.initTabs(document.getElementById('standingsTabs'));
  } catch (err) {
    UI.showAlert('Erro ao carregar classificação: ' + err.message, 'error');
  } finally {
    UI.showLoading(false);
  }
}

/* ===================================================================
   PAGE 14 – REGULATIONS
   =================================================================== */
function renderRegulations() {
  UI.renderTemplate(`
    <div class="page-header">
      <h1>📖 Regulamento</h1>
      <p>Regras e normas do torneio Master Ranking de Pickleball</p>
    </div>

    <div class="accordion" id="regAccordion">

      <div class="accordion-item">
        <button class="accordion-header">
          🎯 Regras Gerais <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li>O torneio é aberto a jogadores de todas as classes (A, B, C e D).</li>
            <li>Todos os participantes devem possuir assinatura ativa para disputar partidas oficiais.</li>
            <li>O fair play é obrigatório. Condutas antidesportivas resultam em desclassificação.</li>
            <li>Partidas devem ser agendadas e confirmadas pela plataforma antes de serem realizadas.</li>
            <li>Os resultados devem ser submetidos em até 24 horas após a partida.</li>
            <li>A organização reserva o direito de revisar ou anular resultados suspeitos.</li>
          </ul>
        </div>
      </div>

      <div class="accordion-item">
        <button class="accordion-header">
          🎾 Formato das Partidas <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li>As partidas são disputadas em melhor de 3 sets (Bo3).</li>
            <li>Cada set é disputado até 11 pontos com diferença mínima de 2 pontos.</li>
            <li>Em caso de empate em sets (1x1), o terceiro set é decidido até 11 pontos.</li>
            <li>Os jogadores são responsáveis por providenciar a quadra e os equipamentos.</li>
            <li>A bola oficial do torneio é a Franklin X-40 ou similar aprovada pela USAPA.</li>
          </ul>
        </div>
      </div>

      <div class="accordion-item">
        <button class="accordion-header">
          📊 Sistema de Pontuação <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li><strong>Vitória por 2×0:</strong> 3 pontos no ranking.</li>
            <li><strong>Vitória por 2×1:</strong> 2 pontos no ranking.</li>
            <li><strong>Derrota por 1×2:</strong> 1 ponto no ranking (participação).</li>
            <li><strong>W.O. / Não comparecimento:</strong> 0 pontos, derrota registrada.</li>
            <li>Em caso de empate em pontos, o critério de desempate é: saldo de sets, depois saldo de pontos, depois confronto direto.</li>
          </ul>
        </div>
      </div>

      <div class="accordion-item">
        <button class="accordion-header">
          ⭐ Nivelamento e Reclassificação <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li>Qualquer jogador pode solicitar uma avaliação de nivelamento a qualquer momento.</li>
            <li>A avaliação é realizada por um instrutor certificado em horário agendado.</li>
            <li>A reclassificação pode ser para cima ou para baixo, conforme o desempenho avaliado.</li>
            <li>Jogadores que vencerem mais de 80% das partidas em sua classe serão automaticamente convocados para avaliação.</li>
            <li>A reclassificação entra em vigor na temporada seguinte ao da avaliação.</li>
          </ul>
        </div>
      </div>

      <div class="accordion-item">
        <button class="accordion-header">
          💳 Assinaturas e Pagamentos <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li>A assinatura mensal custa R$49,90/mês e a anual R$499,00/ano.</li>
            <li>Pagamentos são processados via PagSeguro com boleto, cartão ou PIX.</li>
            <li>A assinatura não é renovada automaticamente – o jogador deve renovar manualmente.</li>
            <li>Não há reembolso após o início do período de assinatura.</li>
            <li>Jogadores sem assinatura ativa podem visualizar a classificação e regulamento, mas não participar de partidas oficiais.</li>
          </ul>
        </div>
      </div>

      <div class="accordion-item">
        <button class="accordion-header">
          🏅 Temporadas <i class="accordion-icon">▼</i>
        </button>
        <div class="accordion-body">
          <ul>
            <li>Cada temporada tem duração de aproximadamente 3 meses.</li>
            <li>As inscrições ficam abertas durante os primeiros 15 dias de cada temporada.</li>
            <li>Ao final da temporada, os três primeiros colocados de cada classe recebem troféu e certificado.</li>
            <li>O campeão de cada classe recebe convite para participar do Torneio Master Open.</li>
            <li>Os resultados históricos ficam disponíveis para consulta na plataforma.</li>
          </ul>
        </div>
      </div>

    </div>

    <div class="card" style="background:var(--gray-100);margin-top:1.5rem">
      <p style="font-size:.85rem;color:var(--gray-600)">
        Regulamento sujeito a alterações. Última atualização: Janeiro 2025.
        Em caso de dúvidas, entre em contato: <strong>contato@masterranking.com.br</strong>
      </p>
    </div>
  `);

  UI.initAccordion(document.getElementById('regAccordion'));
}

/* ===================================================================
   PAGE 15 – ADMIN DASHBOARD
   =================================================================== */
async function renderAdminDashboard() {
  Guards.requireAdmin(async (user, adminDoc) => {
    UI.showLoading(true);
    try {
      const [allUsers, allPayments, pendingResults, settings] = await Promise.all([
        Firestore.getAllUsers(),
        Firestore.getAllPayments(),
        Firestore.getPendingResults(),
        Firestore.getAdminSettings()
      ]);

      const usersRows = allUsers.map(u => `
        <tr>
          <td>${UI.escapeHtml(u.name || '—')}</td>
          <td>${UI.escapeHtml(u.email || '—')}</td>
          <td>${classBadge(u.playerClass)}</td>
          <td>${statusBadge(u.active !== false ? 'active' : 'inactive')}</td>
          <td><span class="badge badge-secondary">${UI.escapeHtml(u.role || 'player')}</span></td>
          <td>
            <button class="btn btn-sm ${u.active !== false ? 'btn-danger' : 'btn-primary'}"
              onclick="adminToggleUser('${UI.escapeHtml(u.id)}', ${u.active !== false})">
              ${u.active !== false ? 'Desativar' : 'Ativar'}
            </button>
          </td>
        </tr>`).join('') || '<tr><td colspan="6" class="table-empty">Nenhum usuário.</td></tr>';

      const paymentsRows = allPayments.map(p => `
        <tr>
          <td>${UI.escapeHtml(p.email || '—')}</td>
          <td>${UI.escapeHtml(p.plan === 'annual' ? 'Anual' : 'Mensal')}</td>
          <td>${UI.formatCurrency(p.amount)}</td>
          <td>${statusBadge(p.status)}</td>
          <td>${UI.formatDate(p.createdAt)}</td>
          <td>
            ${p.status === 'pending' ? `
              <button class="btn btn-primary btn-sm" onclick="adminApprovePayment('${UI.escapeHtml(p.id)}', '${UI.escapeHtml(p.uid)}', '${UI.escapeHtml(p.plan)}')">Aprovar</button>
              <button class="btn btn-danger btn-sm" onclick="adminRejectPayment('${UI.escapeHtml(p.id)}')">Rejeitar</button>
            ` : '—'}
          </td>
        </tr>`).join('') || '<tr><td colspan="6" class="table-empty">Nenhum pagamento.</td></tr>';

      const resultsRows = pendingResults.map(r => `
        <tr>
          <td>${UI.escapeHtml(r.matchId || '—')}</td>
          <td>${UI.escapeHtml(r.submittedBy || '—')}</td>
          <td>${r.sets ? r.sets.map(s => `${s.me}-${s.opp}`).join(', ') : '—'}</td>
          <td>${statusBadge(r.status)}</td>
          <td>
            <button class="btn btn-primary btn-sm" onclick="adminApproveResult('${UI.escapeHtml(r.id)}', '${UI.escapeHtml(r.matchId)}', '${UI.escapeHtml(r.winnerId || '')}')">Aprovar</button>
            <button class="btn btn-danger btn-sm"  onclick="adminRejectResult('${UI.escapeHtml(r.id)}', '${UI.escapeHtml(r.matchId)}')">Rejeitar</button>
          </td>
        </tr>`).join('') || '<tr><td colspan="5" class="table-empty">Nenhum resultado pendente.</td></tr>';

      UI.renderTemplate(`
        <div class="page-header">
          <h1>🔧 Painel Administrativo</h1>
          <p>Gerencie usuários, pagamentos e resultados</p>
        </div>

        <div id="adminTabs">
          <div class="tab-list">
            <button class="tab-btn" data-tab="tab-users">👥 Usuários (${allUsers.length})</button>
            <button class="tab-btn" data-tab="tab-payments">💳 Pagamentos (${allPayments.length})</button>
            <button class="tab-btn" data-tab="tab-results">📝 Resultados (${pendingResults.length})</button>
            <button class="tab-btn" data-tab="tab-settings">⚙️ Configurações</button>
          </div>

          <!-- Users Tab -->
          <div class="tab-panel" id="tab-users">
            <div class="card">
              <div class="table-responsive">
                <table>
                  <thead><tr><th>Nome</th><th>E-mail</th><th>Classe</th><th>Status</th><th>Papel</th><th>Ação</th></tr></thead>
                  <tbody>${usersRows}</tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Payments Tab -->
          <div class="tab-panel" id="tab-payments">
            <div class="card">
              <div class="table-responsive">
                <table>
                  <thead><tr><th>E-mail</th><th>Plano</th><th>Valor</th><th>Status</th><th>Data</th><th>Ação</th></tr></thead>
                  <tbody>${paymentsRows}</tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Results Tab -->
          <div class="tab-panel" id="tab-results">
            <div class="card">
              <div class="table-responsive">
                <table>
                  <thead><tr><th>Partida ID</th><th>Enviado por</th><th>Sets</th><th>Status</th><th>Ação</th></tr></thead>
                  <tbody>${resultsRows}</tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Settings Tab -->
          <div class="tab-panel" id="tab-settings">
            <div class="card">
              <h3 class="card-title mb-2">Configurações Gerais</h3>
              <form id="adminSettingsForm">
                <div class="form-group">
                  <label for="settPagseguroUrl">URL Base PagSeguro</label>
                  <input type="url" id="settPagseguroUrl" class="form-control"
                    value="${UI.escapeHtml(settings.pagseguroUrl || 'https://pagseguro.uol.com.br/checkout/v2/payment.html')}" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="settSeasonStart">Início Temporada Atual</label>
                    <input type="date" id="settSeasonStart" class="form-control"
                      value="${UI.escapeHtml(settings.seasonStart || '')}" />
                  </div>
                  <div class="form-group">
                    <label for="settSeasonEnd">Fim Temporada Atual</label>
                    <input type="date" id="settSeasonEnd" class="form-control"
                      value="${UI.escapeHtml(settings.seasonEnd || '')}" />
                  </div>
                </div>
                <div class="form-group">
                  <label for="settContactEmail">E-mail de Contato</label>
                  <input type="email" id="settContactEmail" class="form-control"
                    value="${UI.escapeHtml(settings.contactEmail || '')}" />
                </div>
                <button type="submit" class="btn btn-primary">Salvar Configurações</button>
              </form>
            </div>
          </div>
        </div>
      `);

      UI.initTabs(document.getElementById('adminTabs'));

      // Settings form
      document.getElementById('adminSettingsForm').addEventListener('submit', async e => {
        e.preventDefault();
        UI.showLoading(true);
        try {
          await Firestore.updateAdminSettings({
            pagseguroUrl:  document.getElementById('settPagseguroUrl').value.trim(),
            seasonStart:   document.getElementById('settSeasonStart').value,
            seasonEnd:     document.getElementById('settSeasonEnd').value,
            contactEmail:  document.getElementById('settContactEmail').value.trim()
          });
          UI.showAlert('Configurações salvas!', 'success');
        } catch (err) {
          UI.showAlert('Erro ao salvar: ' + err.message, 'error');
        } finally {
          UI.showLoading(false);
        }
      });

      // Admin actions
      window.adminToggleUser = async (uid, currentlyActive) => {
        if (!confirm(`${currentlyActive ? 'Desativar' : 'Ativar'} este usuário?`)) return;
        UI.showLoading(true);
        try {
          await Firestore.updateUser(uid, { active: !currentlyActive });
          UI.showAlert('Usuário atualizado!', 'success');
          renderAdminDashboard();
        } catch (err) { UI.showAlert(err.message, 'error'); } finally { UI.showLoading(false); }
      };

      window.adminApprovePayment = async (paymentId, uid, plan) => {
        if (!confirm('Aprovar este pagamento e ativar a assinatura?')) return;
        UI.showLoading(true);
        try {
          const months   = plan === 'annual' ? 12 : 1;
          const expires  = new Date();
          expires.setMonth(expires.getMonth() + months);
          await Promise.all([
            Firestore.updatePaymentStatus(paymentId, 'approved'),
            Firestore.createSubscription({ uid, plan, status: 'active', expiresAt: expires })
          ]);
          UI.showAlert('Pagamento aprovado e assinatura ativada!', 'success');
          renderAdminDashboard();
        } catch (err) { UI.showAlert(err.message, 'error'); } finally { UI.showLoading(false); }
      };

      window.adminRejectPayment = async paymentId => {
        if (!confirm('Rejeitar este pagamento?')) return;
        UI.showLoading(true);
        try {
          await Firestore.updatePaymentStatus(paymentId, 'rejected');
          UI.showAlert('Pagamento rejeitado.', 'warning');
          renderAdminDashboard();
        } catch (err) { UI.showAlert(err.message, 'error'); } finally { UI.showLoading(false); }
      };

      window.adminApproveResult = async (resultId, matchId, winnerId) => {
        if (!confirm('Aprovar este resultado?')) return;
        UI.showLoading(true);
        try {
          await Promise.all([
            db.collection('results').doc(resultId).update({ status: 'approved', approvedAt: firebase.firestore.FieldValue.serverTimestamp() }),
            Firestore.updateMatch(matchId, { status: 'completed', winnerId })
          ]);
          UI.showAlert('Resultado aprovado!', 'success');
          renderAdminDashboard();
        } catch (err) { UI.showAlert(err.message, 'error'); } finally { UI.showLoading(false); }
      };

      window.adminRejectResult = async (resultId, matchId) => {
        if (!confirm('Rejeitar este resultado?')) return;
        UI.showLoading(true);
        try {
          await Promise.all([
            db.collection('results').doc(resultId).update({ status: 'rejected' }),
            Firestore.updateMatch(matchId, { status: 'confirmed' })
          ]);
          UI.showAlert('Resultado rejeitado.', 'warning');
          renderAdminDashboard();
        } catch (err) { UI.showAlert(err.message, 'error'); } finally { UI.showLoading(false); }
      };

    } catch (err) {
      UI.showAlert('Erro ao carregar painel admin: ' + err.message, 'error');
    } finally {
      UI.showLoading(false);
    }
  });
}

/* ===================================================================
   404
   =================================================================== */
function render404() {
  UI.renderTemplate(`
    <div class="empty-state" style="padding:5rem 1rem">
      <div class="empty-state-icon">🔍</div>
      <h3>Página não encontrada</h3>
      <p>A rota <code>${UI.escapeHtml(window.location.hash)}</code> não existe.</p>
      <a href="#home" class="btn btn-primary mt-2">Ir para o Início</a>
    </div>
  `);
}

/* ===================================================================
   AUTH ERROR MESSAGES
   =================================================================== */
function friendlyAuthError(code) {
  const map = {
    'auth/user-not-found':       'Usuário não encontrado.',
    'auth/wrong-password':       'Senha incorreta.',
    'auth/email-already-in-use': 'E-mail já cadastrado.',
    'auth/invalid-email':        'E-mail inválido.',
    'auth/weak-password':        'Senha muito fraca (mínimo 6 caracteres).',
    'auth/too-many-requests':    'Muitas tentativas. Aguarde alguns minutos.',
    'auth/network-request-failed': 'Erro de rede. Verifique sua conexão.',
    'auth/invalid-credential':   'Credenciais inválidas. Verifique e-mail e senha.'
  };
  return map[code] || `Erro de autenticação (${code || 'desconhecido'}).`;
}

/* ===================================================================
   BOOTSTRAP
   =================================================================== */
document.addEventListener('DOMContentLoaded', () => {

  // Mobile nav toggle
  const navToggle = document.getElementById('navToggle');
  const navLinks  = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      navToggle.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open);
    });
    // Close menu on link click
    navLinks.addEventListener('click', e => {
      if (e.target.closest('.nav-link')) {
        navLinks.classList.remove('open');
        navToggle.classList.remove('open');
      }
    });
  }

  // Logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async e => {
      e.preventDefault();
      try {
        await Auth.signOut();
        _currentUser    = null;
        _currentUserDoc = null;
        updateNav(null);
        UI.showAlert('Sessão encerrada com sucesso.', 'success');
        window.location.hash = '#home';
      } catch (err) {
        UI.showAlert('Erro ao sair: ' + err.message, 'error');
      }
    });
  }

  // Watch auth state
  Auth.onAuthChange(user => {
    _currentUser = user;
    updateNav(user);
    // Re-render current page when auth state resolves (handles F5 reload)
    router();
  });

  // Hash routing
  window.addEventListener('hashchange', router);
});
