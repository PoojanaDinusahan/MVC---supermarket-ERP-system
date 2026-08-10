const PRODUCT_API = '/api/products';
const SUPPLIER_API = '/api/suppliers';
const PO_API = '/api/purchase-orders';
const GRN_API = '/api/grns';

// Cached entities
let productsList = [];
let suppliersList = [];
let pendingPOsList = [];

// ======================= TAB SWITCHING =======================

document.getElementById('tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('.tab');
  if (!btn) return;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(btn.dataset.tab + '-tab').classList.add('active');
  
  // Refresh data context based on tab selection
  if (btn.dataset.tab === 'pos') {
    loadPOData();
  } else if (btn.dataset.tab === 'grns') {
    loadGRNData();
  }
});

// Helper: load and store products & suppliers list
async function refreshMetadata() {
  try {
    const [prodRes, suppRes] = await Promise.all([
      fetch(PRODUCT_API),
      fetch(SUPPLIER_API)
    ]);
    productsList = await prodRes.json();
    suppliersList = await suppRes.json();
  } catch (err) {
    console.error('Failed to load metadata', err);
  }
}

// ======================= PRODUCT MODULE =======================

const productForm = document.getElementById('product-form');
const productFormTitle = document.getElementById('form-title');
const productIdField = document.getElementById('product-id');
const barcodeField = document.getElementById('barcode');
const nameField = document.getElementById('name');
const descriptionField = document.getElementById('description');
const priceField = document.getElementById('price');
const quantityField = document.getElementById('quantity');
const productSupplierSelect = document.getElementById('product-supplier');
const cancelBtn = document.getElementById('cancel-btn');
const productTableBody = document.getElementById('product-table-body');

const scanInput = document.getElementById('scan-input');
const scanStatus = document.getElementById('scan-status');

function renderSupplierDropdown(selectElement, selectedId) {
  selectElement.innerHTML = '<option value="">— Select Supplier —</option>';
  suppliersList.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    if (selectedId && s.id === Number(selectedId)) opt.selected = true;
    selectElement.appendChild(opt);
  });
}

async function loadProducts() {
  await refreshMetadata();
  productTableBody.innerHTML = '';
  productsList.forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.barcode}</td>
      <td>${p.name}</td>
      <td>${p.description ?? ''}</td>
      <td>${p.price.toFixed(2)}</td>
      <td>${p.quantity}</td>
      <td>${p.supplier ? p.supplier.name : '—'}</td>
      <td>
        <button data-action="edit" data-id="${p.id}">Edit</button>
        <button data-action="delete" data-id="${p.id}" class="btn-danger">Delete</button>
      </td>`;
    productTableBody.appendChild(tr);
  });
  renderSupplierDropdown(productSupplierSelect);
}

function resetProductForm() {
  productForm.reset();
  productIdField.value = '';
  productFormTitle.textContent = 'Add product';
  cancelBtn.hidden = true;
  renderSupplierDropdown(productSupplierSelect);
}

function fillProductForm(product) {
  productIdField.value = product.id;
  barcodeField.value = product.barcode;
  nameField.value = product.name;
  descriptionField.value = product.description ?? '';
  priceField.value = product.price;
  quantityField.value = product.quantity;
  renderSupplierDropdown(productSupplierSelect, product.supplier ? product.supplier.id : null);
  productFormTitle.textContent = `Edit product #${product.id}`;
  cancelBtn.hidden = false;
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const supplierId = productSupplierSelect.value;
  const payload = {
    barcode: barcodeField.value.trim(),
    name: nameField.value.trim(),
    description: descriptionField.value.trim(),
    price: parseFloat(priceField.value),
    quantity: parseInt(quantityField.value, 10),
    supplier: supplierId ? { id: parseInt(supplierId, 10) } : null,
  };

  const id = productIdField.value;
  const res = await fetch(id ? `${PRODUCT_API}/${id}` : PRODUCT_API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.message || 'Request failed');
    return;
  }

  resetProductForm();
  loadProducts();
});

