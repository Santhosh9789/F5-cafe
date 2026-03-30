// F5 Cafe Billing System - Core Logic
const APP_DATA_KEY = 'F5_CAFE_BILLS';
const SETTINGS_KEY = 'F5_CAFE_SETTINGS';

// Default State
const DEFAULT_MENU = [
    { id: 'sundal', name: 'Sundal', price: 15 },
    { id: 'samosa', name: 'Samosa', price: 12 },
    { id: 'tea', name: 'Tea', price: 10 },
    { id: 'bonda', name: 'Bonda', price: 10 },
    { id: 'vazhai_poo_vadai', name: 'Vazhai Poo Vadai', price: 10 },
    { id: 'methu_vadai', name: 'Methu Vadai', price: 10 },
    { id: 'paruppu_vadai', name: 'Paruppu Vadai', price: 10 },
    { id: 'bajji', name: 'Bajji', price: 10 },
    { id: 'kozhukattai', name: 'Kozhukattai', price: 15 }
];

const DEFAULT_SETTINGS = {
    shopName: 'F5 Cafe',
    personName: 'F5 System User',
    currency: '₹',
    menu: [...DEFAULT_MENU]
};

// State Variables
let bills = [];
let settings = {};
let currentPage = 'dashboard';

// Initialize Application
async function init() {
    // 1. Try to load from LocalStorage first
    const savedBills = localStorage.getItem(APP_DATA_KEY);
    const savedSettings = localStorage.getItem(SETTINGS_KEY);

    // 2. Check for Shadow Backup if LocalStorage is empty (Self-Healing)
    if (!savedBills && window.backupAPI) {
        console.log('Local data missing. Checking for system backup...');
        const backup = await window.backupAPI.loadBackup();
        if (backup) {
            localStorage.setItem(APP_DATA_KEY, JSON.stringify(backup.bills || []));
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(backup.settings || DEFAULT_SETTINGS));
            showNotification('Old records restored from backup!', 'success');
        }
    }

    // Load State
    const currentBills = localStorage.getItem(APP_DATA_KEY);
    bills = currentBills ? JSON.parse(currentBills) : [];
    
    // Data Migration
    bills = bills.map(b => {
        if (!b.customerName) b.customerName = 'Walk-in';
        return b;
    });

    const currentSettings = localStorage.getItem(SETTINGS_KEY);
    settings = currentSettings ? JSON.parse(currentSettings) : DEFAULT_SETTINGS;

    // Set UI Defaults
    document.getElementById('current-user-display').textContent = `User: ${settings.personName}`;
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });

    setupEventListeners();
    renderPage('dashboard');
}

// System Backup Trigger
function triggerBackup() {
    if (window.backupAPI) {
        window.backupAPI.saveBackup({
            bills: bills,
            settings: settings
        });
    }
}

// Time Helper — returns { time: '08:35 AM', session: 'Morning' }
function getTimeInfo(dateObj) {
    const d = dateObj || new Date();
    const hour = d.getHours();
    const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    let session;
    if (hour >= 5 && hour < 12) {
        session = '🌅 Morning';
    } else if (hour >= 12 && hour < 17) {
        session = '☀️ Afternoon';
    } else if (hour >= 17 && hour < 21) {
        session = '🌇 Evening';
    } else {
        session = '🌙 Night';
    }
    return { time: timeStr, session: session };
}

function setupEventListeners() {
    // Nav Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            const page = item.getAttribute('data-page');
            navigateTo(page);
        });
    });

    // Quick Add Button
    document.getElementById('quick-add-btn').addEventListener('click', () => {
        navigateTo('billing');
    });
}

function navigateTo(page) {
    currentPage = page;
    
    // Update Active Nav
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-page') === page);
    });

    // Update Header
    const titles = {
        'dashboard': 'Dashboard',
        'billing': 'New Bill',
        'records': 'Sales Records',
        'settings': 'Settings'
    };
    document.getElementById('page-title').textContent = titles[page];
    
    // Scroll to top for mobile
    window.scrollTo(0, 0);

    renderPage(page);
}

// Rendering Engine
function renderPage(page) {
    const area = document.getElementById('content-area');
    area.innerHTML = ''; // Clear area

    // Remove and re-add class to retrigger animation cleanly
    area.classList.remove('fade-in-page');
    void area.offsetWidth; // Force reflow

    switch(page) {
        case 'dashboard': renderDashboard(area); break;
        case 'billing': renderBillingForm(area); break;
        case 'records': renderRecords(area); break;
        case 'settings': renderSettings(area); break;
    }

    area.classList.add('fade-in-page');
}

