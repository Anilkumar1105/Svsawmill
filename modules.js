// ============================================
// All CRUD Modules
// ============================================

// ====== GENERIC MODULE BUILDER ======
class Module {
  constructor(config) {
    this.config = config;
    this.data = [];
    this.filtered = [];
    this.paginator = null;
    this.editId = null;
    this.pdfFilter = 'current_month';
  }

  get collection() { return COLLECTIONS[this.config.collectionKey]; }

  async load() {
    this.data = [...(window.APP_DATA[this.config.dataKey] || [])];
    this.filtered = [...this.data];
    this.renderTable();
    this.updateTotal();
  }

  search(q) {
    const lq = q.toLowerCase();
    this.filtered = this.data.filter(r =>
      this.config.searchFields.some(f => String(r[f] || '').toLowerCase().includes(lq))
    );
    this.renderTable();
    this.updateTotal();
  }

  renderTable() {
    this.paginator = new Paginator(this.filtered, 10);
    this.paginator.render(
      `${this.config.id}Pagination`,
      rows => this._renderRows(rows),
      `${this.config.id}Info`
    );
  }

  _renderRows(rows) {
    const tbody = document.getElementById(`${this.config.id}Tbody`);
    if (!tbody) return;
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="20"><div class="empty-state">
        <div class="empty-icon">${this.config.emptyIcon || '📋'}</div>
        <div class="empty-title">No records found</div>
        <div class="empty-sub">Add your first entry to get started</div>
      </div></td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map((r, i) => this.config.rowTemplate(r, i)).join('');
  }

  updateTotal() {
    const el = document.getElementById(`${this.config.id}Total`);
    if (el) el.textContent = this.config.totalFn(this.filtered);
  }

  openAdd() {
    this.editId = null;
    document.getElementById(`${this.config.id}ModalTitle`).textContent = this.config.addTitle || 'Add Entry';
    this.config.resetForm();
    openModal(`${this.config.id}Modal`);
  }

  openEdit(id) {
    const rec = this.data.find(r => r.id === id);
    if (!rec) return;
    this.editId = id;
    document.getElementById(`${this.config.id}ModalTitle`).textContent = this.config.editTitle || 'Edit Entry';
    this.config.fillForm(rec);
    openModal(`${this.config.id}Modal`);
  }

