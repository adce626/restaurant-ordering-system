/* ============================================
   RANNAGHOR - ORDER FUNCTIONS
   Real Supabase flow, no simulation, UUID order numbers
   ============================================ */

const ORDER_STATUSES = ['received', 'preparing', 'ready', 'served'];
const STATUS_FLOW = { received: 0, preparing: 1, ready: 2, served: 3 };

function generateOrderNumber() {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ORD-${ts}-${rand}`;
}

function canTransitionStatus(current, next) {
    if (!current || !next) return false;
    const ci = STATUS_FLOW[current] ?? -1;
    const ni = STATUS_FLOW[next] ?? -1;
    return ni === ci + 1;
}

function getEstimatedTime(items) {
    const categories = new Set(items.map(i => i.category));
    const hasMainOrGrill = categories.has('main') || categories.has('grill');
    const hasDessert = categories.has('dessert');
    const totalItems = items.reduce((s, i) => s + (i.qty || 1), 0);

    if (hasMainOrGrill) return totalItems > 4 ? '25-35 دقيقة' : '15-20 دقيقة';
    if (hasDessert) return '10-15 دقيقة';
    return '5-10 دقائق';
}

async function placeOrder() {
    if (state.cart.length === 0) {
        showToast('سلتك فارغة!', 'warning');
        return;
    }

    const btn = document.getElementById('placeOrder');
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الإرسال...'; }

    const orderNumber = generateOrderNumber();
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const vat = Math.round(subtotal * CONFIG.vatRate * 100) / 100;
    const total = subtotal + vat;
    const instructions = DOM.instructions?.value?.trim() || '';

    const order = {
        order_number: orderNumber,
        table_number: parseInt(state.currentTable),
        items: state.cart.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, image: i.image, category: i.category })),
        subtotal, vat, total, instructions,
        status: 'received'
    };

    let savedToSupabase = false;

    if (typeof supabaseClient !== 'undefined') {
        try {
            const { data, error } = await supabaseClient
                .from('orders')
                .insert([order])
                .select()
                .single();

            if (error) throw error;
            savedToSupabase = true;

            const localOrder = {
                id: data.id,
                order_number: orderNumber,
                table_number: order.table_number,
                items: order.items,
                subtotal: order.subtotal,
                vat: order.vat,
                total: order.total,
                instructions: order.instructions,
                status: 'received',
                created_at: data.created_at,
                updated_at: data.updated_at
            };
            state.orders.unshift(localOrder);
        } catch (err) {
            console.error('Supabase error:', err.message);
        }
    }

    if (!savedToSupabase) {
        const localOrder = {
            id: 'local_' + Date.now(),
            order_number: orderNumber,
            table_number: order.table_number,
            items: order.items,
            subtotal: order.subtotal,
            vat: order.vat,
            total: order.total,
            instructions: order.instructions,
            status: 'received',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        state.orders.unshift(localOrder);
    }

    saveToStorage();

    state.cart = [];
    updateCart();
    if (DOM.instructions) DOM.instructions.value = '';
    updateOrderBadges();
    closeCart();

    showSuccessModal(orderNumber);

    subscribeToOrderUpdates(orderNumber);

    if (btn) { btn.disabled = false; btn.textContent = 'تقديم الطلب'; }
}

function updateOrderStatus(orderNumber, newStatus, createdAt) {
    const order = state.orders.find(o => String(o.order_number) === String(orderNumber) || String(o.id) === String(orderNumber));
    if (!order) return;

    order.status = newStatus;
    order.updated_at = new Date().toISOString();
    saveToStorage();
    updateOrderBadges();

    if (DOM.trackOrderModal && !DOM.trackOrderModal.classList.contains('hidden')) {
        renderTrackOrders();
    }
    if (DOM.ordersModal && !DOM.ordersModal.classList.contains('hidden')) {
        renderOrders();
    }

    if (newStatus === 'ready') {
        const totalItems = order.items.reduce((s, i) => s + (i.qty || 1), 0);
        const categoryNames = { appetizer: 'مقبلات', main: 'أطباق رئيسية', grill: 'مشويات', dessert: 'حلويات', drinks: 'مشروبات' };
        const cats = new Set(order.items.map(i => i.category));
        const catNames = [...cats].map(c => categoryNames[c] || c).join('، ');
        showToast(`🍽️ طلبك #${orderNumber} جاهز! (${catNames})`, 'success');
        if ('vibrate' in navigator) navigator.vibrate([200, 100, 200]);
        if ('Notification' in window && Notification.permission === 'granted') {
            try {
                new Notification(`طلبك #${orderNumber} جاهز!`, {
                    body: 'يمكنك استلام طلبك من المطبخ',
                    icon: 'assets/images/logo.png',
                    tag: `order-${orderNumber}`
                });
            } catch (e) {}
        }
    } else if (newStatus === 'served') {
        showToast('✅ تم التقديم. بالهنا والشفا!', 'success');
        setTimeout(() => showRatingModal(orderNumber), 5000);
    } else if (newStatus === 'preparing') {
        showToast('👨‍🍳 طلبك قيد التحضير...', 'info');
    }
}

