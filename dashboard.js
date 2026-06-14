// ============================================
// Dashboard Module
// ============================================

let dashChartMonthly = null;
let dashChartPie = null;

function renderDashboard() {
  const data = window.APP_DATA;

  // Totals
  const totalCredit = data.credit.reduce((s, r) => s + parseFloat(r.amount || 0), 0);
  const totalSpending = data.spending.reduce((s, r) => s + parseFloat(r.amount || 0), 0);
  const totalProfit = totalCredit - totalSpending;
  const totalIncomeWood = data.income_wood.reduce((s, r) => s + parseFloat(r.weight || 0), 0);
  const totalOutgoingWood = data.outgoing_wood.reduce((s, r) => s + parseFloat(r.weight || 0), 0);
  const totalLabour = data.labour.reduce((s, r) => s + parseFloat(r.amount || 0), 0);
  const totalVan = data.van.reduce((s, r) => s + parseFloat(r.total_expense || 0), 0);

  // Current month
  const now = new Date();
  const thisMonth = d => {
    const date = new Date(d);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  };
  const monthCredit = data.credit.filter(r => thisMonth(r.date)).reduce((s,r) => s + parseFloat(r.amount||0), 0);
  const monthSpending = data.spending.filter(r => thisMonth(r.date)).reduce((s,r) => s + parseFloat(r.amount||0), 0);
  const monthProfit = monthCredit - monthSpending;

  // Update stat cards
  setEl('dashTotalCredit', formatCurrency(totalCredit));
  setEl('dashTotalSpending', formatCurrency(totalSpending));
  setEl('dashTotalProfit', formatCurrency(totalProfit));
  setEl('dashIncomeWood', formatWeight(totalIncomeWood));
  setEl('dashOutgoingWood', formatWeight(totalOutgoingWood));
  setEl('dashLabour', formatCurrency(totalLabour));
  setEl('dashVan', formatCurrency(totalVan));
  setEl('dashMonthProfit', formatCurrency(monthProfit));
  setEl('dashMonthCredit', formatCurrency(monthCredit));
  setEl('dashMonthSpending', formatCurrency(monthSpending));

  // Color profit
  const profitEl = document.getElementById('dashTotalProfit');
  if (profitEl) {
    profitEl.className = totalProfit >= 0 ? 'stat-value amount-positive' : 'stat-value amount-negative';
  }

  renderMonthlyChart(data);
  renderPieChart(data);
  renderRecentTransactions(data);
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderMonthlyChart(data) {
  const canvas = document.getElementById('monthlyChart');
  if (!canvas) return;

  // Build last 6 months
  const months = [];
  const creditByMonth = [];
  const spendingByMonth = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    months.push(label);
    const inMonth = r => {
      const rd = new Date(r.date);
      return rd.getMonth() === d.getMonth() && rd.getFullYear() === d.getFullYear();
    };
    creditByMonth.push(data.credit.filter(inMonth).reduce((s,r) => s+parseFloat(r.amount||0), 0));
    spendingByMonth.push(data.spending.filter(inMonth).reduce((s,r) => s+parseFloat(r.amount||0), 0));
  }

  if (dashChartMonthly) dashChartMonthly.destroy();
  dashChartMonthly = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Credit', data: creditByMonth, backgroundColor: 'rgba(26,92,56,0.8)', borderRadius: 6 },
        { label: 'Spending', data: spendingByMonth, backgroundColor: 'rgba(212,132,10,0.8)', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => '₹' + (v/1000).toFixed(0) + 'K' } }
      }
    }
  });
}

function renderPieChart(data) {
  const canvas = document.getElementById('pieChart');
  if (!canvas) return;

  const labour = data.labour.reduce((s,r) => s+parseFloat(r.amount||0), 0);
  const van = data.van.reduce((s,r) => s+parseFloat(r.total_expense||0), 0);
  const other = data.spending.filter(r => r.source !== 'labour' && r.source !== 'van')
    .reduce((s,r) => s+parseFloat(r.amount||0), 0);

  if (dashChartPie) dashChartPie.destroy();
  dashChartPie = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Labour Charges', 'Van Expenses', 'Other Spending'],
      datasets: [{ data: [labour, van, other],
        backgroundColor: ['#1a5c38','#d4840a','#5a6b5e'],
        borderWidth: 2, borderColor: '#fff'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      cutout: '60%'
    }
  });
}

function renderRecentTransactions(data) {
  const tbody = document.getElementById('recentTransactions');
  if (!tbody) return;

  const all = [
    ...data.credit.slice(0,5).map(r => ({ ...r, type: 'Credit', icon: '💰', cls: 'amount-positive' })),
    ...data.spending.slice(0,5).map(r => ({ ...r, type: 'Spending', icon: '💸', cls: 'amount-negative' })),
  ].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

  tbody.innerHTML = all.map(r => `
    <tr>
      <td>${r.icon} ${r.type}</td>
      <td>${formatDate(r.date)}</td>
      <td>${r.received_from || r.paid_to || r.labour_name || '-'}</td>
      <td class="${r.cls}">${formatCurrency(r.amount)}</td>
      <td><span class="badge ${r.type==='Credit'?'badge-success':'badge-danger'}">${r.type}</span></td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="text-center" style="color:var(--text-muted);padding:30px">No recent transactions</td></tr>';
}
