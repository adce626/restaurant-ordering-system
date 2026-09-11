/**
 * لوحة المطبخ - راناغور
 * تتبع الطلبات بالوقت الفعلي، تحديث الحالة، البحث، واجهة الموبايل
 */

// الحالة
let orders = [];
let waiterCalls = [];
let searchQuery = '';
let activeMobileColumn = 'received';

// عناصر DOM
const DOM = {
    lists: {
        'received': document.getElementById('list-received'),
        'preparing': document.getElementById('list-preparing'),
        'ready': document.getElementById('list-ready'),
        'served': document.getElementById('list-served')
    },
    counts: {
        'received': document.getElementById('count-received'),
        'preparing': document.getElementById('count-preparing'),
        'ready': document.getElementById('count-ready'),
        'served': document.getElementById('count-served')
    },
    mobileCounts: {
        'received': document.getElementById('mobile-count-received'),
        'preparing': document.getElementById('mobile-count-preparing'),
        'ready': document.getElementById('mobile-count-ready'),
        'served': document.getElementById('mobile-count-served')
    },
    notificationSound: document.getElementById('orderSound'),
    orderSearch: document.getElementById('orderSearch'),
    clearSearch: document.getElementById('clearSearch'),
    mobileTabs: document.querySelectorAll('.mobile-tab'),
    columns: document.querySelectorAll('.order-column'),
    serviceAlerts: document.getElementById('serviceAlerts'),
    manualRefresh: document.getElementById('manualRefresh')
};

// تسميات الحالة بالعربية
const STATUS_LABELS = {
    'received': 'مستلم',
    'preparing': 'قيد التحضير',
    'ready': 'جاهز',
    'served': 'تم التقديم'
};

/**
 * تهيئة اللوحة
 */
async function init() {
    setupEventListeners();
    await Promise.all([
        fetchActiveOrders(),
        fetchWaiterCalls()
    ]);
    setupRealtime();

    // حلقة المزامنة في الخلفية
    setInterval(async () => {
        await Promise.all([
            fetchActiveOrders(),
            fetchWaiterCalls()
        ]);
        renderDashboard();
    }, 2000);

    renderDashboard();
    if (window.lucide) lucide.createIcons();
}

/**
 * إعداد مستمعي الأحداث
 */
function setupEventListeners() {
    if (DOM.orderSearch) {
        DOM.orderSearch.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase();
            if (DOM.clearSearch) {
                DOM.clearSearch.classList.toggle('hidden', !searchQuery);
            }
            renderDashboard();
        });
    }

    if (DOM.clearSearch) {
        DOM.clearSearch.addEventListener('click', () => {
            DOM.orderSearch.value = '';
            searchQuery = '';
            DOM.clearSearch.classList.add('hidden');
            renderDashboard();
        });
    }

    DOM.mobileTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const columnId = tab.dataset.column;
            switchMobileColumn(columnId);
        });
    });

    if (DOM.manualRefresh) {
        DOM.manualRefresh.addEventListener('click', () => {
            DOM.manualRefresh.classList.add('refreshing');
            Promise.all([
                fetchActiveOrders(),
                fetchWaiterCalls()
            ]).finally(() => {
                setTimeout(() => DOM.manualRefresh.classList.remove('refreshing'), 500);
            });
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            Promise.all([
                fetchActiveOrders(),
                fetchWaiterCalls()
            ]);
            setupRealtime();
        }
    });

    window.addEventListener('focus', () => {
        if (document.visibilityState === 'visible') {
            fetchActiveOrders();
            fetchWaiterCalls();
        }
    });
}

/**
 * تبديل عمود الموبايل
 */
function switchMobileColumn(columnId) {
    activeMobileColumn = columnId;

    DOM.mobileTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.column === columnId);
    });

    DOM.columns.forEach(col => {
        col.classList.toggle('active', col.id === `column-${columnId}`);
    });
}

/**
 * جلب الطلبات النشطة
 */
async function fetchActiveOrders() {
    try {
        const { data: activeData, error: activeError } = await supabaseClient
            .from('orders')
            .select('*')
            .in('status', ['received', 'preparing', 'ready'])
            .order('created_at', { ascending: true });

        if (activeError) throw activeError;

        const { data: servedData, error: servedError } = await supabaseClient
            .from('orders')
            .select('*')
            .eq('status', 'served')
            .order('created_at', { ascending: false })
            .limit(15);

        if (servedError) throw servedError;

        const allOrders = [...(activeData || []), ...(servedData || [])];
        const uniqueOrders = [];
        const seenIds = new Set();

        allOrders.forEach(o => {
            if (!seenIds.has(o.id)) {
                uniqueOrders.push(o);
                seenIds.add(o.id);
            }
        });

        orders = uniqueOrders;
        renderDashboard();
    } catch (err) {
        console.error('خطأ في جلب الطلبات:', err.message);
    }
}

