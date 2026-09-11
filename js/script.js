/* ============================================
   RANNAGHOR - RESTAURANT ORDERING SYSTEM
   Main Application Logic (Arabic/Iraqi Version)
   ============================================ */

// ==========================================
// 1. CONFIGURATION & DATA
// ==========================================

const TIMINGS = {
    MODAL_TRANSITION: 200,
    TOAST_DURATION: 2500,
    ANIMATION_DELAY: 80,
    CART_TRANSITION: 200,
    TABLE_SELECT_DELAY: 500
};

const Z_INDEX = {
    MODAL: 3000,
    TOAST: 5000,
    NAVBAR: 1000,
    FLOATING: 1500,
    CART: 2000,
    OVERLAY: 1999,
    WELCOME: 100
};

const CONFIG = {
    vatRate: 0.05,
    currency: 'د.ع ',
    currencySymbol: 'د.ع',
    estimatedTime: 'حسب الطلب',
    toastDuration: TIMINGS.TOAST_DURATION,
    animationDelay: TIMINGS.ANIMATION_DELAY
};

// Menu Items Data (Iraqi Menu)
let menuItems = [
    // مقبلات
    { id: 1, name: "حمص بالطحينة", category: "appetizer", price: 5000, image: "assets/images/food/samosa.jpg", desc: "حمص طازج مخفوق مع طحينة وزيت زيتون", popular: true },
    { id: 2, name: "متبل باذنجان", category: "appetizer", price: 5000, image: "assets/images/food/chotpoti.jpg", desc: "باذنجان مشوي مخفوق مع طحينة وثوم", popular: true },
    { id: 3, name: "فتوش", category: "appetizer", price: 4000, image: "assets/images/food/beguni.jpg", desc: "سلطة عراقية مع خبز مقرمش ودبس الرمان" },
    { id: 4, name: "سلطة عراقية", category: "appetizer", price: 3500, image: "assets/images/food/fuchka.jpg", desc: "خضار طازجة مع الليمون والزعتر" },
    { id: 5, name: "كبة مشوية", category: "appetizer", price: 8000, image: "assets/images/food/singara.jpg", desc: "كبة بطحينة البنجر مشوية على الفحم" },
    { id: 6, name: "ورق عنب", category: "appetizer", price: 6000, image: "assets/images/food/peyaju.jpg", desc: "ورق عنب محشي بالأرز واللحم المفروم" },
    { id: 7, name: "تبولة", category: "appetizer", price: 4000, image: "assets/images/food/jhalmuri.jpg", desc: "بقدونس ناعم مع بصل وطماطم وليمون" },

    // أطباق رئيسية
    { id: 8, name: "مسكوف", category: "main", price: 18000, image: "assets/images/food/ilish-bhapa.jpg", desc: "سمك مشوي على الجذور مع أرز عراقي", popular: true },
    { id: 9, name: "قوزي", category: "main", price: 15000, image: "assets/images/food/mutton-leg-roast.jpg", desc: "أرز مع لحم ضأن ومكسرات" },
    { id: 10, name: "تريشي", category: "main", price: 12000, image: "assets/images/food/mutton-bhuna.jpg", desc: "أرز مع بازلاء ولحم مطهو ببطء" },
    { id: 11, name: "دزبري", category: "main", price: 14000, image: "assets/images/food/beef-kala-bhuna.jpg", desc: "خضار محشوة بالأرز واللحم بصوص الطماطم" },
    { id: 12, name: "برياني عراقي", category: "main", price: 13000, image: "assets/images/food/kacchi-biriyani.jpg", desc: "أرز معطر بالهيل والقرفة مع لحم أو دجاج", popular: true },
    { id: 13, name: "تابعة دجاج", category: "main", price: 16000, image: "assets/images/food/chicken-kosha.jpg", desc: "دجاج مشوي مع أرز وسلطة" },
    { id: 14, name: "كبسة دجاج", category: "main", price: 11000, image: "assets/images/food/chicken-biriyani.jpg", desc: "أرز معطر مع دجاج طازج وبهارات خاصة" },

    // مشويات
    { id: 15, name: "كباب لحم", category: "grill", price: 14000, image: "assets/images/food/beef-seekh-kebab.jpg", desc: "لحم بقري مشوي على الفحم مع بهارات خاصة", popular: true },
    { id: 16, name: "تكه دجاج", category: "grill", price: 12000, image: "assets/images/food/chicken-tikka.jpg", desc: "صدور دجاج متبلة بالتوابل العراقية مشوية" },
    { id: 17, name: "شيش طاووق", category: "grill", price: 13000, image: "assets/images/food/tangri-kebab.jpg", desc: "شرائح دجاج متبلة بالأعشاب والليمون" },
    { id: 18, name: "كفتة مشوية", category: "grill", price: 11000, image: "assets/images/food/reshmi-kebab.jpg", desc: "لحم مفروم متبل مشوي على أسياخ" },
    { id: 19, name: "مشكل مشاوي", category: "grill", price: 22000, image: "assets/images/food/mutton-boti-kebab.jpg", desc: "تشكيلة من الكباب والشيش والكفتة مع الأرز" },
    { id: 20, name: "ريش غنم", category: "grill", price: 18000, image: "assets/images/food/mutton-leg-roast.jpg", desc: "أضلاع غنم مشوية بالتوابل العراقية" },

    // حلويات
    { id: 21, name: "بقلاوة", category: "dessert", price: 6000, image: "assets/images/food/jilapi.jpg", desc: "بقلاوة بالفستق والقطر", popular: true },
    { id: 22, name: "كنافة نابلسية", category: "dessert", price: 7000, image: "assets/images/food/chomchom.jpg", desc: "كنافة بالجبنة مع قطر الزهر" },
    { id: 23, name: "حلقوم", category: "dessert", price: 5000, image: "assets/images/food/roshogolla.jpg", desc: "حلقوم عراقي تقليدي بالفستق" },
    { id: 24, name: "مهلبية", category: "dessert", price: 4000, image: "assets/images/food/mishti-doi.jpg", desc: "حلوى حليب ناعمة مع ماء الزهر" },
    { id: 25, name: "أم علي", category: "dessert", price: 7000, image: "assets/images/food/rasmalai.jpg", desc: "حلوى مصرية مع المكسرات والعسل" },

    // مشروبات
    { id: 26, name: "شاي عراقي", category: "drinks", price: 2000, image: "assets/images/food/tea.jpg", desc: "شاي أحمر محضر بالطريقة العراقية", popular: true },
    { id: 27, name: "لبن عيران", category: "drinks", price: 3000, image: "assets/images/food/lassi.jpg", desc: "لبن رائب منعش مع نكهة النعناع" },
    { id: 28, name: "عصير رمان", category: "drinks", price: 4000, image: "assets/images/food/lemonade.jpg", desc: "عصير رمان طازج طبيعي" },
    { id: 29, name: "قهوة عربية", category: "drinks", price: 3000, image: "assets/images/food/coffee.jpg", desc: "قهوة عربية بالهيل مع التمر" },
    { id: 30, name: "شمام بالنعناع", category: "drinks", price: 3500, image: "assets/images/food/mango-lassi.jpg", desc: "عصير شمام طازج مع أوراق النعناع" },
];

