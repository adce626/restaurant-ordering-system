/**
 * لوحة المطبخ - راناغور
 * Realtime subscriptions, connection status, notifications, status validation
 */

let orders = [];
let waiterCalls = [];
let searchQuery = '';
let activeMobileColumn = 'received';
let unreadNewOrders = 0;
let realtimeChannel = null;
let isConnected = true;
let lastFetchTime = 0;

const STATUS_LABELS = {
    'received': 'مستلم',
    'preparing': 'قيد التحضير',
    'ready': 'جاهز',
    'served': 'تم التقديم',
    'cancelled': 'ملغي'
};

const VALID_TRANSITIONS = {
    'received': ['preparing', 'cancelled'],
    'preparing': ['ready', 'cancelled'],
    'ready': ['served'],
    'served': [],
    'cancelled': []
};

const DOM = {};

function cacheDOMElements() {
    DOM.lists = {
        'received': document.getElementById('list-received'),
        'preparing': document.getElementById('list-preparing'),
        'ready': document.getElementById('list-ready'),
        'served': document.getElementById('list-served')
    };
    DOM.counts = {
        'received': document.getElementById('count-received'),
        'preparing': document.getElementById('count-preparing'),
        'ready': document.getElementById('count-ready'),
        'served': document.getElementById('count-served')
    };
    DOM.mobileCounts = {
        'received': document.getElementById('mobile-count-received'),
        'preparing': document.getElementById('mobile-count-preparing'),
        'ready': document.getElementById('mobile-count-ready'),
        'served': document.getElementById('mobile-count-served')
    };
    DOM.notificationSound = document.getElementById('orderSound');
    DOM.orderSearch = document.getElementById('orderSearch');
    DOM.clearSearch = document.getElementById('clearSearch');
    DOM.mobileTabs = document.querySelectorAll('.mobile-tab');
    DOM.columns = document.querySelectorAll('.order-column');
    DOM.serviceAlerts = document.getElementById('serviceAlerts');
    DOM.manualRefresh = document.getElementById('manualRefresh');
    DOM.connectionStatus = document.getElementById('connectionStatus');
    DOM.connectionText = document.getElementById('connectionText');
    DOM.unreadBadge = document.getElementById('unreadBadge');
    DOM.soundToggle = document.getElementById('soundToggle');
}

async function init() {
    cacheDOMElements();
    setupEventListeners();
    NotificationSystem.init();

    await Promise.all([
        fetchActiveOrders(),
        fetchWaiterCalls()
    ]);

    setupRealtime();
    startAutoTimeUpdate();
    renderDashboard();

    if (window.lucide) lucide.createIcons();
}

function setupEventListeners() {
    if (DOM.orderSearch) {
        DOM.orderSearch.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase();
            if (DOM.clearSearch) DOM.clearSearch.classList.toggle('hidden', !searchQuery);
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

    if (DOM.mobileTabs) {
        DOM.mobileTabs.forEach(tab => {
            tab.addEventListener('click', () => switchMobileColumn(tab.dataset.column));
        });
    }

    if (DOM.manualRefresh) {
        DOM.manualRefresh.addEventListener('click', () => {
            DOM.manualRefresh.classList.add('refreshing');
            fullSync().finally(() => {
                setTimeout(() => DOM.manualRefresh.classList.remove('refreshing'), 500);
            });
        });
    }

    if (DOM.soundToggle) {
        DOM.soundToggle.addEventListener('click', () => {
            const enabled = !NotificationSystem.isAudioEnabled();
            NotificationSystem.toggleAudio(enabled);
            DOM.soundToggle.textContent = enabled ? '🔊' : '🔇';
            DOM.soundToggle.title = enabled ? 'إيقاف الصوت' : 'تشغيل الصوت';
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            fullSync();
            setupRealtime();
        }
    });

    window.addEventListener('focus', () => {
        if (document.visibilityState === 'visible') {
            fullSync();
        }
    });

    window.addEventListener('online', () => {
        setConnectionStatus(true);
        fullSync();
    });

    window.addEventListener('offline', () => {
        setConnectionStatus(false);
    });

    document.addEventListener('click', () => {
        if (NotificationSystem.isAudioEnabled()) {
            const audio = new Audio();
            audio.volume = 0;
            audio.play().then(() => audio.pause()).catch(() => {});
        }
    }, { once: true });
}

async function fullSync() {
    await Promise.all([fetchActiveOrders(), fetchWaiterCalls()]);
    setupRealtime();
}

function setConnectionStatus(connected) {
    isConnected = connected;
    if (DOM.connectionStatus) {
        DOM.connectionStatus.classList.toggle('hidden', connected);
    }
}

function switchMobileColumn(columnId) {
    activeMobileColumn = columnId;
    if (DOM.mobileTabs) {
        DOM.mobileTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.column === columnId));
    }
    if (DOM.columns) {
        DOM.columns.forEach(col => col.classList.toggle('active', col.id === `column-${columnId}`));
    }
}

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
        lastFetchTime = Date.now();
        setConnectionStatus(true);
        renderDashboard();
    } catch (err) {
        console.error('خطأ في جلب الطلبات:', err.message);
        if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
            setConnectionStatus(false);
        }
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