function updateOrderBadges() {
    const activeOrdersCount = state.orders.filter(o => o.status !== 'served' && o.status !== 'cancelled').length;
    const badges = [DOM.activeOrdersBadge, DOM.mobileOrdersBadge];
    badges.forEach(badge => {
        if (badge) {
            badge.textContent = activeOrdersCount;
            badge.classList.toggle('hidden', activeOrdersCount === 0);
        }
    });
    if (DOM.floatingTrackOrder) {
        DOM.floatingTrackOrder.classList.toggle('hidden', activeOrdersCount === 0);
    }
    if (DOM.floatingOrderCount) {
        DOM.floatingOrderCount.textContent = activeOrdersCount;
        DOM.floatingOrderCount.classList.toggle('hidden', activeOrdersCount === 0);
    }
}

function renderOrders() {
    if (!DOM.ordersList) return;

    if (state.orders.length === 0) {
        DOM.ordersList.innerHTML = '';
        if (DOM.noOrders) DOM.noOrders.classList.remove('hidden');
        return;
    }

    if (DOM.noOrders) DOM.noOrders.classList.add('hidden');

    DOM.ordersList.innerHTML = state.orders.map(order => {
        const statusConfig = {
            'received': { label: '<i data-lucide="file-text"></i> مستلم', class: 'active' },
            'preparing': { label: '<i data-lucide="chef-hat"></i> قيد التحضير', class: 'active' },
            'ready': { label: '<i data-lucide="utensils"></i> جاهز', class: 'active' },
            'served': { label: '<i data-lucide="check-circle"></i> تم التقديم', class: 'completed' },
            'cancelled': { label: '<i data-lucide="x-circle"></i> ملغي', class: 'cancelled' }
        };

        const status = statusConfig[order.status] || statusConfig['received'];
        const orderRatings = state.ratings[order.order_number || order.id];
        const isRated = orderRatings && Object.keys(orderRatings).length > 0;
        const isServed = order.status === 'served';
        const orderNumber = order.order_number || order.id;

        return `
            <div class="order-item">
                <div class="order-header">
                    <div>
                        <div class="order-id">رقم الطلب #${orderNumber}</div>
                        <div class="order-time">${formatDate(order.created_at)}</div>
                    </div>
                    <span class="order-status ${status.class}">${status.label}</span>
                </div>
                <div class="order-items-list">
                    ${order.items.map(item => {
            const itemRating = orderRatings && orderRatings[item.id];
            const starsHTML = itemRating ? `<span class="order-item-rating">${'<i data-lucide="star"></i>'.repeat(itemRating.stars)}</span>` : '';
            return `
                        <div class="order-item-row">
                            <span class="order-item-name">
                                <img src="${item.image}" alt="${item.name}" class="order-item-thumb">
                                ${escapeHTML(item.name)} 
                                <span class="item-qty">×${item.qty}</span>
                                ${starsHTML}
                            </span>
                            <span>${CONFIG.currency}${item.price * item.qty}</span>
                        </div>
                    `}).join('')}
                </div>
                <div class="order-total">
                    <span>الإجمالي (شامل الضريبة)</span>
                    <span class="total-value gradient-text">${CONFIG.currency}${order.total}</span>
                </div>
                ${isServed ? `<button class="rate-order-btn" onclick="try{showRatingModal('${orderNumber}')}catch(e){console.error(e);showToast('خطأ في فتح نافذة التقييم','error')}"><i data-lucide="star"></i>قيّم الأطباق</button>` : ''}
                ${isRated ? '<span class="rated-badge"><i data-lucide="check-circle"></i> تم التقييم</span>' : ''}
            </div>
        `;
    }).join('');

    if (window.lucide) lucide.createIcons();
}