// Special Items Data
let specialItems = [
    {
        id: 'special1',
        name: "مسكوف كامل",
        price: 25000,
        originalPrice: 30000,
        image: "assets/images/food/whole-tandoori-chicken.jpg",
        desc: "سمك مشوي كامل مع أرز عراقي وخضار مشوية - وجبة مميزة للعائلات",
        category: "main"
    },
    {
        id: 'special2',
        name: "مشكل مشاوي فاخر",
        price: 35000,
        originalPrice: 40000,
        image: "assets/images/food/chicken-tikka.jpg",
        desc: "تشكيلة فاخرة من جميع أنواع المشاوي مع الأرز والسلط - يكفي 3-4 أشخاص",
        category: "grill"
    }
];

// ==========================================
// 2. STATE MANAGEMENT
// ==========================================

const state = {
    currentTable: null,
    cart: [],
    orders: [],
    ratings: {},
    itemRatingsData: {},
    selectedCategory: 'all',
    searchQuery: '',
    selectedItem: null,
    selectedItemQty: 1,
    isCartOpen: false,
    specialItemsInitialized: false,
    html5QrCode: null,
    ratingOrderId: null
};

// ==========================================
// 3. INITIALIZATION
// ==========================================

async function init() {
    const tableFromURL = getTableFromURL();

    if (tableFromURL) {
        setTable(tableFromURL);
    } else {
        window.location.href = 'management/';
    }

    setupEventListeners();
    initScrollObserver();

    await fetchMenuItems();
    await fetchItemRatings();

    initSpecialItems();
    syncActiveOrders();

    if (typeof NotificationSystem !== 'undefined') {
        NotificationSystem.init();
        NotificationSystem.requestBrowserNotificationPermission();
    }
    if (typeof startTrackTimeUpdates === 'function') startTrackTimeUpdates();

    if (window.lucide) lucide.createIcons();
}