  async save() {
    const formData = this.config.getFormData();
    if (!formData) return;

    showLoading();
    try {
      if (this.editId) {
        await db.collection(this.collection).doc(this.editId).update({ ...formData, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        const idx = this.data.findIndex(r => r.id === this.editId);
        if (idx >= 0) this.data[idx] = { id: this.editId, ...formData };
        showToast('Updated', 'Record updated successfully');
      } else {
        const ref = await db.collection(this.collection).add({ ...formData, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        const newRec = { id: ref.id, ...formData };
        this.data.unshift(newRec);
        if (this.config.onAdd) await this.config.onAdd(newRec);
        showToast('Added', 'Record added successfully');
      }
      window.APP_DATA[this.config.dataKey] = [...this.data];
      this.filtered = [...this.data];
      closeModal(`${this.config.id}Modal`);
      this.renderTable();
      this.updateTotal();
      renderDashboard();
    } catch(e) {
      console.error(e);
      showToast('Error', e.message, 'error');
    }
    hideLoading();
  }

  async delete(id) {
    const ok = await confirmAction('Are you sure you want to delete this record? This action cannot be undone.');
    if (!ok) return;
    showLoading();
    try {
      await db.collection(this.collection).doc(id).delete();
      this.data = this.data.filter(r => r.id !== id);
      window.APP_DATA[this.config.dataKey] = [...this.data];
      this.filtered = this.filtered.filter(r => r.id !== id);
      this.renderTable();
      this.updateTotal();
      renderDashboard();
      showToast('Deleted', 'Record deleted successfully');
    } catch(e) {
      showToast('Error', e.message, 'error');
    }
    hideLoading();
  }

  exportPDF(customFrom, customTo) {
    const filtered = filterDataForPDF(this.filtered, this.pdfFilter, customFrom, customTo);
    this.config.generatePDF(filtered);
  }

  setPdfFilter(f) {
    this.pdfFilter = f;
    document.querySelectorAll(`#${this.config.id}PdfFilters .filter-pill`).forEach(p => {
      p.classList.toggle('active', p.dataset.filter === f);
    });
    const customRow = document.getElementById(`${this.config.id}CustomRange`);
    if (customRow) customRow.style.display = f === 'custom' ? 'flex' : 'none';
  }
}

// ====== ADD SPENDING ENTRY (for Labour + Van auto-sync) ======
async function addSpendingEntry(amount, paidTo, reason, date) {
  try {
    const ref = await db.collection(COLLECTIONS.SPENDING).add({
      date, amount: parseFloat(amount), paid_to: paidTo, reason,
      source: paidTo.includes('Labour') ? 'labour' : 'van',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    const newRec = { id: ref.id, date, amount: parseFloat(amount), paid_to: paidTo, reason, source: paidTo.includes('Labour') ? 'labour' : 'van' };
    window.APP_DATA.spending.unshift(newRec);
  } catch(e) { console.error('Auto-spending sync failed:', e); }
}


// ====== 1. CREDIT MODULE ======
const creditModule = new Module({
  id: 'credit', collectionKey: 'CREDIT', dataKey: 'credit',
  addTitle: 'Add Credit Entry', editTitle: 'Edit Credit Entry',
  emptyIcon: '💰',
  searchFields: ['received_from', 'deposited_into', 'amount'],
  totalFn: rows => formatCurrency(rows.reduce((s,r) => s+parseFloat(r.amount||0), 0)),
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td class="amount-positive">${formatCurrency(r.amount)}</td>
      <td>${r.received_from || '-'}</td>
      <td>${r.deposited_into || '-'}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="creditModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="creditModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('creditDate', todayStr());
    setFormVal('creditAmount', '');
    setFormVal('creditFrom', '');
    setFormVal('creditDeposited', '');
  },
  fillForm: r => {
    setFormVal('creditDate', r.date);
    setFormVal('creditAmount', r.amount);
    setFormVal('creditFrom', r.received_from);
    setFormVal('creditDeposited', r.deposited_into);
  },
  getFormData: () => {
    const date = getFormVal('creditDate');
    const amount = getFormVal('creditAmount');
    const received_from = getFormVal('creditFrom');
    const deposited_into = getFormVal('creditDeposited');
    if (!date || !amount) { showToast('Validation', 'Date and Amount are required', 'warning'); return null; }
    return { date, amount: parseFloat(amount), received_from, deposited_into };
  },
  generatePDF: (rows) => generatePDF(
    'Credit Amount Report',
    ['Date', 'Amount (₹)', 'Received From', 'Deposited Into'],
    rows.map(r => [formatDate(r.date), formatCurrency(r.amount), r.received_from||'-', r.deposited_into||'-']),
    ['TOTAL', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.amount||0),0)), '', '']
  )
});


// ====== 2. SPENDING MODULE ======
const spendingModule = new Module({
  id: 'spending', collectionKey: 'SPENDING', dataKey: 'spending',
  addTitle: 'Add Spending Entry', editTitle: 'Edit Spending Entry',
  emptyIcon: '💸',
  searchFields: ['paid_to', 'reason', 'amount'],
  totalFn: rows => formatCurrency(rows.reduce((s,r) => s+parseFloat(r.amount||0), 0)),
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td class="amount-negative">${formatCurrency(r.amount)}</td>
      <td>${r.paid_to || '-'}</td>
      <td>${r.reason || '-'}</td>
      <td>${r.source ? `<span class="badge badge-info">${r.source}</span>` : '-'}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="spendingModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="spendingModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('spendingDate', todayStr());
    setFormVal('spendingAmount', '');
    setFormVal('spendingTo', '');
    setFormVal('spendingReason', '');
  },
  fillForm: r => {
    setFormVal('spendingDate', r.date);
    setFormVal('spendingAmount', r.amount);
    setFormVal('spendingTo', r.paid_to);
    setFormVal('spendingReason', r.reason);
  },
  getFormData: () => {
    const date = getFormVal('spendingDate');
    const amount = getFormVal('spendingAmount');
    const paid_to = getFormVal('spendingTo');
    const reason = getFormVal('spendingReason');
    if (!date || !amount) { showToast('Validation', 'Date and Amount are required', 'warning'); return null; }
    return { date, amount: parseFloat(amount), paid_to, reason };
  },
  generatePDF: (rows) => generatePDF(
    'Spending Amount Report',
    ['Date', 'Amount (₹)', 'Paid To', 'Reason'],
    rows.map(r => [formatDate(r.date), formatCurrency(r.amount), r.paid_to||'-', r.reason||'-']),
    ['TOTAL', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.amount||0),0)), '', '']
  )
});