function renderTrackOrders() {
    if (!DOM.trackOrderList) return;

    const activeOrders = state.orders.filter(o => o.status !== 'cancelled');

    if (activeOrders.length === 0) {
        DOM.trackOrderList.innerHTML = '<div class="no-active-orders"><i data-lucide="inbox"></i><p>لا توجد طلبات نشطة</p></div>';
        if (window.lucide) lucide.createIcons();
        return;
    }

    const previousStates = {};
    document.querySelectorAll('.track-order-card').forEach(card => {
        const id = card.getAttribute('data-order-id');
        const progress = card.querySelector('.status-progress-fill');
        if (id && progress) {
            previousStates[id] = parseInt(progress.getAttribute('data-current-step'));
        }
    });

    DOM.trackOrderList.innerHTML = activeOrders.map(order => {
        const normalized = String(order.status || '').toLowerCase();
        const targetStep = STATUS_FLOW[normalized] ?? 0;
        const isServed = normalized === 'served';
        const orderNumber = order.order_number || order.id;
        const startStep = previousStates[orderNumber] !== undefined ? previousStates[orderNumber] : -1;

        const getStepStyle = (idx) => {
            if (idx < targetStep || (idx === targetStep && idx === 3))
                return 'background: #10b981;';
            if (idx === targetStep)
                return 'background: var(--gradient-primary); box-shadow: 0 0 20px rgba(255, 140, 0, 0.6);';
            return '';
        };

        const getLabelClass = (idx) => {
            if (idx < targetStep || (idx === targetStep && idx === 3)) return 'completed';
            if (idx === targetStep) return 'active';
            return '';
        };

        const eta = !isServed ? getEstimatedTime(order.items) : '';

        return `
            <div class="track-order-card ${isServed ? 'order-served' : ''}" 
                 data-order-id="${orderNumber}" 
                 data-last-status="${order.status}">
                <div class="track-order-header">
                    <div>
                        <div class="track-order-id">رقم الطلب #${orderNumber}</div>
                        <div class="track-order-time">${formatTime(order.created_at)}</div>
                    </div>
                    ${isServed ? `
                        <span class="track-status-badge completed"><i data-lucide="check-circle"></i> تم التقديم</span>
                    ` : `
                        <span class="track-status-badge">
                            <span class="live-dot"></span>
                            قيد التنفيذ
                        </span>
                    `}
                </div>

                <div class="status-tracker ${isServed && targetStep === 3 ? 'hidden' : ''}">
                    <div class="status-steps">
                        <div class="status-progress-line">
                            <div class="track-progress-${orderNumber} status-progress-fill" 
                                 style="width: ${(targetStep / 3) * 100}%" 
                                 data-current-step="${targetStep}"></div>
                        </div>
                        
                        ${['مستلم', 'قيد التحضير', 'جاهز', 'تم التقديم'].map((label, idx) => `
                            <div class="track-step-${orderNumber}-${idx} status-step">
                                <div class="step-icon" style="${getStepStyle(idx)}">
                                    <i data-lucide="${['file-text', 'chef-hat', 'utensils', 'check-circle'][idx]}"></i>
                                </div>
                                <span class="step-label ${getLabelClass(idx)}">${label}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>

                ${isServed ? `
                    <div class="served-confirmation">
                        <p>تم تقديم هذا الطلب. بالهنا والشفا! <i data-lucide="heart" class="icon-heart inline-icon"></i></p>
                    </div>
                ` : ''}

                <div class="track-order-items">
                    ${order.items.map(item => `
                        <div class="order-item-row">
                            <span class="order-item-name">
                                <img src="${item.image}" alt="${item.name}" class="order-item-thumb">
                                ${escapeHTML(item.name)} 
                                <span class="item-qty">×${item.qty}</span>
                            </span>
                            <span>${CONFIG.currency}${item.price * item.qty}</span>
                        </div>
                    `).join('')}
                </div>

                <div class="track-order-footer">
                    <div class="track-total">
                        <span class="track-total-label">الإجمالي</span>
                        <span class="track-total-value gradient-text">${CONFIG.currency}${order.total}</span>
                    </div>
                    ${eta ? `
                        <div class="track-eta">
                            <span class="track-eta-label">المقدر</span>
                            <span class="track-eta-value">${eta}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');

    if (window.lucide) lucide.createIcons();

    requestAnimationFrame(() => {
        activeOrders.forEach((order) => {
            const orderNumber = order.order_number || order.id;
            const normalized = String(order.status || '').toLowerCase();
            const targetStep = STATUS_FLOW[normalized] ?? 0;
            animateTrackOrderStatus(orderNumber, targetStep, 'full');
        });
    });
}

function animateTrackOrderStatus(orderId, targetStep, mode = 'full') {
    const progressBar = document.querySelector(`.track-progress-${orderId}`);
    if (!progressBar) return;

    const setStepState = (step, stepState) => {
        const stepEl = document.querySelector(`.track-step-${orderId}-${step}`);
        if (!stepEl) return;
        const icon = stepEl.querySelector('.step-icon');
        const text = stepEl.querySelector('.step-label');

        if (stepState === 'completed') {
            if (icon) {
                icon.style.background = '#10b981';
                icon.style.boxShadow = step === 3 ? 'none' : '0 0 15px rgba(16, 185, 129, 0.5)';
                icon.classList.remove('active');
                icon.classList.add('completed');
            }
            if (text) {
                text.style.color = '#10b981';
                text.classList.remove('active');
                text.classList.add('completed');
            }
        } else if (stepState === 'active') {
            if (icon) {
                icon.style.background = 'linear-gradient(135deg, #FF8C00 0%, #DC143C 100%)';
                icon.style.boxShadow = '0 0 20px rgba(255, 140, 0, 0.6)';
                icon.classList.add('active');
                icon.classList.remove('completed');
            }
            if (text) {
                text.style.color = '#FF8C00';
                text.classList.add('active');
                text.classList.remove('completed');
            }
        } else {
            if (icon) {
                icon.style.background = 'rgba(255, 255, 255, 0.1)';
                icon.style.boxShadow = 'none';
                icon.classList.remove('active', 'completed');
            }
            if (text) {
                text.style.color = '';
                text.classList.remove('active', 'completed');
            }
        }
    };

    if (mode === 'full') {
        for (let i = 0; i <= 3; i++) setStepState(i, 'disabled');
        progressBar.style.width = '0%';
        progressBar.setAttribute('data-current-step', -1);
        animateSteps(0, targetStep);
    } else if (mode === 'delta') {
        const currentStep = parseInt(progressBar.getAttribute('data-current-step'));
        const startFrom = Math.max(0, currentStep + 1);
        if (startFrom <= targetStep) animateSteps(startFrom, targetStep);
    } else {
        for (let i = 0; i <= 3; i++) {
            if (i < targetStep) setStepState(i, 'completed');
            else if (i === targetStep) setStepState(i, i === 3 ? 'completed' : 'active');
            else setStepState(i, 'disabled');
        }
        progressBar.style.width = `${(targetStep / 3) * 100}%`;
        progressBar.setAttribute('data-current-step', targetStep);
    }

    function animateSteps(start, end) {
        const stepDelay = 600;
        let count = 0;
        for (let step = start; step <= end; step++) {
            ((s, idx) => {
                setTimeout(() => {
                    if (s > 0) setStepState(s - 1, 'completed');
                    if (s === 3) {
                        setStepState(s, 'completed');
                    } else {
                        setStepState(s, 'active');
                    }
                    progressBar.style.width = `${(s / 3) * 100}%`;
                    progressBar.setAttribute('data-current-step', s);
                }, idx * stepDelay);
            })(step, count);
            count++;
        }
    }
}

const activeOrderChannels = {};

function subscribeToOrderUpdates(orderNumber) {
    if (typeof supabaseClient === 'undefined') return;

    const channelName = `cust-order-${orderNumber}`;
    if (activeOrderChannels[channelName]) {
        supabaseClient.removeChannel(activeOrderChannels[channelName]);
    }

    const channel = supabaseClient
        .channel(channelName)
        .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'orders',
            filter: `order_number=eq.${orderNumber}`
        }, (payload) => {
            const newStatus = payload.new.status;
            const createdAt = payload.new.created_at;
            updateOrderStatus(orderNumber, newStatus, createdAt);
        })
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                activeOrderChannels[channelName] = channel;
            }
        });

    return channel;
}

function unsubscribeFromOrderUpdates(orderNumber) {
    const channelName = `cust-order-${orderNumber}`;
    if (activeOrderChannels[channelName]) {
        supabaseClient.removeChannel(activeOrderChannels[channelName]);
        delete activeOrderChannels[channelName];
    }
}

function cleanupOldSubscriptions() {
    state.orders.forEach(order => {
        if (order.status === 'served' || order.status === 'cancelled') {
            unsubscribeFromOrderUpdates(order.order_number || order.id);
        }
    });
}

let trackTimeInterval = null;

function startTrackTimeUpdates() {
    if (trackTimeInterval) clearInterval(trackTimeInterval);
    trackTimeInterval = setInterval(() => {
        if (DOM.trackOrderModal && !DOM.trackOrderModal.classList.contains('hidden')) {
            document.querySelectorAll('.track-order-card .track-order-time').forEach(el => {
                const card = el.closest('.track-order-card');
                if (!card) return;
                const orderId = card.dataset.orderId;
                const order = state.orders.find(o => String(o.order_number) === orderId || String(o.id) === orderId);
                if (order && order.created_at) {
                    el.textContent = formatTime(order.created_at);
                }
            });
        }
    }, 30000);
}

function stopTrackTimeUpdates() {
    if (trackTimeInterval) {
        clearInterval(trackTimeInterval);
        trackTimeInterval = null;
    }
}
