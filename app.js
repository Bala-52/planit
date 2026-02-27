function getRegisteredUsers() {
  try {
    const saved = localStorage.getItem('planit_users');
    if (saved) return JSON.parse(saved);
  } catch {}
 /* default account*/
   const defaults = [
    { email: 'demo@planit.app', password: 'demo123', name: 'Demo User' },
    { email: 'admin@planit.app', password: 'admin123', name: 'Admin' },
  ];
  localStorage.setItem('planit_users', JSON.stringify(defaults));
  return defaults;
}
function saveRegisteredUser(user) {
  const users = getRegisteredUsers();
  users.push(user);
  localStorage.setItem('planit_users', JSON.stringify(users));
}
let state = {
  columns: [],
  nextColId: 1,
  nextCardId: 1,
};

let currentUser = null;
let dragCard = null;
let dragSourceCol = null;
let editingCardId = null;
let activeColId = null;
let selectedPriority = 'medium';
let activeDropdown = null;
let confirmCallback = null;
const DEFAULT_STATE = {
  nextColId: 5, nextCardId: 9,
  columns: [
    {
      id: 1, title: 'To Do', color: '#6c8eff',
      cards: [
        { id: 1, title: 'Design new landing page', desc: 'Create wireframes and mockups for the homepage redesign.', priority: 'high', tag: 'Design', due: '' },
        { id: 2, title: 'Set up CI/CD pipeline', desc: 'Configure GitHub Actions for automated builds.', priority: 'medium', tag: 'DevOps', due: '' },
        { id: 3, title: 'Write unit tests', desc: '', priority: 'low', tag: 'Testing', due: '' },
      ]
    },
    {
      id: 2, title: 'In Progress', color: '#ffb830',
      cards: [
        { id: 4, title: 'Build PlanIt board UI', desc: 'Implement drag & drop with vanilla JS.', priority: 'high', tag: 'Feature', due: '' },
        { id: 5, title: 'API integration', desc: 'Connect frontend to REST API endpoints.', priority: 'medium', tag: 'Backend', due: '' },
      ]
    },
    {
      id: 3, title: 'Review', color: '#ff6bff',
      cards: [
        { id: 6, title: 'Code review — auth module', desc: 'Review PR #42 for the authentication refactor.', priority: 'medium', tag: 'Review', due: '' },
      ]
    },
    {
      id: 4, title: 'Done', color: '#4fffb0',
      cards: [
        { id: 7, title: 'Project kickoff meeting', desc: '', priority: 'low', tag: '', due: '' },
        { id: 8, title: 'Setup project repo', desc: 'Initialize Git repo and add README.', priority: 'low', tag: 'Setup', due: '' },
      ]
    },
  ]
};
function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      bottom: -10px;
      width: ${2 + Math.random() * 3}px;
      height: ${2 + Math.random() * 3}px;
      opacity: ${0.2 + Math.random() * 0.5};
      animation-duration: ${8 + Math.random() * 16}s;
      animation-delay: ${Math.random() * 10}s;
      background: ${Math.random() > 0.5 ? 'var(--accent)' : 'var(--accent2)'};
    `;
    container.appendChild(p);
  }
}

// LOGIN 
function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;
  const btn = document.getElementById('loginBtn');
  const errorEl = document.getElementById('loginError');
  if (!email || !password) {
    showLoginError('Please enter your email and password.');
    return;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showLoginError('Please enter a valid email address.');
    return;
  }
  if (password.length < 6) {
    showLoginError('Password must be at least 6 characters long.');
    return;
  }
  btn.classList.add('loading');
  errorEl.style.display = 'none';
  setTimeout(() => {
    btn.classList.remove('loading');
    const users = getRegisteredUsers();
    const existing = users.find(u => u.email === email);
    if (existing) {
      // Known user — verify password
      if (existing.password === password) {
        currentUser = existing;
        if (document.getElementById('rememberMe').checked) {
          localStorage.setItem('planit_user', JSON.stringify(existing));
        }
        enterBoard();
      } else {
        showLoginError('Incorrect password. Please try again.');
      }
    } else {
      // New user — register & log in automatically
      const name = email.split('@')[0]
        .replace(/[._\-]/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase());
      const newUser = { email, password, name };
      saveRegisteredUser(newUser);
      currentUser = newUser;
      if (document.getElementById('rememberMe').checked) {
        localStorage.setItem('planit_user', JSON.stringify(newUser));
      }
      showToast('Account created! Welcome to PlanIt 🎉', 'success');
      enterBoard();
    }
  }, 900);
}
function showLoginError(msg) {
  const el = document.getElementById('loginError');
  document.getElementById('loginErrorMsg').textContent = msg;
  el.style.display = 'flex';
}
function handleSocialLogin(provider) {
  const btn = document.getElementById('loginBtn');
  showToast(`${provider} login is not connected in demo mode.`, 'error');
}
function showSignup() {
  showToast('Sign up coming soon! Use demo@planit.app / demo123', 'success');
}
function togglePassword() {
  const input = document.getElementById('loginPassword');
  input.type = input.type === 'password' ? 'text' : 'password';
}
//ENTER / EXIT BOARD 
function enterBoard() {
  const loginPage = document.getElementById('loginPage');
  const boardPage = document.getElementById('boardPage');

  loginPage.style.animation = 'fadeOut 0.4s ease forwards';
  setTimeout(() => {
    loginPage.style.display = 'none';
    boardPage.style.display = 'flex';
    boardPage.style.flexDirection = 'column';
    boardPage.style.animation = 'fadeIn 0.5s ease';
    setupBoard();
  }, 380);
  // Update user info in header
  document.getElementById('userName').textContent = currentUser.name.split(' ')[0];
  document.getElementById('userAvatar').textContent = currentUser.name[0].toUpperCase();
  document.getElementById('menuAvatar').textContent = currentUser.name[0].toUpperCase();
  document.getElementById('menuName').textContent = currentUser.name;
  document.getElementById('menuEmail').textContent = currentUser.email;
}
function handleLogout() {
  localStorage.removeItem('planit_user');
  localStorage.removeItem('planit_state');
  currentUser = null;
  const boardPage = document.getElementById('boardPage');
  const loginPage = document.getElementById('loginPage');
  boardPage.style.animation = 'fadeOut 0.3s ease forwards';
  setTimeout(() => {
    boardPage.style.display = 'none';
    loginPage.style.display = 'flex';
    loginPage.style.animation = 'fadeIn 0.4s ease';
    document.getElementById('loginError').style.display = 'none';
  }, 300);
  toggleUserMenu(true);
  showToast('Signed out successfully', 'success');
}
function toggleUserMenu(forceClose = false) {
  const menu = document.getElementById('userMenu');
  const isOpen = menu.style.display !== 'none';
  menu.style.display = (isOpen || forceClose) ? 'none' : 'block';
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.user-chip')) {
    document.getElementById('userMenu').style.display = 'none';
  }
});
// Add fadeOut keyframe dynamically
const style = document.createElement('style');
style.textContent = `@keyframes fadeOut { from{opacity:1} to{opacity:0} }`;
document.head.appendChild(style);
//ENTER KEY ON LOGIN
document.getElementById('loginPassword').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleLogin();
});
document.getElementById('loginEmail').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('loginPassword').focus();
});
//  BOARD SETUP
function setupBoard() {
  loadState();
  const savedName = localStorage.getItem('planit_boardname');
  if (savedName) document.getElementById('boardName').textContent = savedName;
  render();
}
// PERSISTENCE
function saveState() {
  localStorage.setItem('planit_state', JSON.stringify(state));
}
function loadState() {
  try {
    const saved = localStorage.getItem('planit_state');
    state = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(DEFAULT_STATE));
  } catch { state = JSON.parse(JSON.stringify(DEFAULT_STATE)); }
}
// RENDERING
function render() {
  const board = document.getElementById('board');
  board.innerHTML = '';
  state.columns.forEach((col, idx) => board.appendChild(createColumnEl(col, idx)));
  updateStats();
  saveState();
}
function createColumnEl(col, idx) {
  const el = document.createElement('div');
  el.className = 'column';
  el.dataset.colId = col.id;
  el.style.animationDelay = `${idx * 0.07}s`;
  el.innerHTML = `
    <div class="col-header">
      <div class="col-dot" style="background:${col.color};color:${col.color}"></div>
      <div class="col-title" contenteditable="true" spellcheck="false" data-col-id="${col.id}">${esc(col.title)}</div>
      <span class="col-count">${col.cards.length}</span>
      <div class="col-actions">
        <button class="col-btn" title="Cycle color" onclick="cycleColor(${col.id})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8" opacity="0.5"/></svg>
        </button>
        <button class="col-btn del" title="Delete column" onclick="deleteColumn(${col.id})">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </div>
    <div class="cards-area" data-col-id="${col.id}">
      ${col.cards.length === 0 ? '<div class="empty-state"><div class="empty-icon">✦</div>No tasks yet</div>' : ''}
      ${col.cards.map((card, ci) => cardHTML(card, ci)).join('')}
    </div>
    <button class="add-card-btn" onclick="openAddCard(${col.id})">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      Add task
    </button>
  `;
  const cardsArea = el.querySelector('.cards-area');
  setupDropZone(cardsArea, col.id);
  el.querySelectorAll('.card').forEach(setupDraggable);

  const titleEl = el.querySelector('.col-title');
  titleEl.addEventListener('blur', () => {
    const t = titleEl.textContent.trim();
    if (t) { const c = getCol(col.id); if (c) c.title = t; saveState(); updateStats(); }
  });
  titleEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); titleEl.blur(); } });

  return el;
}

function cardHTML(card, idx) {
  const due = card.due ? formatDue(card.due) : null;
  return `
    <div class="card" data-card-id="${card.id}" style="animation-delay:${idx * 0.05}s">
      <div class="card-top">
        <div class="card-title">${esc(card.title)}</div>
        <button class="card-menu-btn" onclick="toggleDropdown(event,${card.id})">⋯</button>
        <div class="card-dropdown" id="dd-${card.id}" style="display:none">
          <button onclick="openEditCard(${card.id});closeDropdown()">✏️ Edit</button>
          <button class="danger" onclick="deleteCard(${card.id});closeDropdown()">🗑️ Delete</button>
        </div>
      </div>
      ${card.desc ? `<div class="card-desc">${esc(card.desc)}</div>` : ''}
      <div class="card-footer">
        <span class="priority-badge ${card.priority}">${card.priority}</span>
        ${card.tag ? `<span class="card-tag">${esc(card.tag)}</span>` : ''}
        ${due ? `<span class="card-due ${due.cls}">📅 ${due.label}</span>` : ''}
      </div>
    </div>`;
}

// ─── DRAG & DROP ──────────────────────────────
function setupDraggable(cardEl) {
  cardEl.setAttribute('draggable', 'true');
  cardEl.addEventListener('dragstart', e => {
    dragCard = cardEl.dataset.cardId;
    dragSourceCol = cardEl.closest('.cards-area').dataset.colId;
    setTimeout(() => cardEl.classList.add('dragging'), 0);
    e.dataTransfer.effectAllowed = 'move';
  });
  cardEl.addEventListener('dragend', () => {
    cardEl.classList.remove('dragging');
    document.querySelectorAll('.drop-placeholder').forEach(p => p.remove());
    document.querySelectorAll('.column.drag-over').forEach(c => c.classList.remove('drag-over'));
  });
}

function setupDropZone(area, colId) {
  area.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    area.closest('.column').classList.add('drag-over');
    if (!area.querySelector('.drop-placeholder')) {
      const ph = document.createElement('div');
      ph.className = 'drop-placeholder';
      area.appendChild(ph);
    }
  });
  area.addEventListener('dragleave', e => {
    if (!area.contains(e.relatedTarget)) {
      area.closest('.column').classList.remove('drag-over');
      area.querySelector('.drop-placeholder')?.remove();
    }
  });
  area.addEventListener('drop', e => {
    e.preventDefault();
    area.closest('.column').classList.remove('drag-over');
    area.querySelector('.drop-placeholder')?.remove();
    if (!dragCard) return;

    const srcCol = getCol(parseInt(dragSourceCol));
    const dstCol = getCol(parseInt(colId));
    if (!srcCol || !dstCol) return;

    const idx = srcCol.cards.findIndex(c => c.id === parseInt(dragCard));
    if (idx === -1) return;

    const [card] = srcCol.cards.splice(idx, 1);
    dstCol.cards.push(card);
    dragCard = null; dragSourceCol = null;
    render();
    showToast(`Moved to "${dstCol.title}"`, 'success');
  });
}

// ─── COLUMNS ──────────────────────────────────
const COLORS = ['#6c8eff','#ffb830','#ff6bff','#4fffb0','#ff5e7d','#38e0ff','#ffdd55','#ff8c42'];

document.getElementById('addColBtn').addEventListener('click', () => {
  const color = COLORS[state.columns.length % COLORS.length];
  state.columns.push({ id: state.nextColId++, title: 'New Column', color, cards: [] });
  render();
  setTimeout(() => {
    const titles = document.querySelectorAll('.col-title');
    const last = titles[titles.length - 1];
    if (last) { last.focus(); selectAll(last); }
  }, 120);
  showToast('Column added', 'success');
});

function cycleColor(colId) {
  const col = getCol(colId);
  if (!col) return;
  const idx = COLORS.indexOf(col.color);
  col.color = COLORS[(idx + 1) % COLORS.length];
  render();
}

function deleteColumn(colId) {
  const col = getCol(colId);
  if (!col) return;
  confirmAction(`Delete column "<strong>${esc(col.title)}</strong>"? All ${col.cards.length} task(s) will be removed.`, () => {
    state.columns = state.columns.filter(c => c.id !== colId);
    render();
    showToast('Column deleted', 'error');
  });
}

// ─── CARDS ────────────────────────────────────
function openAddCard(colId) {
  activeColId = colId;
  editingCardId = null;
  selectedPriority = 'medium';
  document.getElementById('modalTitle').textContent = 'New Task';
  document.getElementById('cardTitle').value = '';
  document.getElementById('cardDesc').value = '';
  document.getElementById('cardDue').value = '';
  document.getElementById('cardTag').value = '';
  setPriority('medium');
  openModal('modalOverlay');
  setTimeout(() => document.getElementById('cardTitle').focus(), 120);
}

function openEditCard(cardId) {
  const { card, col } = findCard(cardId);
  if (!card) return;
  activeColId = col.id;
  editingCardId = cardId;
  document.getElementById('modalTitle').textContent = 'Edit Task';
  document.getElementById('cardTitle').value = card.title;
  document.getElementById('cardDesc').value = card.desc || '';
  document.getElementById('cardDue').value = card.due || '';
  document.getElementById('cardTag').value = card.tag || '';
  setPriority(card.priority);
  openModal('modalOverlay');
  setTimeout(() => document.getElementById('cardTitle').focus(), 120);
}

document.getElementById('modalSave').addEventListener('click', saveCard);
document.getElementById('cardTitle').addEventListener('keydown', e => { if (e.key === 'Enter') saveCard(); });

function saveCard() {
  const title = document.getElementById('cardTitle').value.trim();
  if (!title) {
    document.getElementById('cardTitle').style.borderColor = 'var(--danger)';
    document.getElementById('cardTitle').focus();
    setTimeout(() => document.getElementById('cardTitle').style.borderColor = '', 1500);
    showToast('Task title is required!', 'error');
    return;
  }
  const data = {
    title,
    desc: document.getElementById('cardDesc').value.trim(),
    priority: selectedPriority,
    due: document.getElementById('cardDue').value,
    tag: document.getElementById('cardTag').value.trim(),
  };
  if (editingCardId) {
    const { card } = findCard(editingCardId);
    if (card) Object.assign(card, data);
    showToast('Task updated!', 'success');
  } else {
    const col = getCol(activeColId);
    if (col) { col.cards.push({ id: state.nextCardId++, ...data }); }
    showToast('Task created!', 'success');
  }
  closeModal('modalOverlay');
  render();
}

function deleteCard(cardId) {
  const { card, col } = findCard(cardId);
  if (!card) return;
  confirmAction(`Delete "<strong>${esc(card.title)}</strong>"? This cannot be undone.`, () => {
    col.cards = col.cards.filter(c => c.id !== cardId);
    render();
    showToast('Task deleted', 'error');
  });
}

// Priority
document.getElementById('priorityGroup').addEventListener('click', e => {
  const btn = e.target.closest('.priority-btn');
  if (btn) setPriority(btn.dataset.p);
});
function setPriority(p) {
  selectedPriority = p;
  document.querySelectorAll('.priority-btn').forEach(b => b.classList.toggle('active', b.dataset.p === p));
}

// ─── DROPDOWN ─────────────────────────────────
function toggleDropdown(e, cardId) {
  e.stopPropagation();
  const dd = document.getElementById(`dd-${cardId}`);
  const isOpen = dd.style.display !== 'none';
  closeDropdown();
  if (!isOpen) { dd.style.display = 'block'; activeDropdown = dd; }
}
function closeDropdown() {
  if (activeDropdown) { activeDropdown.style.display = 'none'; activeDropdown = null; }
}
document.addEventListener('click', closeDropdown);

// ─── MODALS ───────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modalOverlay')) closeModal('modalOverlay');
});
document.getElementById('confirmOverlay').addEventListener('click', e => {
  if (e.target === document.getElementById('confirmOverlay')) closeModal('confirmOverlay');
});

function confirmAction(msg, cb) {
  document.getElementById('confirmMsg').innerHTML = msg;
  confirmCallback = cb;
  openModal('confirmOverlay');
}
document.getElementById('confirmYes').addEventListener('click', () => {
  closeModal('confirmOverlay');
  if (confirmCallback) confirmCallback();
  confirmCallback = null;
});

// ─── CLEAR BOARD ──────────────────────────────
document.getElementById('clearBtn').addEventListener('click', () => {
  confirmAction('Reset the entire board to default? All changes will be lost.', () => {
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    render();
    showToast('Board reset to default', 'success');
  });
});

// ─── BOARD NAME ───────────────────────────────
document.getElementById('boardName').addEventListener('blur', () => {
  const name = document.getElementById('boardName').textContent.trim();
  if (!name) document.getElementById('boardName').textContent = 'My Project Board';
  localStorage.setItem('planit_boardname', document.getElementById('boardName').textContent);
});
document.getElementById('boardName').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('boardName').blur(); }
});

// ─── STATS ────────────────────────────────────
function updateStats() {
  const total = state.columns.reduce((s, c) => s + c.cards.length, 0);
  const doneCol = state.columns.find(c => c.title.toLowerCase().includes('done'));
  const done = doneCol ? doneCol.cards.length : 0;
  const high = state.columns.flatMap(c => c.cards).filter(c => c.priority === 'high').length;
  const cols = state.columns.length;
  document.getElementById('statsBar').innerHTML = `
    <div class="stat-chip"><span>${cols}</span> cols</div>
    <div class="stat-chip"><span>${total}</span> tasks</div>
    <div class="stat-chip"><span>${done}</span> done</div>
    <div class="stat-chip"><span>${high}</span> urgent</div>
  `;
}

// ─── TOAST ────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  clearTimeout(toastTimer);
  toast.className = `toast show ${type}`;
  toast.innerHTML = `<span class="toast-dot">${type === 'success' ? '✓' : '✕'}</span> ${msg}`;
  toastTimer = setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => { toast.className = 'toast'; }, 320);
  }, 2800);
}

// ─── KEYBOARD SHORTCUTS ───────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal('modalOverlay');
    closeModal('confirmOverlay');
    closeDropdown();
    document.getElementById('userMenu').style.display = 'none';
  }
});

// ─── HELPERS ──────────────────────────────────
function getCol(id) { return state.columns.find(c => c.id === parseInt(id)); }
function findCard(cardId) {
  for (const col of state.columns) {
    const card = col.cards.find(c => c.id === parseInt(cardId));
    if (card) return { card, col };
  }
  return { card: null, col: null };
}
function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function selectAll(el) {
  const r = document.createRange(); r.selectNodeContents(el);
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
}
function formatDue(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr + 'T00:00:00');
  const today = new Date(); today.setHours(0,0,0,0);
  const diff = Math.round((due - today) / 86400000);
  const label = diff < 0 ? `${Math.abs(diff)}d overdue`
    : diff === 0 ? 'Today'
    : diff === 1 ? 'Tomorrow'
    : `${diff}d left`;
  const cls = diff < 0 ? 'overdue' : diff <= 2 ? 'soon' : '';
  return { label, cls };
}

// ─── INIT ─────────────────────────────────────
createParticles();

// Auto-login if remembered
const savedUser = localStorage.getItem('planit_user');
if (savedUser) {
  try {
    currentUser = JSON.parse(savedUser);
    enterBoard();
  } catch { /* ignore */ }
}