// ====== 3. INCOME WOOD MODULE ======
const incomeWoodModule = new Module({
  id: 'income_wood', collectionKey: 'INCOME_WOOD', dataKey: 'income_wood',
  addTitle: 'Add Income Wood Entry', editTitle: 'Edit Income Wood Entry',
  emptyIcon: '🪵',
  searchFields: ['vehicle_number', 'customer_name', 'weight'],
  totalFn: rows => {
    const wt = rows.reduce((s,r) => s+parseFloat(r.weight||0), 0);
    const amt = rows.reduce((s,r) => s+parseFloat(r.amount||0), 0);
    return `${formatWeight(wt)} | ${formatCurrency(amt)}`;
  },
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td>${r.vehicle_number || '-'}</td>
      <td>${r.customer_name || '-'}</td>
      <td>${formatWeight(r.weight)}</td>
      <td>₹${parseFloat(r.rate||0).toFixed(2)}</td>
      <td class="amount-positive">${formatCurrency(r.amount)}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="incomeWoodModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="incomeWoodModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('iwDate', todayStr());
    setFormVal('iwVehicle', '');
    setFormVal('iwCustomer', '');
    setFormVal('iwWeight', '');
    setFormVal('iwRate', '');
    setFormVal('iwAmount', '');
  },
  fillForm: r => {
    setFormVal('iwDate', r.date);
    setFormVal('iwVehicle', r.vehicle_number);
    setFormVal('iwCustomer', r.customer_name);
    setFormVal('iwWeight', r.weight);
    setFormVal('iwRate', r.rate);
    setFormVal('iwAmount', r.amount);
  },
  getFormData: () => {
    const date = getFormVal('iwDate');
    const vehicle_number = getFormVal('iwVehicle');
    const customer_name = getFormVal('iwCustomer');
    const weight = parseFloat(getFormVal('iwWeight') || 0);
    const rate = parseFloat(getFormVal('iwRate') || 0);
    const amount = weight * rate;
    if (!date || !weight) { showToast('Validation', 'Date and Weight are required', 'warning'); return null; }
    setFormVal('iwAmount', amount.toFixed(2));
    return { date, vehicle_number, customer_name, weight, rate, amount };
  },
  generatePDF: (rows) => generatePDF(
    'Income Wood Report',
    ['Date', 'Vehicle No', 'Customer', 'Weight (kg)', 'Rate (₹)', 'Amount (₹)'],
    rows.map(r => [formatDate(r.date), r.vehicle_number||'-', r.customer_name||'-', parseFloat(r.weight||0).toFixed(2), parseFloat(r.rate||0).toFixed(2), formatCurrency(r.amount)]),
    ['TOTAL', '', '', rows.reduce((s,r)=>s+parseFloat(r.weight||0),0).toFixed(2)+' kg', '', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.amount||0),0))]
  )
});


