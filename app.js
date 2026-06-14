// ============================================
// Sri Venkateswara Saw Mill - Core App Logic
// ============================================

// ====== TOAST NOTIFICATIONS ======
function showToast(title, message, type = 'success') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-msg">${message}</div>` : ''}
    </div>
    <button class="toast-close" onclick="this.closest('.toast').remove()">×</button>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ====== LOADING ======
function showLoading() {
  document.getElementById('loadingOverlay').style.display = 'flex';
}
function hideLoading() {
  document.getElementById('loadingOverlay').style.display = 'none';
}

// ====== MODAL ======
function openModal(id) {
  document.getElementById(id).classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
  document.body.style.overflow = '';
}

// ====== CONFIRM DIALOG ======
function confirmAction(message) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay show';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:400px">
        <div class="modal-header">
          <span style="font-size:24px">⚠️</span>
          <div class="modal-title">Confirm Action</div>
        </div>
        <div class="modal-body">
          <p style="color:var(--text-secondary);font-size:14px;line-height:1.6">${message}</p>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="confirmNo">Cancel</button>
          <button class="btn-danger" id="confirmYes">Delete</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById('confirmYes').onclick = () => { overlay.remove(); resolve(true); };
    document.getElementById('confirmNo').onclick = () => { overlay.remove(); resolve(false); };
  });
}

// ====== FORMATTERS ======
function formatCurrency(amount) {
  return '₹' + parseFloat(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatWeight(w) {
  return parseFloat(w || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg';
}
function todayStr() {
  return new Date().toISOString().split('T')[0];
}
function monthStart() {
  const d = new Date(); d.setDate(1);
  return d.toISOString().split('T')[0];
}
function lastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { start: start.toISOString().split('T')[0], end: end.toISOString().split('T')[0] };
}
function yearStart() {
  return new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
}
function lastYearRange() {
  const y = new Date().getFullYear() - 1;
  return { start: `${y}-01-01`, end: `${y}-12-31` };
}

// ====== PAGINATION HELPER ======
class Paginator {
  constructor(data, perPage = 10) {
    this.all = data;
    this.perPage = perPage;
    this.current = 1;
  }
  get totalPages() { return Math.ceil(this.all.length / this.perPage); }
  get page() {
    const s = (this.current - 1) * this.perPage;
    return this.all.slice(s, s + this.perPage);
  }
  render(containerId, renderFn, infoId) {
    renderFn(this.page);
    const c = document.getElementById(containerId);
    if (!c) return;
    c.innerHTML = '';
    if (this.totalPages <= 1) { if (infoId) document.getElementById(infoId).textContent = `Showing ${this.all.length} records`; return; }
    for (let i = 1; i <= this.totalPages; i++) {
      const li = document.createElement('li');
      li.className = `page-item${i === this.current ? ' active' : ''}`;
      li.innerHTML = `<a class="page-link">${i}</a>`;
      li.onclick = () => { this.current = i; this.render(containerId, renderFn, infoId); };
      c.appendChild(li);
    }
    if (infoId) document.getElementById(infoId).textContent =
      `Showing ${Math.min((this.current-1)*this.perPage+1, this.all.length)}–${Math.min(this.current*this.perPage, this.all.length)} of ${this.all.length} records`;
  }
}

// ====== DARK MODE ======
function initTheme() {
  const saved = localStorage.getItem('svsmTheme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}
function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme');
  const next = curr === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('svsmTheme', next);
  updateThemeIcon(next);
}
function updateThemeIcon(theme) {
  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// ====== SIDEBAR TOGGLE ======
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  sb.classList.toggle('open');
  ov.classList.toggle('show');
}

// ====== NAVIGATION ======
function navigate(section) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const target = document.getElementById('section-' + section);
  if (target) { target.classList.add('active'); }
  const navEl = document.querySelector(`.nav-item[data-section="${section}"]`);
  if (navEl) navEl.classList.add('active');
  // Close sidebar on mobile
  if (window.innerWidth < 992) toggleSidebar();
  // Update page title
  const titles = {
    dashboard: { t: 'Dashboard', b: 'Overview & Analytics' },
    credit: { t: 'Credit Amounts', b: 'Credit Amount Management' },
    spending: { t: 'Spending Amounts', b: 'Spending Amount Management' },
    income_wood: { t: 'Income Wood', b: 'Incoming Wood Management' },
    outgoing_wood: { t: 'Outgoing Wood', b: 'Outgoing Wood Management' },
    labour: { t: 'Labour Charges', b: 'Labour Payment Management' },
    van: { t: 'Van Expenses', b: 'Van Expense Management' },
  };
  const info = titles[section];
  if (info) {
    document.getElementById('pageTitle').textContent = info.t;
    document.getElementById('pageBreadcrumb').textContent = info.b;
  }
  window._currentSection = section;
  if (section === 'dashboard') renderDashboard();
}

// ====== PDF EXPORT ======
function filterDataForPDF(data, filter, customFrom, customTo) {
  const now = new Date();
  let start, end;
  if (filter === 'current_month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (filter === 'last_month') {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
  } else if (filter === 'current_year') {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear(), 11, 31);
  } else if (filter === 'last_year') {
    start = new Date(now.getFullYear() - 1, 0, 1);
    end = new Date(now.getFullYear() - 1, 11, 31);
  } else if (filter === 'custom') {
    start = new Date(customFrom);
    end = new Date(customTo);
  } else {
    return data;
  }
  return data.filter(r => {
    const d = new Date(r.date);
    return d >= start && d <= end;
  });
}

function generatePDF(title, columns, rows, totals) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Header
  doc.setFillColor(26, 92, 56);
  doc.rect(0, 0, 297, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Sri Venkateswara Saw Mill', 14, 12);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(title, 14, 20);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, 240, 20);

  // Table
  doc.autoTable({
    head: [columns],
    body: rows,
    startY: 34,
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [26, 92, 56], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 244] },
    margin: { left: 14, right: 14 },
    foot: totals ? [totals] : undefined,
    footStyles: { fillColor: [212, 132, 10], textColor: 255, fontStyle: 'bold' },
  });

  doc.save(`${title.replace(/\s+/g,'_')}_${new Date().toISOString().split('T')[0]}.pdf`);
  showToast('PDF Exported', 'Report downloaded successfully');
}