function syncActiveOrders() {
    if (typeof supabaseClient === 'undefined') return;

    state.orders.forEach(order => {
        if (order.status !== 'served' && order.status !== 'cancelled') {
            subscribeToOrderUpdates(order.order_number || order.id);
        }
    });

    if (typeof cleanupOldSubscriptions === 'function') cleanupOldSubscriptions();
}

async function fetchMenuItems() {
    if (typeof SUPABASE_URL === 'undefined' || SUPABASE_URL === 'YOUR_SUPABASE_URL') {
        console.warn('Supabase غير مُعد. استخدام بيانات القائمة المحلية.');
        return;
    }

    try {
        const { data, error } = await supabaseClient
            .from('menu_items')
            .select('*')
            .eq('available', true);

        if (error) throw error;

        if (data && data.length > 0) {
            const remoteMenuItems = data.filter(item => !item.is_special).map(item => ({
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                image: item.image_url || item.image || `assets/images/food/${item.name.toLowerCase().replace(/ /g, '-')}.jpg`,
                desc: item.description || item.desc,
                popular: item.popular
            }));

            const remoteSpecialItems = data.filter(item => item.is_special).map(item => ({
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                originalPrice: item.original_price,
                image: item.image_url || item.image || `assets/images/food/${item.name.toLowerCase().replace(/ /g, '-')}.jpg`,
                desc: item.description || item.desc
            }));

            if (remoteMenuItems.length > 0) menuItems = remoteMenuItems;
            if (remoteSpecialItems.length > 0) specialItems = remoteSpecialItems;

            renderSpecials();
            renderMenu(state.selectedCategory, state.searchQuery);
        }

        // Realtime: تحديث القائمة عند تعديل الأصناف من لوحة الإدارة
        setupMenuRealtime();
    } catch (err) {
        console.error('خطأ في جلب الأطباق:', err.message);
        showToast('استخدام بيانات القائمة المحلية (وضع عدم الاتصال)', 'info');
    }
}

function setupMenuRealtime() {
    supabaseClient
        .channel('customer-menu')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'menu_items'
        }, (payload) => {
            // إعادة جلب القائمة عند أي تغيير
            fetchMenuItemsQuiet();
        })
        .subscribe();
}