// ====== 4. OUTGOING WOOD MODULE ======
const outgoingWoodModule = new Module({
  id: 'outgoing_wood', collectionKey: 'OUTGOING_WOOD', dataKey: 'outgoing_wood',
  addTitle: 'Add Outgoing Wood Entry', editTitle: 'Edit Outgoing Wood Entry',
  emptyIcon: '🚚',
  searchFields: ['vehicle_number', 'customer_name', 'wood_type'],
  totalFn: rows => {
    const wt = rows.reduce((s,r) => s+parseFloat(r.weight||0), 0);
    const amt = rows.reduce((s,r) => s+parseFloat(r.amount||0), 0);
    return `${formatWeight(wt)} | ${formatCurrency(amt)}`;
  },
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td>${r.vehicle_number || '-'}</td>
      <td>${r.customer_name || '-'}</td>
      <td><span class="badge badge-warning">${r.wood_type || '-'}</span></td>
      <td>${formatWeight(r.weight)}</td>
      <td>₹${parseFloat(r.rate||0).toFixed(2)}</td>
      <td class="amount-neutral">${formatCurrency(r.amount)}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="outgoingWoodModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="outgoingWoodModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('owDate', todayStr());
    setFormVal('owVehicle', '');
    setFormVal('owCustomer', '');
    setFormVal('owType', 'Dust');
    setFormVal('owWeight', '');
    setFormVal('owRate', '');
    setFormVal('owAmount', '');
  },
  fillForm: r => {
    setFormVal('owDate', r.date);
    setFormVal('owVehicle', r.vehicle_number);
    setFormVal('owCustomer', r.customer_name);
    setFormVal('owType', r.wood_type);
    setFormVal('owWeight', r.weight);
    setFormVal('owRate', r.rate);
    setFormVal('owAmount', r.amount);
  },
  getFormData: () => {
    const date = getFormVal('owDate');
    const vehicle_number = getFormVal('owVehicle');
    const customer_name = getFormVal('owCustomer');
    const wood_type = getFormVal('owType');
    const weight = parseFloat(getFormVal('owWeight') || 0);
    const rate = parseFloat(getFormVal('owRate') || 0);
    const amount = weight * rate;
    if (!date || !weight) { showToast('Validation', 'Date and Weight are required', 'warning'); return null; }
    setFormVal('owAmount', amount.toFixed(2));
    return { date, vehicle_number, customer_name, wood_type, weight, rate, amount };
  },
  generatePDF: (rows) => generatePDF(
    'Outgoing Wood Report',
    ['Date', 'Vehicle No', 'Customer', 'Wood Type', 'Weight (kg)', 'Rate (₹)', 'Amount (₹)'],
    rows.map(r => [formatDate(r.date), r.vehicle_number||'-', r.customer_name||'-', r.wood_type||'-', parseFloat(r.weight||0).toFixed(2), parseFloat(r.rate||0).toFixed(2), formatCurrency(r.amount)]),
    ['TOTAL', '', '', '', rows.reduce((s,r)=>s+parseFloat(r.weight||0),0).toFixed(2)+' kg', '', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.amount||0),0))]
  )
});


// ====== 5. LABOUR MODULE ======
const labourModule = new Module({
  id: 'labour', collectionKey: 'LABOUR', dataKey: 'labour',
  addTitle: 'Add Labour Payment', editTitle: 'Edit Labour Payment',
  emptyIcon: '👷',
  searchFields: ['labour_name', 'reason', 'amount'],
  totalFn: rows => formatCurrency(rows.reduce((s,r) => s+parseFloat(r.amount||0), 0)),
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td>${r.labour_name || '-'}</td>
      <td class="amount-negative">${formatCurrency(r.amount)}</td>
      <td>${r.reason || '-'}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="labourModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="labourModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('labDate', todayStr());
    setFormVal('labName', '');
    setFormVal('labAmount', '');
    setFormVal('labReason', '');
  },
  fillForm: r => {
    setFormVal('labDate', r.date);
    setFormVal('labName', r.labour_name);
    setFormVal('labAmount', r.amount);
    setFormVal('labReason', r.reason);
  },
  getFormData: () => {
    const date = getFormVal('labDate');
    const labour_name = getFormVal('labName');
    const amount = getFormVal('labAmount');
    const reason = getFormVal('labReason');
    if (!date || !amount || !labour_name) { showToast('Validation', 'Date, Name and Amount are required', 'warning'); return null; }
    return { date, labour_name, amount: parseFloat(amount), reason };
  },
  onAdd: async (rec) => {
    await addSpendingEntry(rec.amount, `Labour: ${rec.labour_name}`, rec.reason || 'Labour charges', rec.date);
  },
  generatePDF: (rows) => generatePDF(
    'Labour Charges Report',
    ['Date', 'Labour Name', 'Amount (₹)', 'Reason'],
    rows.map(r => [formatDate(r.date), r.labour_name||'-', formatCurrency(r.amount), r.reason||'-']),
    ['TOTAL', '', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.amount||0),0)), '']
  )
});