// ====== SHOW/HIDE PAGES ======
function showLoginPage() {
  document.getElementById('loginPage').style.display = 'flex';
  document.getElementById('appPage').style.display = 'none';
}
function showAppPage() {
  document.getElementById('loginPage').style.display = 'none';
  document.getElementById('appPage').style.display = 'flex';
  navigate('dashboard');
  loadAllData();
}

// ====== GLOBAL DATA STORE ======
window.APP_DATA = {
  credit: [],
  spending: [],
  income_wood: [],
  outgoing_wood: [],
  labour: [],
  van: []
};

async function loadAllData() {
  showLoading();
  try {
    const [credit, spending, incomeWood, outgoingWood, labour, van] = await Promise.all([
      db.collection(COLLECTIONS.CREDIT).orderBy('date','desc').get(),
      db.collection(COLLECTIONS.SPENDING).orderBy('date','desc').get(),
      db.collection(COLLECTIONS.INCOME_WOOD).orderBy('date','desc').get(),
      db.collection(COLLECTIONS.OUTGOING_WOOD).orderBy('date','desc').get(),
      db.collection(COLLECTIONS.LABOUR).orderBy('date','desc').get(),
      db.collection(COLLECTIONS.VAN).orderBy('date','desc').get(),
    ]);
    APP_DATA.credit = credit.docs.map(d => ({ id: d.id, ...d.data() }));
    APP_DATA.spending = spending.docs.map(d => ({ id: d.id, ...d.data() }));
    APP_DATA.income_wood = incomeWood.docs.map(d => ({ id: d.id, ...d.data() }));
    APP_DATA.outgoing_wood = outgoingWood.docs.map(d => ({ id: d.id, ...d.data() }));
    APP_DATA.labour = labour.docs.map(d => ({ id: d.id, ...d.data() }));
    APP_DATA.van = van.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) {
    console.error(e);
    showToast('Error', 'Failed to load data. Check Firebase configuration.', 'error');
  }
  hideLoading();
  if (window._currentSection) navigate(window._currentSection);
}