async function fetchMenuItemsQuiet() {
    try {
        const { data, error } = await supabaseClient
            .from('menu_items')
            .select('*')
            .eq('available', true);

        if (error) throw error;

        if (data && data.length > 0) {
            const remoteMenuItems = data.filter(item => !item.is_special).map(item => ({
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                image: item.image_url || item.image || `assets/images/food/${item.name.toLowerCase().replace(/ /g, '-')}.jpg`,
                desc: item.description || item.desc,
                popular: item.popular
            }));

            const remoteSpecialItems = data.filter(item => item.is_special).map(item => ({
                id: item.id,
                name: item.name,
                category: item.category,
                price: item.price,
                originalPrice: item.original_price,
                image: item.image_url || item.image || `assets/images/food/${item.name.toLowerCase().replace(/ /g, '-')}.jpg`,
                desc: item.description || item.desc
            }));

            if (remoteMenuItems.length > 0) menuItems = remoteMenuItems;
            if (remoteSpecialItems.length > 0) specialItems = remoteSpecialItems;

            renderSpecials();
            renderMenu(state.selectedCategory, state.searchQuery);
        }
    } catch (err) {
        // صامت - لا يعرض رسالة خطأ عند التحديث الصامت
    }
}

document.addEventListener('DOMContentLoaded', init);

// ==========================================
// 4. TABLE DETECTION & SELECTION
// ==========================================

function getTableFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('table');
}

function setTable(tableNumber) {
    if (!tableNumber) return;

    state.currentTable = tableNumber;

    const url = new URL(window.location);
    url.searchParams.set('table', tableNumber);
    window.history.pushState({}, '', url);

    updateTableDisplays(tableNumber);
    hideWelcomeScreen();
    showMainContent();
    loadFromStorage();
    renderSpecials();
    renderMenu();
    updateOrderBadges();
}

function updateTableDisplays(tableNumber) {
    const displays = [
        DOM.tableNumberDisplay,
        DOM.heroTableNumber,
        DOM.cartTableNumber,
        DOM.successTableNumber
    ];

    displays.forEach(el => {
        if (el) el.textContent = tableNumber;
    });

    if (DOM.tableBadge) {
        DOM.tableBadge.classList.remove('hidden');
    }
}

function showWelcomeScreen() {
    if (DOM.welcomeScreen) {
        DOM.welcomeScreen.style.display = 'flex';
        document.body.classList.add('welcome-active');
    }
}

function hideWelcomeScreen() {
    if (DOM.welcomeScreen) {
        DOM.welcomeScreen.style.display = 'none';
        document.body.classList.remove('welcome-active');
    }
}

function showMainContent() {
    if (DOM.mainContent) {
        DOM.mainContent.classList.add('visible');
    }
}

// ==========================================
// 5. MENU FUNCTIONS
// ==========================================

function renderMenu(category = 'all', searchQuery = '') {
    if (!DOM.menuGrid) return;

    let filtered = [...menuItems];

    if (category !== 'all') {
        filtered = filtered.filter(item => item.category === category);
    }

    if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(item =>
            item.name.toLowerCase().includes(query) ||
            item.desc.toLowerCase().includes(query) ||
            item.category.toLowerCase().includes(query)
        );
    }

    if (filtered.length === 0) {
        DOM.noResults.classList.remove('hidden');
        DOM.menuGrid.innerHTML = '';
        return;
    } else {
        DOM.noResults.classList.add('hidden');
    }

    DOM.menuGrid.innerHTML = filtered.map((item, index) => createMenuItemHTML(item, index)).join('');

    if (window.lucide) lucide.createIcons();

    observeScrollElements();
    attachMenuItemListeners();
}