// ====== 6. VAN EXPENSES MODULE ======
const vanModule = new Module({
  id: 'van', collectionKey: 'VAN', dataKey: 'van',
  addTitle: 'Add Van Expense', editTitle: 'Edit Van Expense',
  emptyIcon: '🚐',
  searchFields: ['vehicle_number', 'customer_name', 'from_location'],
  totalFn: rows => formatCurrency(rows.reduce((s,r) => s+parseFloat(r.total_expense||0), 0)),
  rowTemplate: (r) => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td>${r.vehicle_number || '-'}</td>
      <td>${r.from_location || '-'}</td>
      <td>${r.customer_name || '-'}</td>
      <td>${formatCurrency(r.fuel_cost)}</td>
      <td>${formatCurrency(r.bata)}</td>
      <td>${formatCurrency(r.loading_amount)}</td>
      <td class="amount-negative">${formatCurrency(r.total_expense)}</td>
      <td><div class="action-btns">
        <button class="btn-edit btn-sm" onclick="vanModule.openEdit('${r.id}')">✏️ Edit</button>
        <button class="btn-danger btn-sm" onclick="vanModule.delete('${r.id}')">🗑️ Delete</button>
      </div></td>
    </tr>`,
  resetForm: () => {
    setFormVal('vanDate', todayStr());
    setFormVal('vanVehicle', 'AP16 TG 0036');
    setFormVal('vanFrom', '');
    setFormVal('vanFuel', '');
    setFormVal('vanBata', '');
    setFormVal('vanCustomer', '');
    setFormVal('vanLoading', '');
    setFormVal('vanTotal', '');
  },
  fillForm: r => {
    setFormVal('vanDate', r.date);
    setFormVal('vanVehicle', r.vehicle_number);
    setFormVal('vanFrom', r.from_location);
    setFormVal('vanFuel', r.fuel_cost);
    setFormVal('vanBata', r.bata);
    setFormVal('vanCustomer', r.customer_name);
    setFormVal('vanLoading', r.loading_amount);
    setFormVal('vanTotal', r.total_expense);
  },
  getFormData: () => {
    const date = getFormVal('vanDate');
    const vehicle_number = getFormVal('vanVehicle');
    const from_location = getFormVal('vanFrom');
    const fuel_cost = parseFloat(getFormVal('vanFuel') || 0);
    const bata = parseFloat(getFormVal('vanBata') || 0);
    const customer_name = getFormVal('vanCustomer');
    const loading_amount = parseFloat(getFormVal('vanLoading') || 0);
    const total_expense = fuel_cost + bata + loading_amount;
    if (!date) { showToast('Validation', 'Date is required', 'warning'); return null; }
    setFormVal('vanTotal', total_expense.toFixed(2));
    return { date, vehicle_number, from_location, fuel_cost, bata, customer_name, loading_amount, total_expense };
  },
  onAdd: async (rec) => {
    await addSpendingEntry(rec.total_expense, `Van: ${rec.vehicle_number}`, `Van expenses from ${rec.from_location || 'N/A'}`, rec.date);
  },
  generatePDF: (rows) => generatePDF(
    'Van Expenses Report',
    ['Date', 'Vehicle', 'From', 'Customer', 'Fuel (₹)', 'Bata (₹)', 'Loading (₹)', 'Total (₹)'],
    rows.map(r => [formatDate(r.date), r.vehicle_number||'-', r.from_location||'-', r.customer_name||'-',
      formatCurrency(r.fuel_cost), formatCurrency(r.bata), formatCurrency(r.loading_amount), formatCurrency(r.total_expense)]),
    ['TOTAL', '', '', '', '', '', '', formatCurrency(rows.reduce((s,r)=>s+parseFloat(r.total_expense||0),0))]
  )
});


// ====== FORM HELPERS ======
function setFormVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val || '';
}
function getFormVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

// Auto-calculate amount on weight/rate change
function calcAmount(weightId, rateId, amountId) {
  const w = parseFloat(getFormVal(weightId) || 0);
  const r = parseFloat(getFormVal(rateId) || 0);
  setFormVal(amountId, (w * r).toFixed(2));
}
function calcVanTotal() {
  const fuel = parseFloat(getFormVal('vanFuel') || 0);
  const bata = parseFloat(getFormVal('vanBata') || 0);
  const loading = parseFloat(getFormVal('vanLoading') || 0);
  setFormVal('vanTotal', (fuel + bata + loading).toFixed(2));
}

// Initialize all modules when section is clicked
window.initSection = function(section) {
  switch(section) {
    case 'credit': creditModule.load(); break;
    case 'spending': spendingModule.load(); break;
    case 'income_wood': incomeWoodModule.load(); break;
    case 'outgoing_wood': outgoingWoodModule.load(); break;
    case 'labour': labourModule.load(); break;
    case 'van': vanModule.load(); break;
  }
};