cancelBtn.addEventListener('click', resetProductForm);

productTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;

  if (btn.dataset.action === 'edit') {
    const res = await fetch(`${PRODUCT_API}/${id}`);
    if (res.ok) fillProductForm(await res.json());
  }

  if (btn.dataset.action === 'delete') {
    if (!confirm('Delete this product?')) return;
    await fetch(`${PRODUCT_API}/${id}`, { method: 'DELETE' });
    loadProducts();
  }
});

// Barcode scanner support
scanInput.addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();

  const barcode = scanInput.value.trim();
  scanInput.value = '';
  if (!barcode) return;

  const res = await fetch(`${PRODUCT_API}/barcode/${encodeURIComponent(barcode)}`);
  if (res.ok) {
    const product = await res.json();
    fillProductForm(product);
    scanStatus.textContent = `Found: ${product.name}`;
    scanStatus.className = 'ok';
  } else {
    resetProductForm();
    barcodeField.value = barcode;
    scanStatus.textContent = 'Not found — fill in details to add it';
    scanStatus.className = 'error';
  }
});

// ======================= SUPPLIER MODULE =======================

const supplierForm = document.getElementById('supplier-form');
const supplierFormTitle = document.getElementById('supplier-form-title');
const supplierIdField = document.getElementById('supplier-id');
const sNameField = document.getElementById('s-name');
const sContactField = document.getElementById('s-contact');
const sEmailField = document.getElementById('s-email');
const sPhoneField = document.getElementById('s-phone');
const sAddressField = document.getElementById('s-address');
const sCancelBtn = document.getElementById('s-cancel-btn');
const supplierTableBody = document.getElementById('supplier-table-body');

async function loadSuppliers() {
  await refreshMetadata();
  supplierTableBody.innerHTML = '';
  suppliersList.forEach(s => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${s.name}</td>
      <td>${s.contactPerson ?? ''}</td>
      <td>${s.email}</td>
      <td>${s.phone}</td>
      <td>${s.address ?? ''}</td>
      <td>
        <button data-action="edit" data-id="${s.id}">Edit</button>
        <button data-action="delete" data-id="${s.id}" class="btn-danger">Delete</button>
      </td>`;
    supplierTableBody.appendChild(tr);
  });
}

function resetSupplierForm() {
  supplierForm.reset();
  supplierIdField.value = '';
  supplierFormTitle.textContent = 'Add supplier';
  sCancelBtn.hidden = true;
}

function fillSupplierForm(supplier) {
  supplierIdField.value = supplier.id;
  sNameField.value = supplier.name;
  sContactField.value = supplier.contactPerson ?? '';
  sEmailField.value = supplier.email;
  sPhoneField.value = supplier.phone;
  sAddressField.value = supplier.address ?? '';
  supplierFormTitle.textContent = `Edit supplier #${supplier.id}`;
  sCancelBtn.hidden = false;
}

supplierForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: sNameField.value.trim(),
    contactPerson: sContactField.value.trim(),
    email: sEmailField.value.trim(),
    phone: sPhoneField.value.trim(),
    address: sAddressField.value.trim(),
  };

  const id = supplierIdField.value;
  const res = await fetch(id ? `${SUPPLIER_API}/${id}` : SUPPLIER_API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(err.message || 'Request failed');
    return;
  }

  resetSupplierForm();
  loadSuppliers();
});

sCancelBtn.addEventListener('click', resetSupplierForm);

supplierTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;

  if (btn.dataset.action === 'edit') {
    const res = await fetch(`${SUPPLIER_API}/${id}`);
    if (res.ok) fillSupplierForm(await res.json());
  }

  if (btn.dataset.action === 'delete') {
    if (!confirm('Delete this supplier?')) return;
    const res = await fetch(`${SUPPLIER_API}/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.message || 'Cannot delete supplier');
      return;
    }
    loadSuppliers();
  }
});


// ======================= PURCHASE ORDERS MODULE =======================

const poForm = document.getElementById('po-form');
const poSupplierSelect = document.getElementById('po-supplier');
const poItemsList = document.getElementById('po-items-list');
const addPoItemBtn = document.getElementById('add-po-item-btn');
const poTableBody = document.getElementById('po-table-body');

async function loadPOData() {
  await refreshMetadata();
  renderSupplierDropdown(poSupplierSelect);
  
  // Load existing POs
  const res = await fetch(PO_API);
  const pos = await res.json();
  poTableBody.innerHTML = '';
  pos.forEach(po => {
    const itemsSummary = po.items.map(it => `${it.product.name} (x${it.quantity})`).join(', ');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${po.poNumber}</td>
      <td>${po.supplier.name}</td>
      <td><strong>${po.status}</strong></td>
      <td>${itemsSummary}</td>
      <td>
        ${po.status === 'PENDING' ? `
          <button data-action="cancel-po" data-id="${po.id}" class="btn-danger">Cancel</button>
        ` : '—'}
      </td>`;
    poTableBody.appendChild(tr);
  });
}

function createItemRow(container, isGrn = false) {
  const row = document.createElement('div');
  row.className = 'item-row';
  
  let options = '<option value="">— Select Product —</option>';
  productsList.forEach(p => {
    options += `<option value="${p.id}" data-price="${p.price}">${p.name} (Qty: ${p.quantity})</option>`;
  });
  
  row.innerHTML = `
    <select class="item-product" required>${options}</select>
    <input type="number" class="item-qty" min="1" value="1" required>
    <input type="number" class="item-price" step="0.01" min="0" required>
    <button type="button" class="remove-item-btn">X</button>
  `;
  
  // Auto-populate price when product selection changes
  row.querySelector('.item-product').addEventListener('change', (e) => {
    const selectedOpt = e.target.selectedOptions[0];
    if (selectedOpt && selectedOpt.dataset.price) {
      row.querySelector('.item-price').value = parseFloat(selectedOpt.dataset.price).toFixed(2);
    }
  });

  row.querySelector('.remove-item-btn').addEventListener('click', () => {
    row.remove();
  });
  
  container.appendChild(row);
}

addPoItemBtn.addEventListener('click', () => createItemRow(poItemsList));

poForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const rows = poItemsList.querySelectorAll('.item-row');
  if (rows.length === 0) {
    alert('Please add at least one item');
    return;
  }
  
  const items = [];
  rows.forEach(row => {
    items.push({
      product: { id: parseInt(row.querySelector('.item-product').value, 10) },
      quantity: parseInt(row.querySelector('.item-qty').value, 10),
      unitPrice: parseFloat(row.querySelector('.item-price').value)
    });
  });
  
  const payload = {
    supplier: { id: parseInt(poSupplierSelect.value, 10) },
    items: items
  };
  
  const res = await fetch(PO_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  if (res.ok) {
    poForm.reset();
    poItemsList.innerHTML = '';
    loadPOData();
    alert('Purchase Order created successfully!');
  } else {
    const err = await res.json().catch(() => ({}));
    alert(err.message || 'Failed to create Purchase Order');
  }
});

poTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = btn.dataset.id;
  
  if (btn.dataset.action === 'cancel-po') {
    if (!confirm('Are you sure you want to cancel this PO?')) return;
    const res = await fetch(`${PO_API}/${id}/status?status=CANCELLED`, { method: 'PUT' });
    if (res.ok) {
      loadPOData();
    }
  }
});


// ======================= GOODS RECEIVED NOTES MODULE =======================

const grnForm = document.getElementById('grn-form');
const grnPoSelect = document.getElementById('grn-po-select');
const grnSupplierSelect = document.getElementById('grn-supplier');
const grnItemsList = document.getElementById('grn-items-list');
const addGrnItemBtn = document.getElementById('add-grn-item-btn');
const grnTableBody = document.getElementById('grn-table-body');

