/* ============================================
   RANNAGHOR - RATING FUNCTIONS
   Per-item ratings, Supabase-first, duplicate prevention
   ============================================ */

async function showRatingModal(orderNumber) {
    if (!orderNumber) {
        showToast('خطأ: رقم الطلب غير موجود', 'error');
        return;
    }

    if (typeof state === 'undefined' || !state.orders) {
        showToast('خطأ: البيانات غير جاهزة', 'error');
        return;
    }

    let order = state.orders.find(
        o => String(o.id) === String(orderNumber) || String(o.order_number) === String(orderNumber)
    );

    if (!order && typeof supabaseClient !== 'undefined') {
        try {
            const { data, error } = await supabaseClient
                .from('orders')
                .select('*')
                .eq('order_number', String(orderNumber))
                .single();

            if (!error && data) {
                order = data;
                state.orders.push(order);
                saveToStorage();
            }
        } catch (e) {}
    }

    if (!order) {
        showToast('الطلب غير موجود. جرب تحديث الصفحة.', 'error');
        return;
    }

    if (order.status !== 'served') {
        showToast('يمكنك التقييم فقط بعد تقديم الطلب!', 'warning');
        return;
    }

    const ordKey = order.order_number || String(order.id);
    state.ratingOrderId = ordKey;

    if (DOM.ratingView) DOM.ratingView.classList.remove('hidden');
    if (DOM.ratingOrderNumber) DOM.ratingOrderNumber.textContent = ordKey;

    if (DOM.ratingItemsList) {
        const existingRatings = state.ratings[ordKey] || {};
        const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;

        DOM.ratingItemsList.innerHTML = items.map(item => {
            const prev = existingRatings[item.id];
            const prevStars = prev ? prev.stars : 0;
            const alreadyRated = prevStars > 0;

            return `
            <div class="rating-item-row ${alreadyRated ? 'rated' : ''}" data-item-id="${item.id}">
                <img src="${item.image || ''}" alt="${item.name || ''}" class="rating-item-thumb"
                     onerror="this.src='https://placehold.co/112x112/1a1a1a/ffffff?text=${encodeURIComponent(item.name || '')}'">
                <div class="rating-item-info">
                    <div class="rating-item-name">${escapeHTML(item.name || '')}</div>
                    <div class="rating-item-qty">الكمية: ${item.qty || 1}</div>
                    <div class="star-selector" data-item-id="${item.id}">
                        ${[1, 2, 3, 4, 5].map(s => `<button type="button" class="star-btn ${s <= prevStars ? 'active' : ''}" data-star="${s}" aria-label="${s} نجمة"><i data-lucide="star"></i></button>`).join('')}
                    </div>
                    ${alreadyRated
                        ? `<span class="already-rated-label">✓ تم التقييم</span>`
                        : `<input type="text" class="rating-feedback-input" data-item-id="${item.id}"
                               value="" placeholder="أي ملاحظات؟ (اختياري)" maxlength="120">`
                    }
                </div>
            </div>
            `;
        }).join('');

        if (window.lucide) lucide.createIcons();

        DOM.ratingItemsList.querySelectorAll('.star-selector').forEach(selector => {
            const stars = selector.querySelectorAll('.star-btn');

            stars.forEach((star, idx) => {
                star.addEventListener('mouseenter', () => {
                    stars.forEach((s, i) => s.classList.toggle('hovered', i <= idx));
                });

                star.addEventListener('mouseleave', () => {
                    stars.forEach(s => s.classList.remove('hovered'));
                });

                star.addEventListener('click', () => {
                    const rating = parseInt(star.dataset.star);
                    stars.forEach((s, i) => s.classList.toggle('active', i < rating));
                    selector.closest('.rating-item-row').classList.add('rated');
                });
            });
        });
    }

    showModal(DOM.ratingModal);
}