function createMenuItemHTML(item, index) {
    const delay = Math.min(index * 0.05, 0.5);
    const ratingData = state.itemRatingsData[item.id];
    const avgRating = ratingData ? ratingData.avg.toFixed(1) : '0.0';
    const ratingCount = ratingData ? ratingData.count : 0;

    const ratingHTML = `
        <div class="food-card-rating">
            <span class="card-rating-star"><i data-lucide="star" class="icon-star-filled"></i></span>
            <span class="card-rating-value">${avgRating}</span>
            <span class="card-rating-count">(${ratingCount})</span>
        </div>
    `;

    return `
        <article class="food-card scroll-reveal" data-id="${item.id}" role="listitem" style="transition-delay: ${delay}s">
            <div class="food-card-image">
                <img src="${item.image}" alt="${item.name}" loading="lazy" onerror="this.src='https://placehold.co/400x400/1a1a1a/ffffff?text=${encodeURIComponent(item.name)}'">
                <div class="food-card-badges">
                    ${item.popular ? '<span class="food-badge popular">مميز</span>' : ''}
                </div>
                ${ratingHTML}
            </div>
            <div class="food-card-content">
                <div class="food-card-header">
                    <h3 class="food-card-title">${item.name}</h3>
                </div>
                <p class="food-card-description">${item.desc}</p>
                <div class="food-card-footer">
                    <span class="food-card-price gradient-text">${CONFIG.currency}${item.price}</span>
                    <button class="btn btn-primary btn-add btn-menu-item" data-id="${item.id}" aria-label="إضافة ${item.name} للسلة">
                        إضافة +
                    </button>
                </div>
            </div>
        </article>
    `;
}

function attachMenuItemListeners() {
    // Event delegation handles this
}

function renderSpecials() {
    const specialsContainer = document.getElementById('specials');
    if (!specialsContainer || specialItems.length === 0) return;

    let slidesHTML = '';
    let dotsHTML = '<div class="slider-pagination">';

    specialItems.forEach((item, index) => {
        const isActive = index === 0 ? 'active' : '';
        const badgeHTML = item.price < (item.originalPrice || item.price)
            ? `<div class="special-badge discount">تخفيض</div>`
            : `<div class="special-badge chef">اختيار الطاهي</div>`;
        const originalPriceHTML = item.originalPrice
            ? `<span class="price-original"><span class="currency">${CONFIG.currencySymbol}</span>${item.originalPrice}</span>`
            : '';

        slidesHTML += `
            <div class="slide ${isActive}">
                <div class="slide-bg" style="background-image: url('${item.image}');"></div>
                <div class="slide-overlay"></div>
                <div class="slide-content">
                    <span class="slide-eyebrow">طعام اليوم</span>
                    ${badgeHTML}
                    <h3 class="slide-title">${item.name}</h3>
                    <p class="slide-description">${item.desc || item.description || ''}</p>
                    <div class="special-rating" data-id="${item.id}">
                        <span class="card-rating-star"><i data-lucide="star" class="icon-star-filled"></i></span>
                        <span class="card-rating-value">0.0</span>
                        <span class="card-rating-count">(0)</span>
                    </div>
                    <div class="slide-footer">
                        <div class="slide-price">
                            <span class="price-current"><span class="currency">${CONFIG.currencySymbol}</span>${item.price}</span>
                            ${originalPriceHTML}
                        </div>
                        <button class="btn btn-primary btn-add btn-special" data-id="${item.id}">إضافة +</button>
                    </div>
                </div>
            </div>
        `;
        dotsHTML += `<button class="slider-dot ${isActive}" aria-label="الانتقال إلى الشريحة ${index + 1}"></button>`;
    });

    dotsHTML += '</div>';
    specialsContainer.innerHTML = slidesHTML + dotsHTML;

    state.specialItemsInitialized = false;

    if (state.slideInterval) {
        clearInterval(state.slideInterval);
    }

    if (window.lucide) {
        lucide.createIcons();
    }

    initSpecialItems();
}