function setupRealtime() {
    if (realtimeChannel) {
        supabaseClient.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabaseClient
        .channel('kitchen-realtime')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'orders'
        }, (payload) => handleOrderUpdate(payload))
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'waiter_calls'
        }, (payload) => handleWaiterUpdate(payload))
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                setConnectionStatus(true);
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                setConnectionStatus(false);
                setTimeout(() => setupRealtime(), 5000);
            }
        });
}

function handleOrderUpdate(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    if (eventType === 'INSERT') {
        const existing = orders.find(o => o.id === newRecord.id);
        if (!existing) {
            orders.unshift(newRecord);
            unreadNewOrders++;
            updateUnreadBadge();
            NotificationSystem.showNewOrderNotification(newRecord.order_number, newRecord.table_number);
        }
    } else if (eventType === 'UPDATE') {
        const index = orders.findIndex(o => o.id === newRecord.id);
        if (index !== -1) {
            orders[index] = newRecord;
            NotificationSystem.showStatusUpdateNotification(newRecord.order_number, newRecord.status);
        } else {
            orders.unshift(newRecord);
        }
    } else if (eventType === 'DELETE') {
        orders = orders.filter(o => o.id !== oldRecord.id);
    }

    renderDashboard();
}

function handleWaiterUpdate(payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    if (eventType === 'INSERT') {
        if (newRecord.status === 'pending') {
            waiterCalls.push(newRecord);
            NotificationSystem.showWaiterCallNotification(newRecord.table_number);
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

function updateUnreadBadge() {
    if (DOM.unreadBadge) {
        DOM.unreadBadge.textContent = unreadNewOrders;
        DOM.unreadBadge.classList.toggle('hidden', unreadNewOrders === 0);
    }
}

function clearUnreadBadge() {
    unreadNewOrders = 0;
    if (DOM.unreadBadge) DOM.unreadBadge.classList.add('hidden');
}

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

function renderDashboard() {
    let filteredOrders = orders;
    if (searchQuery) {
        filteredOrders = orders.filter(o => {
            const tableNum = (o.table_number || '').toString();
            const orderNum = (o.order_number || '').toString();

            const tableMatch = tableNum.includes(searchQuery) ||
                `table ${tableNum}`.toLowerCase().includes(searchQuery) ||
                `t${tableNum}`.toLowerCase().includes(searchQuery);

            const orderMatch = orderNum.toLowerCase().includes(searchQuery);

            let foodMatch = false;
            try {
                const items = typeof o.items === 'string' ? JSON.parse(o.items) : o.items;
                if (Array.isArray(items)) {
                    foodMatch = items.some(item =>
                        (item.name && item.name.toLowerCase().includes(searchQuery))
                    );
                }
            } catch (e) {}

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
                    if (!card) return;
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

function fixImagePath(path) {
    if (!path) return '';
    if (path.startsWith('assets/')) return '../' + path;
    return path;
}

function createOrderCard(order) {
    const timeInfo = getTimeInfo(order.created_at);
    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;

    let actionBtn = '';
    const validNext = VALID_TRANSITIONS[order.status] || [];

    if (validNext.includes('preparing')) {
        actionBtn = `<button class="btn-kitchen btn-next" onclick="updateStatus(${order.id}, 'preparing')">بدء التحضير</button>`;
    } else if (validNext.includes('ready')) {
        actionBtn = `<button class="btn-kitchen btn-finish" onclick="updateStatus(${order.id}, 'ready')">جاهز</button>`;
    } else if (validNext.includes('served')) {
        actionBtn = `<button class="btn-kitchen btn-serve" onclick="updateStatus(${order.id}, 'served')">تقديم</button>`;
    } else if (order.status === 'served') {
        actionBtn = `<span class="served-badge">تم التقديم <i data-lucide="check-circle"></i></span>`;
    } else if (order.status === 'cancelled') {
        actionBtn = `<span class="served-badge cancelled">ملغي</span>`;
    }

    const statusUpdates = [];
    if (order.status_updated_at && order.status_updated_at !== order.created_at) {
        const timeSinceStatus = getTimeInfo(order.status_updated_at);
        statusUpdates.push(`<span class="status-since">آخر تحديث: ${timeSinceStatus.label}</span>`);
    }

    return `
        <article class="kitchen-card ${timeInfo.class}" data-order-id="${order.id}">
            <div class="card-header">
                <span class="order-id">#${order.order_number || order.id}</span>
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
            ${order.instructions ? `<div class="card-instructions">"${escapeHTML(order.instructions)}"</div>` : ''}
            <div class="card-footer">
                <div class="time-section">
                    <span class="time-elapsed ${timeInfo.textClass}">
                        <span class="time-icon"><i data-lucide="clock"></i></span> ${timeInfo.label}
                    </span>
                    ${statusUpdates.join('')}
                </div>
                <div class="card-actions">
                    ${actionBtn}
                </div>
            </div>
        </article>
    `;
}

function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function getTimeInfo(timestamp) {
    if (!timestamp) return { label: 'غير معروف', textClass: '', class: '' };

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

async function updateStatus(id, newStatus) {
    const order = orders.find(o => o.id === id);
    if (!order) return;

    const validNext = VALID_TRANSITIONS[order.status] || [];
    if (!validNext.includes(newStatus)) {
        console.warn(`لا يمكن الانتقال من ${order.status} إلى ${newStatus}`);
        return;
    }

    const prevStatus = order.status;
    order.status = newStatus;
    order.status_updated_at = new Date().toISOString();
    renderDashboard();

    try {
        const { error } = await supabaseClient
            .from('orders')
            .update({
                status: newStatus,
                status_updated_at: new Date().toISOString()
            })
            .eq('id', id);

        if (error) throw error;
    } catch (err) {
        console.error('فشل التحديث:', err);
        order.status = prevStatus;
        delete order.status_updated_at;
        renderDashboard();
    }
}

let autoTimeInterval = null;

function startAutoTimeUpdate() {
    if (autoTimeInterval) clearInterval(autoTimeInterval);
    autoTimeInterval = setInterval(() => {
        document.querySelectorAll('.time-elapsed').forEach(el => {
            const card = el.closest('.kitchen-card');
            if (!card) return;
            const orderId = card.dataset.orderId;
            const order = orders.find(o => String(o.id) === String(orderId));
            if (order && order.created_at) {
                const timeInfo = getTimeInfo(order.created_at);
                const newTimeHtml = `<span class="time-icon"><i data-lucide="clock"></i></span> ${timeInfo.label}`;
                if (el.innerHTML !== newTimeHtml) {
                    el.innerHTML = newTimeHtml;
                    el.className = `time-elapsed ${timeInfo.textClass}`;
                }
            }
        });
    }, 60000);
}

window.updateStatus = updateStatus;
window.resolveServiceAlert = resolveServiceAlert;
window.clearUnreadBadge = clearUnreadBadge;

document.addEventListener('DOMContentLoaded', init);
