/* ============================================
   RANNAGHOR - RATING FUNCTIONS
   ============================================ */

function showRatingModal(orderNumber) {
    const order = state.orders.find(o => String(o.id) === String(orderNumber));
    if (!order) return;

    if (state.ratings[orderNumber] && Object.keys(state.ratings[orderNumber]).length > 0) {
        showToast('لقد قيّمت هذا الطلب بالفعل!', 'info');
        return;
    }

    state.ratingOrderId = orderNumber;

    if (DOM.ratingView) DOM.ratingView.classList.remove('hidden');
    if (DOM.ratingOrderNumber) DOM.ratingOrderNumber.textContent = orderNumber;

    if (DOM.ratingItemsList) {
        DOM.ratingItemsList.innerHTML = order.items.map(item => `
            <div class="rating-item-row" data-item-id="${item.id}">
                <img src="${item.image}" alt="${item.name}" class="rating-item-thumb"
                     onerror="this.src='https://placehold.co/112x112/1a1a1a/ffffff?text=${encodeURIComponent(item.name)}'">
                <div class="rating-item-info">
                    <div class="rating-item-name">${item.name}</div>
                    <div class="rating-item-qty">الكمية: ${item.qty}</div>
                    <div class="star-selector" data-item-id="${item.id}">
                        ${[1, 2, 3, 4, 5].map(s => `<button class="star-btn" data-star="${s}" aria-label="${s} نجمة"><i data-lucide="star"></i></button>`).join('')}
                    </div>
                    <input type="text" class="rating-feedback-input" data-item-id="${item.id}"
                           placeholder="أي ملاحظات؟ (اختياري)" maxlength="120">
                </div>
            </div>
        `).join('');
        if (window.lucide) lucide.createIcons();

        DOM.ratingItemsList.querySelectorAll('.star-selector').forEach(selector => {
            const stars = selector.querySelectorAll('.star-btn');

            stars.forEach((star, idx) => {
                star.addEventListener('mouseenter', () => {
                    stars.forEach((s, i) => {
                        s.classList.toggle('hovered', i <= idx);
                    });
                });

                star.addEventListener('mouseleave', () => {
                    stars.forEach(s => s.classList.remove('hovered'));
                });

                star.addEventListener('click', () => {
                    const rating = parseInt(star.dataset.star);
                    stars.forEach((s, i) => {
                        s.classList.toggle('active', i < rating);
                    });
                    selector.closest('.rating-item-row').classList.add('rated');
                });
            });
        });
    }

    showModal(DOM.ratingModal);
}

function handleSubmitRatings() {
    const orderNumber = state.ratingOrderId;
    if (!orderNumber) return;

    const order = state.orders.find(o => String(o.id) === String(orderNumber));
    if (!order) return;

    const itemRatings = {};
    let hasAnyRating = false;

    order.items.forEach(item => {
        const selector = DOM.ratingItemsList.querySelector(`.star-selector[data-item-id="${item.id}"]`);
        const feedbackInput = DOM.ratingItemsList.querySelector(`.rating-feedback-input[data-item-id="${item.id}"]`);

        if (selector) {
            const activeStars = selector.querySelectorAll('.star-btn.active').length;
            if (activeStars > 0) {
                hasAnyRating = true;
                itemRatings[item.id] = {
                    stars: activeStars,
                    feedback: feedbackInput ? feedbackInput.value.trim() : '',
                    itemName: item.name
                };
            }
        }
    });

    if (!hasAnyRating) {
        showToast('يرجى تقييم صنف واحد على الأقل!', 'warning');
        return;
    }

    state.ratings[orderNumber] = itemRatings;
    saveToStorage();

    Object.entries(itemRatings).forEach(([itemId, rating]) => {
        if (!state.itemRatingsData[itemId]) {
            state.itemRatingsData[itemId] = { avg: 0, count: 0, reviews: [] };
        }
        const data = state.itemRatingsData[itemId];
        const newCount = data.count + 1;
        const newAvg = ((data.avg * data.count) + rating.stars) / newCount;
        data.avg = newAvg;
        data.count = newCount;
        data.reviews.unshift({
            stars: rating.stars,
            feedback: rating.feedback,
            date: new Date().toISOString()
        });
    });

    renderMenu(state.selectedCategory, state.searchQuery);

    document.querySelectorAll('.special-rating').forEach(el => {
        const id = el.dataset.id;
        const ratingData = state.itemRatingsData[id];
        if (ratingData) {
            const avgEl = el.querySelector('.card-rating-value');
            const countEl = el.querySelector('.card-rating-count');
            if (avgEl) avgEl.textContent = ratingData.avg.toFixed(1);
            if (countEl) countEl.textContent = `(${ratingData.count})`;
        }
    });

    if (typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
        saveRatingsToSupabase(orderNumber, itemRatings);
    }

    hideModal(DOM.ratingModal);

    showToast('شكراً لتقييمك! ⭐');

    if (DOM.ordersModal && !DOM.ordersModal.classList.contains('hidden')) {
        renderOrders();
    }

    state.ratingOrderId = null;
}

async function saveRatingsToSupabase(orderNumber, itemRatings) {
    try {
        const ratingRows = Object.entries(itemRatings).map(([itemId, rating]) => ({
            order_number: String(orderNumber),
            table_number: parseInt(state.currentTable),
            item_id: String(itemId),
            item_name: rating.itemName,
            stars: rating.stars,
            feedback: rating.feedback || '',
            created_at: new Date().toISOString()
        }));

        const { error } = await supabaseClient
            .from('ratings')
            .insert(ratingRows);

        if (error) throw error;
    } catch (err) {
        console.error('خطأ في حفظ التقييمات:', err.message);
    }
}

async function fetchItemRatings() {
    if (typeof SUPABASE_URL === 'undefined' || SUPABASE_URL === 'YOUR_SUPABASE_URL') {
        console.warn('Supabase غير مُعد. لا توجد تقييمات لجلبها.');
        return;
    }

    try {
        const { data, error } = await supabaseClient
            .from('ratings')
            .select('item_id, stars, feedback, created_at')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('خطأ Supabase في التقييمات:', error);
            return;
        }

        if (data && data.length > 0) {
            const aggregated = {};
            data.forEach(row => {
                const id = String(row.item_id);
                if (!aggregated[id]) {
                    aggregated[id] = { total: 0, count: 0, reviews: [] };
                }
                aggregated[id].total += row.stars;
                aggregated[id].count++;
                aggregated[id].reviews.push({
                    stars: row.stars,
                    feedback: row.feedback || '',
                    date: row.created_at
                });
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
        }
    } catch (err) {
        console.error('خطأ في جلب التقييمات:', err.message);
    }
}