async function fetchWaiterCalls() {
    try {
        const { data, error } = await supabaseClient
            .from('waiter_calls')
            .select('*')
            .eq('status', 'pending')
            .order('created_at', { ascending: true });

        if (error) throw error;
        waiterCalls = data || [];
        renderServiceAlerts();
    } catch (err) {
        console.error('خطأ في جلب نداءات النادل:', err.message);
    }
}

/**
 * إعداد الاتصال بالوقت الفعلي
 */
let pollingInterval = null;

function setupRealtime() {
    supabaseClient.removeAllChannels();

    const ordersChannel = supabaseClient
        .channel('kitchen-orders')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'orders'
        }, (payload) => {
            handleOrderUpdate(payload);
        })
        .subscribe((status) => {});

    const waiterChannel = supabaseClient
        .channel('waiter-calls')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'waiter_calls'
        }, (payload) => {
            handleWaiterUpdate(payload);
        })
        .subscribe((status) => {});
}

function startPollingFallback() {}

/**
 * معالجة تحديثات النادل
 */
function handleWaiterUpdate(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    if (eventType === 'INSERT') {
        if (newRecord.status === 'pending') {
            waiterCalls.push(newRecord);
            playNotification();
        }
    } else if (eventType === 'UPDATE') {
        if (newRecord.status === 'resolved') {
            waiterCalls = waiterCalls.filter(c => c.id !== newRecord.id);
        } else {
            const index = waiterCalls.findIndex(c => c.id === newRecord.id);
            if (index !== -1) waiterCalls[index] = newRecord;
        }
    } else if (eventType === 'DELETE') {
        waiterCalls = waiterCalls.filter(c => c.id !== oldRecord.id);
    }

    renderServiceAlerts();
}

/**
 * عرض تنبيهات الخدمة
 */
function renderServiceAlerts() {
    if (!DOM.serviceAlerts) return;

    if (waiterCalls.length === 0) {
        DOM.serviceAlerts.classList.add('hidden');
        DOM.serviceAlerts.innerHTML = '';
        return;
    }

    DOM.serviceAlerts.classList.remove('hidden');
    DOM.serviceAlerts.innerHTML = waiterCalls.map(call => `
        <div class="service-alert" data-call-id="${call.id}">
            <span class="alert-icon"><i data-lucide="bell"></i></span>
            <span class="alert-text">الطاولة ${call.table_number} تستدعي النادل!</span>
            <button class="btn-resolve-alert" onclick="resolveServiceAlert('${call.id}')">تم التعامل</button>
        </div>
    `).join('');

    if (window.lucide) lucide.createIcons();
}

/**
 * حل تنبيه الخدمة
 */
async function resolveServiceAlert(id) {
    try {
        waiterCalls = waiterCalls.filter(c => c.id !== id);
        renderServiceAlerts();

        const { error } = await supabaseClient
            .from('waiter_calls')
            .update({ status: 'resolved' })
            .eq('id', id);

        if (error) throw error;
    } catch (err) {
        console.error('فشل الحل:', err);
        fetchWaiterCalls();
    }
}

/**
 * معالجة تحديثات الطلبات
 */
function handleOrderUpdate(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    if (eventType === 'INSERT') {
        if (!orders.find(o => o.id === newRecord.id)) {
            orders.unshift(newRecord);
            playNotification();
        }
    } else if (eventType === 'UPDATE') {
        const index = orders.findIndex(o => o.id === newRecord.id);
        if (index !== -1) orders[index] = newRecord;
        else orders.unshift(newRecord);
    } else if (eventType === 'DELETE') {
        orders = orders.filter(o => o.id !== oldRecord.id);
    }

    renderDashboard();
}

/**
 * عرض لوحة التحكم
 */