function initSpecialItems() {
    if (state.specialItemsInitialized) return;

    if (Object.keys(state.itemRatingsData).length > 0) {
        updateSpecialsRatings();
    }

    const slides = document.querySelectorAll('.specials-slider .slide');
    const dots = document.querySelectorAll('.slider-dot');
    let currentSlide = 0;

    if (slides.length > 0) {
        const showSlide = (index) => {
            slides.forEach(s => s.classList.remove('active'));
            dots.forEach(d => d.classList.remove('active'));

            if (slides[index]) slides[index].classList.add('active');
            if (dots[index]) dots[index].classList.add('active');
            currentSlide = index;
        };

        const nextSlide = () => {
            let next = (currentSlide + 1) % slides.length;
            showSlide(next);
        };

        const startSlider = () => {
            if (state.slideInterval) clearInterval(state.slideInterval);
            state.slideInterval = setInterval(nextSlide, 5000);
        };

        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                showSlide(index);
                startSlider();
            });
            dot.addEventListener('mouseenter', () => {
                showSlide(index);
                clearInterval(state.slideInterval);
            });
            dot.addEventListener('mouseleave', () => {
                startSlider();
            });
        });

        showSlide(0);
        startSlider();
    }

    state.specialItemsInitialized = true;
}

function setCategory(category) {
    state.selectedCategory = category;

    DOM.categoryTabs.forEach(tab => {
        const isActive = tab.dataset.category === category;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', isActive);
    });

    renderMenu(category, state.searchQuery);
}

// ==========================================
// 6. SEARCH FUNCTIONALITY
// ==========================================

function handleSearch(query) {
    state.searchQuery = query;

    if (DOM.clearSearch) {
        DOM.clearSearch.classList.toggle('hidden', !query);
    }

    renderMenu(state.selectedCategory, query);
}

function clearSearch() {
    state.searchQuery = '';
    if (DOM.menuSearch) {
        DOM.menuSearch.value = '';
    }
    if (DOM.clearSearch) {
        DOM.clearSearch.classList.add('hidden');
    }
    renderMenu(state.selectedCategory, '');
}

// ==========================================
// 7. MODAL FUNCTIONS
// ==========================================

function openItemModal(id) {
    const item = menuItems.find(i => i.id == id) || specialItems.find(i => i.id == id);
    if (!item) return;

    state.selectedItem = item;
    state.selectedItemQty = 1;

    if (DOM.itemModalIcon) {
        DOM.itemModalIcon.innerHTML = `<img src="${item.image}" alt="${item.name}">`;
    }
    if (DOM.itemModalTitle) DOM.itemModalTitle.textContent = item.name;
    if (DOM.itemModalDesc) DOM.itemModalDesc.textContent = item.desc;

    if (DOM.itemModalPrice) DOM.itemModalPrice.textContent = `${CONFIG.currency}${item.price}`;
    if (DOM.itemQtyValue) DOM.itemQtyValue.textContent = '1';
    if (DOM.itemTotalPrice) DOM.itemTotalPrice.textContent = `${CONFIG.currency}${item.price}`;

    const ratingData = state.itemRatingsData[item.id];
    if (DOM.itemModalAvgRating) DOM.itemModalAvgRating.textContent = ratingData ? ratingData.avg.toFixed(1) : '0.0';
    if (DOM.itemModalRatingCount) DOM.itemModalRatingCount.textContent = ratingData ? `(${ratingData.count} تقييم)` : '(0 تقييم)';

    if (DOM.itemReviewsList && DOM.noReviews) {
        const loadReviews = async () => {
            const ratingData = state.itemRatingsData[item.id];
            let reviews = ratingData ? ratingData.reviews : [];

            if (reviews.length === 0 && typeof fetchItemReviews === 'function') {
                reviews = await fetchItemReviews(item.id);
            }

            const textReviews = reviews.filter(r => r.feedback && r.feedback.trim());

            if (textReviews.length > 0) {
                DOM.noReviews.classList.add('hidden');
                DOM.itemReviewsList.innerHTML = textReviews.slice(0, 10).map(review => `
                    <div class="review-card">
                        <div class="review-header">
                            <span class="review-stars">
                                ${'<i data-lucide="star" class="icon-star-filled"></i>'.repeat(review.stars)}
                                ${'<i data-lucide="star"></i>'.repeat(5 - review.stars)}
                            </span>
                            ${review.date ? `<span class="review-date">${formatReviewDate(review.date)}</span>` : ''}
                        </div>
                        <p class="review-text">${escapeHTML(review.feedback)}</p>
                    </div>
                `).join('');
            } else {
                DOM.noReviews.classList.remove('hidden');
                DOM.itemReviewsList.innerHTML = '';
            }
        };
        loadReviews();
    }

    const minusBtn = document.getElementById('itemQtyMinus');
    const plusBtn = document.getElementById('itemQtyPlus');
    const addBtn = document.getElementById('addItemToCart');
    const closeBtn = document.getElementById('closeItemModal');

    if (minusBtn) minusBtn.onclick = () => updateItemModalQty(-1);
    if (plusBtn) plusBtn.onclick = () => updateItemModalQty(1);
    if (addBtn) addBtn.onclick = addSelectedItemToCart;
    if (closeBtn) closeBtn.onclick = () => hideModal(DOM.itemModal);

    showModal(DOM.itemModal);
    if (window.lucide) lucide.createIcons();
}