async function loadGRNData() {
  await refreshMetadata();
  renderSupplierDropdown(grnSupplierSelect);
  
  // Load Pending POs into dropdown for auto-fulfillment
  const poRes = await fetch(PO_API);
  const pos = await poRes.json();
  pendingPOsList = pos.filter(po => po.status === 'PENDING');
  
  grnPoSelect.innerHTML = '<option value="">— Direct GRN (No PO) —</option>';
  pendingPOsList.forEach(po => {
    const opt = document.createElement('option');
    opt.value = po.id;
    opt.textContent = `${po.poNumber} (${po.supplier.name})`;
    grnPoSelect.appendChild(opt);
  });
  
  // Load all GRNs
  const grnRes = await fetch(GRN_API);
  const grns = await grnRes.json();
  grnTableBody.innerHTML = '';
  grns.forEach(grn => {
    const itemsSummary = grn.items.map(it => `${it.product.name} (x${it.quantityReceived})`).join(', ');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${grn.grnNumber}</td>
      <td>${grn.purchaseOrder ? grn.purchaseOrder.poNumber : '—'}</td>
      <td>${grn.supplier.name}</td>
      <td>${new Date(grn.receivedAt).toLocaleString()}</td>
      <td>${itemsSummary}</td>`;
    grnTableBody.appendChild(tr);
  });
}

// Automatically load items when PO is selected for fulfillment
grnPoSelect.addEventListener('change', () => {
  const selectedPoId = grnPoSelect.value;
  grnItemsList.innerHTML = '';
  
  if (!selectedPoId) {
    grnSupplierSelect.disabled = false;
    grnSupplierSelect.value = '';
    return;
  }
  
  const po = pendingPOsList.find(p => p.id === Number(selectedPoId));
  if (po) {
    // Select supplier and lock the field
    grnSupplierSelect.value = po.supplier.id;
    grnSupplierSelect.disabled = true;
    
    // Auto populate item rows
    po.items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'item-row';
      
      let options = `<option value="${it.product.id}" selected>${it.product.name}</option>`;
      
      row.innerHTML = `
        <select class="item-product" disabled>${options}</select>
        <input type="number" class="item-qty" min="1" value="${it.quantity}" required>
        <input type="number" class="item-price" step="0.01" min="0" value="${it.unitPrice.toFixed(2)}" required>
        <button type="button" class="remove-item-btn" disabled>X</button>
      `;
      grnItemsList.appendChild(row);
    });
  }
});

addGrnItemBtn.addEventListener('click', () => createItemRow(grnItemsList));

grnForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const rows = grnItemsList.querySelectorAll('.item-row');
  if (rows.length === 0) {
    alert('Please add at least one item');
    return;
  }
  
  const items = [];
  rows.forEach(row => {
    items.push({
      product: { id: parseInt(row.querySelector('.item-product').value, 10) },
      quantityReceived: parseInt(row.querySelector('.item-qty').value, 10),
      unitPrice: parseFloat(row.querySelector('.item-price').value)
    });
  });
  
  const poId = grnPoSelect.value;
  const payload = {
    purchaseOrder: poId ? { id: parseInt(poId, 10) } : null,
    supplier: { id: parseInt(grnSupplierSelect.value, 10) },
    items: items
  };
  
  // Re-enable to read the selected value correctly on form submission if needed,
  // or unlock dropdown temporarily so standard behavior follows.
  grnSupplierSelect.disabled = false;
  
  const res = await fetch(GRN_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  if (res.ok) {
    grnForm.reset();
    grnItemsList.innerHTML = '';
    grnSupplierSelect.disabled = false;
    loadGRNData();
    alert('Goods Received Note created, stock values updated!');
  } else {
    const err = await res.json().catch(() => ({}));
    alert(err.message || 'Failed to create Goods Received Note');
    // Lock it back if there was a selected PO
    if (poId) grnSupplierSelect.disabled = true;
  }
});


// ======================= INITIALIZATION =======================

loadProducts();
loadSuppliers();