async function handleSubmitRatings() {
    const orderNumber = state.ratingOrderId;
    if (!orderNumber) {
        showToast('خطأ: لم يتم تحديد الطلب', 'error');
        return;
    }

    const order = state.orders.find(
        o => String(o.id) === String(orderNumber) || String(o.order_number) === String(orderNumber)
    );
    if (!order) {
        showToast('الطلب غير موجود', 'error');
        return;
    }

    if (order.status !== 'served') {
        showToast('لا يمكن التقييم إلا بعد تقديم الطلب', 'warning');
        return;
    }

    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    const itemRatings = {};
    let hasAnyNewRating = false;

    items.forEach(item => {
        const selector = DOM.ratingItemsList.querySelector(`.star-selector[data-item-id="${item.id}"]`);
        if (!selector) return;

        const activeStars = selector.querySelectorAll('.star-btn.active').length;
        if (activeStars === 0) return;

        const existingOrderRatings = state.ratings[orderNumber] || {};
        if (existingOrderRatings[item.id] && existingOrderRatings[item.id].stars > 0) return;

        const feedbackInput = DOM.ratingItemsList.querySelector(`.rating-feedback-input[data-item-id="${item.id}"]`);

        hasAnyNewRating = true;
        itemRatings[item.id] = {
            stars: activeStars,
            feedback: feedbackInput ? feedbackInput.value.trim() : '',
            itemName: item.name
        };
    });

    if (!hasAnyNewRating) {
        showToast('لم تُقيّم أي صنف جديد', 'info');
        return;
    }

    const btn = DOM.submitRating;
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الحفظ...'; }

    let savedOk = false;

    if (typeof supabaseClient !== 'undefined') {
        try {
            const rows = Object.entries(itemRatings).map(([itemId, rating]) => ({
                order_number: String(orderNumber),
                item_id: String(itemId),
                item_name: rating.itemName,
                rating: rating.stars,
                feedback: rating.feedback || '',
                table_number: parseInt(state.currentTable)
            }));

            const { error } = await supabaseClient
                .from('ratings')
                .insert(rows);

            if (error) {
                if (error.code === '23505') {
                    showToast('تم تقييم هذه الأصناف مسبقاً في هذا الطلب', 'info');
                    if (btn) { btn.disabled = false; btn.textContent = 'إرسال التقييمات'; }
                    hideModal(DOM.ratingModal);
                    return;
                }
                throw error;
            }

            savedOk = true;
        } catch (err) {
            console.error('Supabase rating error:', err.message);
        }
    }

    if (!savedOk) {
        const existingOrderRatings = state.ratings[orderNumber] || {};
        Object.entries(itemRatings).forEach(([itemId, rating]) => {
            existingOrderRatings[itemId] = rating;
        });
        state.ratings[orderNumber] = existingOrderRatings;
        saveToStorage();
    }

    if (savedOk) {
        const orderRatings = state.ratings[orderNumber] || {};
        Object.entries(itemRatings).forEach(([itemId, rating]) => {
            orderRatings[itemId] = rating;
        });
        state.ratings[orderNumber] = orderRatings;
        saveToStorage();
    }

    renderMenu(state.selectedCategory, state.searchQuery);
    updateSpecialsRatings();

    if (savedOk) {
        await fetchItemRatings();
    }

    hideModal(DOM.ratingModal);
    showToast('شكراً لتقييمك! ⭐');

    if (DOM.ordersModal && !DOM.ordersModal.classList.contains('hidden')) {
        renderOrders();
    }

    state.ratingOrderId = null;
    if (btn) { btn.disabled = false; btn.textContent = 'إرسال التقييمات'; }
}

async function fetchItemRatings() {
    if (typeof supabaseClient === 'undefined') return;

    try {
        const { data, error } = await supabaseClient
            .from('ratings')
            .select('item_id, rating, feedback, created_at')
            .order('created_at', { ascending: false });

        if (error) throw error;

        const aggregated = {};
        (data || []).forEach(row => {
            const id = String(row.item_id);
            if (!aggregated[id]) {
                aggregated[id] = { total: 0, count: 0, reviews: [] };
            }
            aggregated[id].total += row.rating;
            aggregated[id].count++;
            if (row.feedback) {
                aggregated[id].reviews.push({
                    stars: row.rating,
                    feedback: row.feedback,
                    date: row.created_at
                });
            }
        });

        Object.keys(aggregated).forEach(id => {
            const d = aggregated[id];
            state.itemRatingsData[id] = {
                avg: d.total / d.count,
                count: d.count,
                reviews: d.reviews
            };
        });

        renderMenu(state.selectedCategory, state.searchQuery);
        updateSpecialsRatings();
    } catch (err) {
        console.error('خطأ في جلب التقييمات:', err.message);
    }
}

async function fetchItemReviews(itemId) {
    if (typeof supabaseClient === 'undefined') return [];

    try {
        const { data, error } = await supabaseClient
            .from('ratings')
            .select('rating, feedback, created_at')
            .eq('item_id', String(itemId))
            .not('feedback', 'eq', '')
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) throw error;

        return (data || []).map(r => ({
            stars: r.rating,
            feedback: r.feedback,
            date: r.created_at
        }));
    } catch (err) {
        console.error('خطأ في جلب تعليقات الصنف:', err.message);
        return [];
    }
}

window.showRatingModal = showRatingModal;
window.handleSubmitRatings = handleSubmitRatings;