function updateSpecialsRatings() {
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
}

function updateItemModalQty(change) {
    state.selectedItemQty = Math.max(1, state.selectedItemQty + change);
    if (DOM.itemQtyValue) DOM.itemQtyValue.textContent = state.selectedItemQty;
    if (DOM.itemTotalPrice && state.selectedItem) {
        DOM.itemTotalPrice.textContent = `${CONFIG.currency}${state.selectedItem.price * state.selectedItemQty}`;
    }
}

function addSelectedItemToCart() {
    if (!state.selectedItem) return;
    addToCartWithQty(state.selectedItem.id, state.selectedItemQty);
    hideModal(DOM.itemModal);
    state.selectedItem = null;
    state.selectedItemQty = 1;
}

// ==========================================
// 8. WAITER FUNCTIONS
// ==========================================

async function callWaiter() {
    if (!state.currentTable) {
        showToast('يرجى اختيار طاولة أولاً!', 'error');
        return;
    }

    try {
        const { error } = await supabaseClient
            .from('waiter_calls')
            .insert([{
                table_number: state.currentTable,
                status: 'pending'
            }]);

        if (error) throw error;

        showToast('تم إشعار النادل.', 'success');
    } catch (err) {
        console.error('خطأ في استدعاء النادل:', err.message);
        showToast('فشل إشعار النادل. يرجى المحاولة مرة أخرى.', 'error');
    }
}

// ==========================================
// 9. EVENT LISTENERS
// ==========================================