function renderDashboard() {
    let filteredOrders = orders;
    if (searchQuery) {
        filteredOrders = orders.filter(o => {
            const tableNum = (o.table_number || '').toString();
            const orderNum = (o.order_number || '').toString();

            const tableMatch = tableNum.includes(searchQuery) ||
                `table ${tableNum}`.toLowerCase().includes(searchQuery) ||
                `t${tableNum}`.toLowerCase().includes(searchQuery);

            const orderMatch = orderNum.includes(searchQuery);

            let foodMatch = false;
            try {
                const items = typeof o.items === 'string' ? JSON.parse(o.items) : o.items;
                if (Array.isArray(items)) {
                    foodMatch = items.some(item =>
                        (item.name && item.name.toLowerCase().includes(searchQuery))
                    );
                }
            } catch (e) {
                console.error("خطأ في تحليل الأطباق:", e);
            }

            return tableMatch || orderMatch || foodMatch;
        });
    }

    const groups = {
        'received': filteredOrders.filter(o => o.status === 'received').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
        'preparing': filteredOrders.filter(o => o.status === 'preparing').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
        'ready': filteredOrders.filter(o => o.status === 'ready').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
        'served': filteredOrders.filter(o => o.status === 'served').sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10)
    };

    let activeTotal = 0;
    Object.keys(groups).forEach(status => {
        const count = groups[status].length;
        if (DOM.counts[status]) DOM.counts[status].textContent = count;
        if (DOM.mobileCounts[status]) DOM.mobileCounts[status].textContent = count;
        if (status !== 'served') activeTotal += count;

        if (DOM.lists[status]) {
            const listEl = DOM.lists[status];
            const newOrders = groups[status];

            const newIds = newOrders.map(o => o.id).join(',');
            const currentIds = Array.from(listEl.children).map(child => child.dataset.orderId).join(',');

            if (newIds !== currentIds) {
                listEl.innerHTML = newOrders.map(o => createOrderCard(o)).join('');
            } else {
                newOrders.forEach((order, idx) => {
                    const card = listEl.children[idx];
                    const timeInfo = getTimeInfo(order.created_at);
                    const timeEl = card.querySelector('.time-elapsed');
                    if (timeEl) {
                        const newTimeHtml = `<span class="time-icon"><i data-lucide="clock"></i></span> ${timeInfo.label}`;
                        if (timeEl.innerHTML !== newTimeHtml) {
                            timeEl.innerHTML = newTimeHtml;
                            timeEl.className = `time-elapsed ${timeInfo.textClass}`;
                        }
                    }
                });
            }
        }
    });

    if (window.lucide) lucide.createIcons();
}

/**
 * مسار الألوان
 */
function fixImagePath(path) {
    if (!path) return '';
    if (path.startsWith('assets/')) {
        return '../' + path;
    }
    return path;
}

/**
 * إنشاء بطاقة طلب
 */
function createOrderCard(order) {
    const timeInfo = getTimeInfo(order.created_at);
    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;

    let actionBtn = '';
    if (order.status === 'received') {
        actionBtn = `<button class="btn-kitchen btn-next" onclick="updateStatus('${order.id}', 'preparing')">بدء التحضير</button>`;
    } else if (order.status === 'preparing') {
        actionBtn = `<button class="btn-kitchen btn-finish" onclick="updateStatus('${order.id}', 'ready')">جاهز</button>`;
    } else if (order.status === 'ready') {
        actionBtn = `<button class="btn-kitchen btn-serve" onclick="updateStatus('${order.id}', 'served')">تقديم</button>`;
    } else {
        actionBtn = `<span class="served-badge">تم التقديم <i data-lucide="check-circle"></i></span>`;
    }

    return `
        <article class="kitchen-card ${timeInfo.class}" data-order-id="${order.id}">
            <div class="card-header">
                <span class="order-id">#${order.order_number}</span>
                <span class="table-badge">الطاولة ${order.table_number}</span>
            </div>
            <div class="card-items">
                ${items.map(item => `
                    <div class="card-item-row">
                        <div class="item-name-wrapper">
                            ${item.image ? `<img src="${fixImagePath(item.image)}" alt="${item.name}" class="kitchen-item-thumb">` : `<span class="item-emoji">${item.emoji || '🍽️'}</span>`}
                            <span>${item.name}</span>
                        </div>
                        <span class="item-qty">x${item.qty}</span>
                    </div>
                `).join('')}
            </div>
            ${order.instructions ? `<div class="card-instructions">"${order.instructions}"</div>` : ''}
            <div class="card-footer">
                <span class="time-elapsed ${timeInfo.textClass}">
                    <span class="time-icon"><i data-lucide="clock"></i></span> ${timeInfo.label}
                </span>
                <div class="card-actions">
                    ${actionBtn}
                </div>
            </div>
        </article>
    `;
}

/**
 * معلومات الوقت
 */
function getTimeInfo(timestamp) {
    const diffMs = new Date() - new Date(timestamp);
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    let label = '';
    if (days > 0) {
        label = `منذ ${days} يوم`;
    } else if (hours > 0) {
        label = `منذ ${hours} ساعة`;
    } else if (mins < 1) {
        label = 'الآن';
    } else {
        label = `منذ ${mins} دقيقة`;
    }

    let textClass = '';
    if (mins >= 15) textClass = 'time-danger';
    else if (mins >= 10) textClass = 'time-warning';

    return { label, textClass, class: '' };
}

/**
 * تحديث حالة الطلب
 */
async function updateStatus(id, newStatus) {
    try {
        const o = orders.find(o => o.id === id);
        if (o) o.status = newStatus;
        renderDashboard();

        const { error } = await supabaseClient
            .from('orders')
            .update({ status: newStatus })
            .eq('id', id);

        if (error) throw error;
    } catch (err) {
        console.error('فشل التحديث:', err);
        await fetchActiveOrders();
    }
}

function playNotification() {
    if (DOM.notificationSound) {
        DOM.notificationSound.play().catch(() => {});
    }
}

window.updateStatus = updateStatus;

document.addEventListener('DOMContentLoaded', init);