// --- Dashboard ---
function renderDashboard(container) {
    const today = new Date().toISOString().split('T')[0];
    const todayBills = bills.filter(b => b.date === today);
    const todayTotal = todayBills.reduce((sum, b) => sum + b.total, 0);
    
    // Calculate Monthly Total
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthBills = bills.filter(b => {
        const d = new Date(b.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const monthlyTotal = monthBills.reduce((sum, b) => sum + b.total, 0);

    container.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="label">Today's Revenue</span>
                <span class="value">${settings.currency}${todayTotal.toLocaleString()}</span>
                <span class="trend ${todayBills.length > 0 ? 'up' : ''}">
                    <i class="fa-solid fa-receipt"></i> ${todayBills.length} Bills Today
                </span>
            </div>
            <div class="stat-card">
                <span class="label">Monthly Revenue</span>
                <span class="value">${settings.currency}${monthlyTotal.toLocaleString()}</span>
                <span class="trend up">
                    <i class="fa-solid fa-calendar-check"></i> Current Month
                </span>
            </div>
            <div class="stat-card">
                <span class="label">Total Records</span>
                <span class="value">${bills.length}</span>
                <span class="trend">
                    <i class="fa-solid fa-database"></i> Stored Locally
                </span>
            </div>
        </div>

        <div class="data-card">
            <div class="data-header">
                <h3>Recent Sales</h3>
                <button class="nav-item" style="width: auto; padding: 0.5rem 1rem;" onclick="navigateTo('records')">View All</button>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date & Customer</th>
                        <th>Time</th>
                        <th>Items</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${bills.length === 0 ? '<tr><td colspan="4" style="text-align:center; padding: 2rem; color: var(--text-muted);">No sales recorded yet.</td></tr>' : 
                        bills.slice(-5).reverse().map(b => `
                        <tr>
                            <td>
                                <div>${b.date}</div>
                                <div style="font-size: 0.75rem; color: var(--text-muted);">${b.customerName || 'Walk-in'}</div>
                            </td>
                            <td>
                                <div style="font-weight: 600;">${b.time || '--:--'}</div>
                                <div style="font-size: 0.75rem; color: var(--text-muted);">${b.session || ''}</div>
                            </td>
                            <td>${Object.keys(b.items).length} Items</td>
                            <td style="font-weight: 600; color: var(--accent);">${settings.currency}${b.total}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <footer style="text-align: center; margin-top: 2rem; color: var(--text-muted); font-size: 0.8rem;">
            F5 Cafe Billing Engine v1.0.0 | © 2026 Blueidealteck
        </footer>
    `;
}

// --- Billing Form ---
function renderBillingForm(container) {
    let currentBillItems = {};
    settings.menu.forEach(item => {
        currentBillItems[item.id] = 0;
    });

    container.innerHTML = `
        <div class="menu-grid">
            ${settings.menu.map(item => `
                <div class="menu-item-card">
                    <div class="item-image-container">
                        ${item.image ? `<img src="${item.image}" alt="${item.name}">` : `<i class="fa-solid fa-utensils"></i>`}
                    </div>
                    <div class="item-details-row">
                        <div class="item-info">
                            <h4>${item.name}</h4>
                            <span class="price">${settings.currency}${item.price}</span>
                        </div>
                        <div class="qty-control">
                            <button class="qty-btn minus" data-id="${item.id}">-</button>
                            <span class="qty-display" id="qty-${item.id}">0</span>
                            <button class="qty-btn plus" data-id="${item.id}">+</button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>

        <div class="data-card" style="padding: 2rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <div>
                  <h3 style="font-size: 1.5rem;">Billing Summary</h3>
                  <p style="color: var(--text-muted)">Verify items before saving the bill.</p>
                </div>
                <div style="text-align: right;">
                    <span style="display: block; color: var(--text-secondary); font-size: 0.9rem;">Grand Total</span>
                    <span id="grand-total" style="font-size: 2.5rem; font-weight: 800; color: var(--accent); font-family: 'Outfit';">${settings.currency}0</span>
                </div>
            </div>

            <div style="margin-bottom: 2rem; background: var(--bg-tertiary); padding: 1rem 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                <div class="form-group" style="margin-bottom: 0;">
                    <label style="font-weight: 600; color: var(--text-primary); font-size: 1rem; margin-bottom: 0.5rem;"><i class="fa-solid fa-user-tag"></i> Customer Name</label>
                    <input type="text" id="customer-name-input" class="form-input" style="font-size: 1.1rem; padding: 0.8rem 1rem;" placeholder="Enter name or leave blank for walk-in">
                </div>
            </div>
            
            <div style="display: flex; gap: 1rem;">
                <button id="save-bill-btn" class="btn-primary" style="flex: 1; justify-content: center; padding: 1rem;">
                    <i class="fa-solid fa-check"></i> Save Daily Bill
                </button>
                <button id="reset-bill-btn" class="btn-primary" style="background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border);">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        </div>
    `;

    // Logic for Add/Remove
    const updateUI = () => {
        let total = 0;
        settings.menu.forEach(item => {
            const qty = currentBillItems[item.id];
            document.getElementById(`qty-${item.id}`).textContent = qty;
            total += qty * item.price;
        });
        document.getElementById('grand-total').textContent = `${settings.currency}${total}`;
    };

    container.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const isPlus = btn.classList.contains('plus');
            
            if (isPlus) {
                currentBillItems[id]++;
            } else if (currentBillItems[id] > 0) {
                currentBillItems[id]--;
            }
            updateUI();
        });
    });

    document.getElementById('reset-bill-btn').onclick = () => {
        if(confirm('Clear all items and profile info?')) {
            Object.keys(currentBillItems).forEach(k => currentBillItems[k] = 0);
            document.getElementById('customer-name-input').value = '';
            updateUI();
        }
    };

    document.getElementById('save-bill-btn').onclick = () => {
        let total = 0;
        const itemsToSave = {};
        settings.menu.forEach(item => {
            if (currentBillItems[item.id] > 0) {
                itemsToSave[item.id] = currentBillItems[item.id];
                total += currentBillItems[item.id] * item.price;
            }
        });

        if (total === 0) {
            showNotification('Please add at least one item!', 'error');
            return;
        }

        let customerName = document.getElementById('customer-name-input').value.trim();
        if (!customerName) customerName = 'Walk-in';

        const timeInfo = getTimeInfo();
        const newBill = {
            id: Date.now(),
            date: new Date().toISOString().split('T')[0],
            time: timeInfo.time,
            session: timeInfo.session,
            customerName: customerName,
            items: itemsToSave,
            total: total
        };

        bills.push(newBill);
        localStorage.setItem(APP_DATA_KEY, JSON.stringify(bills));
        triggerBackup(); // SYNC TO HARD DRIVE
        showNotification('Daily bill for ' + customerName + ' saved!', 'success');
        navigateTo('dashboard');
    };
}

// --- Records ---
function renderRecords(container) {
    const months = [...new Set(bills.map(b => b.date.substring(0, 7)))].sort().reverse();
    const customers = [...new Set(bills.map(b => b.customerName))].filter(c => c && c !== 'Walk-in').sort();
    
    let filterMonth = months[0] || '';
    let filterCustomer = '';

    const renderTable = (month, customer) => {
        let filtered = bills;
        if (month) filtered = filtered.filter(b => b.date.startsWith(month));
        if (customer) filtered = filtered.filter(b => b.customerName === customer);

        const total = filtered.reduce((sum, b) => sum + b.total, 0);
        const showStatementBtn = customer !== '';

        return `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; background: var(--bg-tertiary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                <div>
                    <h4 style="color: var(--text-secondary); font-size: 0.9rem;">${customer ? customer + "'s" : (month ? 'Monthly' : 'Total')} Revenue</h4>
                    <span style="font-size: 1.75rem; font-weight: 700; color: var(--accent);">${settings.currency}${total.toLocaleString()}</span>
                </div>
                <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
                    <div style="display: flex; gap: 1rem; align-items: center;">
                        <h4 style="color: var(--text-secondary); font-size: 0.9rem; margin:0;">Transactions</h4>
                        <span style="font-size: 1.25rem; font-weight: 700;">${filtered.length}</span>
                    </div>
                    ${showStatementBtn ? `
                        <button id="generate-statement-btn" class="btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem; background: #10b981;">
                            <i class="fa-solid fa-file-lines"></i> Download Monthly Bill (.txt)
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="data-card">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Date & Customer</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filtered.length === 0 ? '<tr><td colspan="4" style="text-align:center; padding: 2rem;">No records for this period.</td></tr>' : 
                            filtered.slice().reverse().map(b => {
                                const detailList = Object.entries(b.items).map(([id, qty]) => {
                                    const item = settings.menu.find(m => m.id === id);
                                    return `${item ? item.name : id} (x${qty})`;
                                }).join(', ');
                                
                                return `
                                    <tr>
                                        <td>
                                            <div style="font-weight: 600;">${b.date}</div>
                                            <div style="font-size: 0.75rem; color: var(--text-muted);">${b.customerName || 'Walk-in'}</div>
                                            <div style="font-size: 0.75rem; color: var(--accent); margin-top: 2px;">${b.time || '--:--'} &nbsp;|&nbsp; ${b.session || ''}</div>
                                        </td>
                                        <td style="max-width: 400px; color: var(--text-secondary); font-size: 0.85rem;">
                                            ${detailList}
                                        </td>
                                        <td style="font-weight: 600; color: var(--accent);">${settings.currency}${b.total}</td>
                                        <td>
                                            <button onclick="deleteBill(${b.id})" style="background:transparent; border:none; color: #ef4444; cursor:pointer; padding: 0.5rem;">
                                                <i class="fa-solid fa-trash-can"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    };

    container.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap;">
                <div>
                    <label style="color: var(--text-secondary); font-size: 0.85rem; display: block; margin-bottom: 0.25rem;">Month Filter</label>
                    <select id="month-filter" class="form-input" style="width: 160px; padding: 0.5rem;">
                        <option value="">All Time</option>
                        ${months.map(m => `<option value="${m}" ${m === filterMonth ? 'selected' : ''}>${m}</option>`).join('')}
                    </select>
                </div>
                <div>
                    <label style="color: var(--text-secondary); font-size: 0.85rem; display: block; margin-bottom: 0.25rem;">Monthly Customer</label>
                    <select id="customer-filter" class="form-input" style="width: 180px; padding: 0.5rem;">
                        <option value="">All Customers</option>
                        ${customers.map(c => `<option value="${c}" ${c === filterCustomer ? 'selected' : ''}>${c}</option>`).join('')}
                    </select>
                </div>
            </div>
            <button class="btn-primary" style="padding: 0.6rem 1.2rem; background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border); align-self: flex-end;" id="export-btn">
                <i class="fa-solid fa-file-csv"></i> Export CSV
            </button>
        </div>
        <div id="records-table-container">
            ${renderTable(filterMonth, filterCustomer)}
        </div>
    `;

    const attachTableEvents = () => {
        const btn = document.getElementById('generate-statement-btn');
        if (btn) {
            btn.onclick = () => {
                let filtered = bills;
                if (filterMonth) filtered = filtered.filter(b => b.date.startsWith(filterMonth));
                if (filterCustomer) filtered = filtered.filter(b => b.customerName === filterCustomer);
                generateMonthlyTxtBill(filterCustomer, filterMonth, filtered);
            };
        }
    };

    document.getElementById('month-filter').onchange = (e) => {
        filterMonth = e.target.value;
        document.getElementById('records-table-container').innerHTML = renderTable(filterMonth, filterCustomer);
        attachTableEvents();
    };

    document.getElementById('customer-filter').onchange = (e) => {
        filterCustomer = e.target.value;
        document.getElementById('records-table-container').innerHTML = renderTable(filterMonth, filterCustomer);
        attachTableEvents();
    };

    document.getElementById('export-btn').onclick = exportToCSV;
    attachTableEvents();
}

// --- Settings ---
function renderSettings(container) {
    container.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
            <div class="data-card" style="padding: 1.5rem;">
                <h3 style="margin-bottom: 1.5rem;">General Settings</h3>
                <div class="form-group">
                    <label>Shop Name</label>
                    <input type="text" id="set-shop-name" class="form-input" value="${settings.shopName}">
                </div>
                <div class="form-group">
                    <label>Manager/Person Name</label>
                    <input type="text" id="set-person-name" class="form-input" value="${settings.personName}">
                </div>
                <div class="form-group">
                    <label>Currency Symbol</label>
                    <input type="text" id="set-currency" class="form-input" value="${settings.currency}">
                </div>
                <button id="save-settings-btn" class="btn-primary" style="width: 100%; justify-content: center;">
                    Save Profile
                </button>
            </div>

            <div class="data-card" style="padding: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3 style="margin: 0;">Menu & Prices</h3>
                    <button class="btn-primary" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; width: auto;" onclick="document.getElementById('add-item-modal').style.display='block'">
                        <i class="fa-solid fa-plus"></i> Add Item
                    </button>
                </div>
                
                <div id="add-item-modal" style="display:none; margin-bottom: 1.5rem; background: var(--bg-tertiary); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                    <div class="image-upload-wrapper">
                        <label>Item Image (Optional)</label>
                        <div class="image-preview-box" onclick="document.getElementById('new-item-image').click()">
                            <div id="add-modal-preview-content" style="display:contents;">
                                <i class="fa-solid fa-camera"></i>
                                <span style="font-size: 0.8rem; color: var(--text-muted); margin-left: 0.5rem;">Click to upload</span>
                            </div>
                        </div>
                        <input type="file" id="new-item-image" accept="image/*" style="display:none;">
                    </div>
                    <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                        <input type="text" id="new-item-name" class="form-input" placeholder="Name (e.g. Coffee)" style="flex: 2;">
                        <input type="number" id="new-item-price" class="form-input" placeholder="Price" style="flex: 1;">
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <button id="add-new-item-btn" class="btn-primary" style="flex: 1; justify-content: center; background: #10b981;">
                            Save New Item
                        </button>
                        <button class="btn-primary" style="background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border);" onclick="document.getElementById('add-item-modal').style.display='none'">
                            Cancel
                        </button>
                    </div>
                </div>

                <div id="price-list" style="max-height: 400px; overflow-y: auto; margin-bottom: 1.5rem; padding-right: 0.5rem;">
                    ${settings.menu.map(item => `
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--border);">
                            <div style="display: flex; align-items: center; gap: 0.75rem;">
                                <div onclick="triggerItemImageUpdate('${item.id}')" style="cursor: pointer;" title="Update Image">
                                    ${item.image ? `<img src="${item.image}" class="settings-thumbnail">` : `<div class="settings-no-image"><i class="fa-solid fa-image"></i></div>`}
                                </div>
                                <span style="font-weight: 500;">${item.name}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <span>${settings.currency}</span>
                                <input type="number" class="form-input item-price-input" data-id="${item.id}" value="${item.price}" style="width: 80px; padding: 0.4rem;">
                                <button onclick="deleteMenuItem('${item.id}')" style="background:transparent; border:none; color: #ef4444; cursor:pointer; padding: 0.3rem;" title="Delete Item">
                                    <i class="fa-solid fa-trash-can"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                    <input type="file" id="update-item-image-input" accept="image/*" style="display:none;">
                </div>
                <button id="save-prices-btn" class="btn-primary" style="width: 100%; justify-content: center; background: var(--bg-tertiary); color: var(--text-primary); border: 1px solid var(--border);">
                    Update Prices
                </button>
            </div>
        </div>

        <div class="data-card" style="margin-top: 2rem; padding: 1.5rem; border-color: #ef444433;">
            <h3 style="color: #ef4444; margin-bottom: 0.5rem;">Danger Zone</h3>
            <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Warning: Clearing all records is irreversible.</p>
            <button onclick="clearAllData()" class="btn-primary" style="background: transparent; border: 1px solid #ef4444; color: #ef4444;">
                Clear All Local Data
            </button>
        </div>
    `;

    document.getElementById('save-settings-btn').onclick = () => {
        settings.shopName = document.getElementById('set-shop-name').value;
        settings.personName = document.getElementById('set-person-name').value;
        settings.currency = document.getElementById('set-currency').value;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        triggerBackup(); // SYNC TO HARD DRIVE
        showNotification('Settings updated!', 'success');
        init(); // Refresh UI
    };

    document.getElementById('save-prices-btn').onclick = () => {
        document.querySelectorAll('.item-price-input').forEach(input => {
            const id = input.getAttribute('data-id');
            const newPrice = parseFloat(input.value);
            const menuItem = settings.menu.find(m => m.id === id);
            if (menuItem) menuItem.price = newPrice;
        });
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        triggerBackup(); // SYNC TO HARD DRIVE
        showNotification('Prices updated!', 'success');
    };

    const addBtn = document.getElementById('add-new-item-btn');
    const imageInput = document.getElementById('new-item-image');
    let selectedImageBase64 = null;

    if (imageInput) {
        imageInput.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    selectedImageBase64 = event.target.result;
                    document.getElementById('add-modal-preview-content').innerHTML = `
                        <img src="${selectedImageBase64}" style="width:100%; height:100%; object-fit:cover;">
                    `;
                };
                reader.readAsDataURL(file);
            }
        };
    }

    if (addBtn) {
        addBtn.onclick = () => {
            const name = document.getElementById('new-item-name').value.trim();
            const price = parseFloat(document.getElementById('new-item-price').value);
            if(!name || isNaN(price)) {
                showNotification('Enter valid name and price', 'error');
                return;
            }
            const newId = name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now();
            settings.menu.push({ 
                id: newId, 
                name: name, 
                price: price,
                image: selectedImageBase64 
            });
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
            triggerBackup();
            showNotification('Item added!', 'success');
            renderPage('settings');
        };
    }

    // Existing Item Image Update Logic
    const updateInput = document.getElementById('update-item-image-input');
    let targetItemId = null;

    window.triggerItemImageUpdate = (id) => {
        targetItemId = id;
        updateInput.click();
    };

    updateInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file && targetItemId) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const base64 = event.target.result;
                const item = settings.menu.find(m => m.id === targetItemId);
                if (item) {
                    item.image = base64;
                    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
                    triggerBackup();
                    showNotification('Image updated!', 'success');
                    renderPage('settings');
                }
            };
            reader.readAsDataURL(file);
        }
    };
}

// --- Helpers ---

window.generateMonthlyTxtBill = (customerName, month, filteredBills) => {
    let grandTotal = 0;
    let txt = `======================================\n`;
    txt += `       MONTHLY STATEMENT\n`;
    txt += `          ${settings.shopName.toUpperCase()}\n`;
    txt += `======================================\n`;
    txt += `Customer: ${customerName}\n`;
    txt += `Month: ${month || 'All Time'}\n`;
    txt += `Generated on: ${new Date().toLocaleDateString()}\n`;
    txt += `--------------------------------------\n`;
    
    // Sort chronologically (oldest first) for statement flow
    filteredBills.slice().reverse().forEach(b => {
        const sessionLabel = b.session ? b.session.replace(/[^\x00-\x7F]/g, '').trim() : '';
        txt += `\n[ ${b.date} ]  ${b.time || ''}  ${sessionLabel}\n`;
        Object.entries(b.items).forEach(([id, qty]) => {
            const item = settings.menu.find(m => m.id === id);
            const name = item ? item.name : id;
            const itemTotal = qty * (item ? item.price : 0);
            txt += ` - ${name} (x${qty}) : ${settings.currency}${itemTotal}\n`;
        });
        txt += ` >> Daily Total: ${settings.currency}${b.total}\n`;
        grandTotal += b.total;
    });
    
    txt += `\n--------------------------------------\n`;
    txt += `TOTAL AMOUNT DUE:       ${settings.currency}${grandTotal}\n`;
    txt += `======================================\n`;
    
    const blob = new Blob([txt], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `Bill_${customerName.replace(/\s+/g, '_')}_${month || 'AllTime'}.txt`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

function showNotification(msg, type = 'success') {
    const root = document.getElementById('notification-root');
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed; top: 2rem; right: 2rem; padding: 1rem 2rem;
        background: ${type === 'success' ? '#10b981' : '#ef4444'};
        color: white; border-radius: 8px; font-weight: 600;
        z-index: 1000; box-shadow: 0 10px 15px rgba(0,0,0,0.3);
        animation: slideIn 0.3s ease forwards;
    `;
    toast.textContent = msg;
    root.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add animation styles dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
`;
document.head.appendChild(style);

window.deleteBill = (id) => {
    if(confirm('Delete this record?')) {
        bills = bills.filter(b => b.id !== id);
        localStorage.setItem(APP_DATA_KEY, JSON.stringify(bills));
        triggerBackup(); // SYNC TO HARD DRIVE
        renderPage('records');
    }
};

window.deleteMenuItem = (id) => {
    if(confirm('Delete this menu item?')) {
        settings.menu = settings.menu.filter(m => m.id !== id);
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        triggerBackup(); // SYNC TO HARD DRIVE
        showNotification('Item deleted!', 'success');
        renderPage('settings');
    }
};

window.clearAllData = () => {
    if(confirm('URGENT: This will delete ALL history. Proceed?')) {
        localStorage.removeItem(APP_DATA_KEY);
        bills = [];
        if (window.backupAPI) window.backupAPI.clearBackup(); // WIPE HARD DRIVE BACKUP TOO
        renderPage('dashboard');
    }
};

function exportToCSV() {
    if(bills.length === 0) return;
    let csv = 'Date,Time,Customer,Total,Items\n';
    bills.forEach(b => {
        const itemStr = Object.entries(b.items).map(([id, qty]) => `${id}:${qty}`).join(';');
        csv += `${b.date},${b.time},${b.customerName || 'Walk-in'},${b.total},${itemStr}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `F5_Cafe_Report_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Start the App
init();