function setupEventListeners() {
    // UNIVERSAL CLICK DELEGATION
    document.addEventListener('click', (e) => {
        const target = e.target;

        const tableBtn = target.closest('.table-btn-compact, .table-card-premium');
        if (tableBtn) {
            const table = tableBtn.dataset.table;

            document.querySelectorAll('.table-btn-compact, .table-card-premium').forEach(c => {
                c.setAttribute('aria-checked', 'false');
                c.classList.remove('selected');
            });
            tableBtn.setAttribute('aria-checked', 'true');
            tableBtn.classList.add('selected');

            setTimeout(() => setTable(table), 100);
            return;
        }

        if (target.closest('#toggleManualBtn')) {
            toggleManualSelection();
            return;
        }

        const menuAddBtn = target.closest('.btn-menu-item');
        if (menuAddBtn) {
            e.stopPropagation();
            addToCart(menuAddBtn.dataset.id);
            return;
        }

        const specialAddBtn = target.closest('.btn-special');
        if (specialAddBtn) {
            e.stopPropagation();
            e.preventDefault();
            addToCart(specialAddBtn.dataset.id);
            return;
        }

        const foodCard = target.closest('.food-card');
        if (foodCard && !target.closest('.btn-add')) {
            openItemModal(foodCard.dataset.id);
            return;
        }

        if (target.closest('.slide-title, .slide-description, .special-rating')) {
            const slide = target.closest('.slide-content');
            if (slide) {
                const btn = slide.querySelector('.btn-special');
                if (btn) openItemModal(btn.dataset.id);
            }
            return;
        }

        if (target.closest('#itemQtyMinus')) {
            updateItemModalQty(-1);
            return;
        }
        if (target.closest('#itemQtyPlus')) {
            updateItemModalQty(1);
            return;
        }

        if (target.closest('#addItemToCart')) {
            addSelectedItemToCart();
            return;
        }

        if (target.closest('#closeItemModal')) {
            hideModal(DOM.itemModal);
            return;
        }

        if (target.closest('#cartBtn')) {
            openCart();
            return;
        }
        if (target.closest('#closeCart') || target.closest('#cartOverlay')) {
            closeCart();
            return;
        }
        if (target.closest('#placeOrder')) {
            placeOrder();
            return;
        }

        if (target.closest('#viewOrdersBtn') || target.closest('#bottomNavOrdersBtn')) {
            showOrdersModal();
            return;
        }
        if (target.closest('#closeOrdersModal')) {
            hideModal(DOM.ordersModal);
            return;
        }
        if (target.closest('#floatingTrackBtn')) {
            showTrackOrderModal();
            return;
        }
        if (target.closest('#closeTrackOrderModal')) {
            hideModal(DOM.trackOrderModal);
            return;
        }
        if (target.closest('#closeSuccessModal')) {
            hideModal(DOM.successModal);
            return;
        }

        if (target.closest('#callWaiterBtn')) {
            callWaiter();
            return;
        }

        if (target.closest('#closeRatingModal') || target.closest('#skipRating')) {
            hideModal(DOM.ratingModal);
            return;
        }
        if (target.closest('#submitRating')) {
            handleSubmitRatings();
            return;
        }

        if (target.closest('#backToTop')) {
            scrollToTop();
            return;
        }
    });

    // INPUT LISTENERS
    if (DOM.menuSearch) {
        DOM.menuSearch.addEventListener('input', (e) => handleSearch(e.target.value));
        DOM.menuSearch.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') clearSearch();
        });
    }

    if (DOM.categoryTabs) {
        DOM.categoryTabs.forEach(tab => {
            tab.addEventListener('click', () => setCategory(tab.dataset.category));
        });
    }

    if (DOM.clearSearch) {
        DOM.clearSearch.addEventListener('click', clearSearch);
    }

    window.addEventListener('scroll', debounce(handleScroll, 10));
    document.addEventListener('mousemove', throttle(handleMouseMove, 50));
    window.addEventListener('resize', debounce(handleResize, 100));

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) hideModal(modal);
        });
    });

    document.addEventListener('touchmove', (e) => {
        if (document.body.classList.contains('modal-open') || document.body.classList.contains('cart-open')) {
            const target = e.target;
            if (!target.closest('.modal-body') && !target.closest('.cart-content')) {
                e.preventDefault();
            }
        }
    }, { passive: false });
}

// ==========================================
// 10. STORAGE FUNCTIONS
// ==========================================

function saveToStorage() {
    if (!state.currentTable) return;

    const data = {
        cart: state.cart,
        orders: state.orders,
        ratings: state.ratings
    };

    try {
        localStorage.setItem(`rannaghor_table_${state.currentTable}`, JSON.stringify(data));
    } catch (e) {
        showToast('لا يمكن حفظ البيانات. تحقق من إعدادات المتصفح.', 'warning');
    }
}

function loadFromStorage() {
    if (!state.currentTable) return;

    try {
        const data = localStorage.getItem(`rannaghor_table_${state.currentTable}`);
        if (data) {
            const parsed = JSON.parse(data);
            state.cart = parsed.cart || [];
            state.orders = parsed.orders || [];
            state.ratings = parsed.ratings || {};
            updateCart();
        }
    } catch (e) {
        state.cart = [];
        state.orders = [];
        state.ratings = {};
    }
}

// ==========================================
// 11. EXPOSE FUNCTIONS TO GLOBAL SCOPE
// ==========================================

window.updateCartItemQty = updateCartItemQty;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.openItemModal = openItemModal;
window.showRatingModal = showRatingModal;
