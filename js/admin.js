/* ============================================
   راناغور - لوحة الإدارة
   ============================================ */

const ADMIN_CONFIG = {
    SESSION_KEY: 'rannaghor_admin_session',
    SESSION_DURATION: 8 * 60 * 60 * 1000,
    PASSWORD_HASH_KEY: 'rannaghor_admin_pw',
    DEFAULT_PASSWORD: 'admin123'
};

let session = null;
let menuItems = [];
let currentFilter = 'all';
let editingItemId = null;
let deleteTargetId = null;
let selectedFile = null;

const EL = {};

const CATEGORY_LABELS = {
    appetizer: 'مقبلات',
    main: 'أطباق رئيسية',
    grill: 'مشويات',
    dessert: 'حلويات',
    drinks: 'مشروبات'
};

// ===== تشفير كلمة المرور =====
async function hashPassword(pw) {
    const data = new TextEncoder().encode(pw);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ===== كلمة المرور الافتراضية =====
async function initDefaultPassword() {
    try {
        if (!localStorage.getItem(ADMIN_CONFIG.PASSWORD_HASH_KEY)) {
            const hash = await hashPassword(ADMIN_CONFIG.DEFAULT_PASSWORD);
            localStorage.setItem(ADMIN_CONFIG.PASSWORD_HASH_KEY, hash);
        }
    } catch (err) {
        console.error('crypto.subtle غير متوفر:', err);
    }
}

// ===== الجلسة =====
function getSession() {
    try {
        const raw = localStorage.getItem(ADMIN_CONFIG.SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        if (Date.now() - s.loginTime > ADMIN_CONFIG.SESSION_DURATION) {
            localStorage.removeItem(ADMIN_CONFIG.SESSION_KEY);
            return null;
        }
        return s;
    } catch { return null; }
}

function createSession() {
    const s = { loginTime: Date.now(), token: crypto.randomUUID() };
    localStorage.setItem(ADMIN_CONFIG.SESSION_KEY, JSON.stringify(s));
    return s;
}

// ===== Toast =====
function showToast(msg, type = 'info') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    EL.toastContainer.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 3000);
}

// ===== إخفاء نافذة =====
function hideModal(m) { if (m) m.classList.add('hidden'); }

// ===== رفع الصور =====
const IMAGE_MAX_SIZE = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function handleImageSelect(file) {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
        showToast('الصيغة غير مدعومة. استخدم JPG, PNG, أو WebP', 'warning');
        return;
    }
    if (file.size > IMAGE_MAX_SIZE) {
        showToast('حجم الصورة يتجاوز 2MB', 'warning');
        return;
    }
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
        document.getElementById('previewImg').src = e.target.result;
        document.getElementById('imagePreview').classList.remove('hidden');
        document.querySelector('.image-upload-label').style.display = 'none';
    };
    reader.readAsDataURL(file);
}

function clearImageSelection() {
    selectedFile = null;
    document.getElementById('itemImage').value = '';
    document.getElementById('itemImageFile').value = '';
    document.getElementById('previewImg').src = '';
    document.getElementById('imagePreview').classList.add('hidden');
    document.querySelector('.image-upload-label').style.display = '';
}

async function uploadImage(file) {
    const ext = file.name.split('.').pop();
    const path = `menu-items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabaseClient.storage
        .from('menu-images')
        .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    const { data } = supabaseClient.storage.from('menu-images').getPublicUrl(path);
    return data.publicUrl;
}

// ===== تحميل الأصناف =====
async function loadMenuItems() {
    try {
        const { data, error } = await supabaseClient
            .from('menu_items')
            .select('*')
            .order('category', { ascending: true })
            .order('name', { ascending: true });
        if (error) throw error;
        menuItems = data || [];
        renderMenuGrid();
        updateStats();
    } catch (err) {
        console.error('خطأ في جلب الأصناف:', err);
        showToast('خطأ في تحميل الأصناف', 'error');
    }
}

// ===== عرض الأصناف =====
function renderMenuGrid() {
    const filtered = currentFilter === 'all'
        ? menuItems
        : menuItems.filter(i => i.category === currentFilter);

    if (filtered.length === 0) {
        EL.menuGrid.innerHTML = '';
        EL.emptyState.classList.remove('hidden');
        return;
    }
    EL.emptyState.classList.add('hidden');

    EL.menuGrid.innerHTML = filtered.map(item => {
        const avail = item.available !== false;
        const imgSrc = item.image_url || item.image || '';
        const fixedImg = imgSrc ? (imgSrc.startsWith('http') ? imgSrc : '../' + imgSrc.replace(/^\.\.\/+/, '')) : '';

        return `
        <article class="admin-item-card ${avail ? '' : 'unavailable'}" data-id="${item.id}">
            ${fixedImg
                ? `<img src="${fixedImg}" alt="${item.name}" class="admin-item-image" onerror="this.style.display='none'">`
                : `<div class="admin-item-image" style="display:flex;align-items:center;justify-content:center;font-size:2rem;">🍽️</div>`
            }
            <div class="admin-item-body">
                <div class="admin-item-top">
                    <h3 class="admin-item-name">${item.name}</h3>
                    <div>
                        <span class="admin-item-badge ${avail ? 'badge-available' : 'badge-unavailable'}">${avail ? 'متوفر' : 'غير متوفر'}</span>
                        ${item.popular ? '<span class="admin-item-badge badge-popular">مميز</span>' : ''}
                    </div>
                </div>
                <p class="admin-item-desc">${item.description || item.desc || ''}</p>
                <div class="admin-item-price">د.ع ${Number(item.price).toLocaleString('ar-IQ')}</div>
                <div class="admin-item-category">${CATEGORY_LABELS[item.category] || item.category}</div>
                <div class="admin-item-actions">
                    <button class="btn-action btn-toggle-avail" data-action="toggle" data-id="${item.id}" data-available="${avail}">
                        <i data-lucide="${avail ? 'eye-off' : 'eye'}"></i>
                        ${avail ? 'إخفاء' : 'إظهار'}
                    </button>
                    <button class="btn-action btn-edit" data-action="edit" data-id="${item.id}">
                        <i data-lucide="pencil"></i>
                        تعديل
                    </button>
                    <button class="btn-action btn-delete" data-action="delete" data-id="${item.id}">
                        <i data-lucide="trash-2"></i>
                        حذف
                    </button>
                </div>
            </div>
        </article>`;
    }).join('');

    if (window.lucide) lucide.createIcons();
}

// ===== الإحصائيات =====
function updateStats() {
    EL.statTotal.textContent = menuItems.length;
    EL.statAvailable.textContent = menuItems.filter(i => i.available !== false).length;
    EL.statUnavailable.textContent = menuItems.filter(i => i.available === false).length;
    EL.statPopular.textContent = menuItems.filter(i => i.popular).length;
}

// ===== Realtime =====
function setupRealtime() {
    supabaseClient.removeAllChannels();
    supabaseClient.channel('admin-menu')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
            loadMenuItems();
        })
        .subscribe();
}

// ===== تبديل التوفر =====
async function toggleAvailability(id) {
    const item = menuItems.find(i => i.id == id);
    if (!item) return;
    const newAvail = !(item.available !== false);
    try {
        const { error } = await supabaseClient
            .from('menu_items')
            .update({ available: newAvail })
            .eq('id', id);
        if (error) throw error;
        item.available = newAvail;
        renderMenuGrid();
        updateStats();
        showToast(newAvail ? 'تم إظهار الصنف' : 'تم إخفاء الصنف', 'success');
    } catch (err) {
        console.error(err);
        showToast('خطأ في التحديث', 'error');
    }
}

// ===== فتح نافذة التعديل =====
function openEditModal(id) {
    const item = menuItems.find(i => i.id == id);
    if (!item) { showToast('الصنف غير موجود', 'error'); return; }

    editingItemId = id;
    selectedFile = null;
    EL.itemModalTitle.textContent = 'تعديل صنف';
    document.getElementById('itemName').value = item.name || '';
    document.getElementById('itemDesc').value = item.description || item.desc || '';
    document.getElementById('itemPrice').value = item.price || '';
    document.getElementById('itemCategory').value = item.category || '';
    document.getElementById('itemImage').value = item.image_url || item.image || '';
    document.getElementById('itemImageFile').value = '';
    document.getElementById('itemAvailable').checked = item.available !== false;
    document.getElementById('itemPopular').checked = !!item.popular;

    const existingImg = item.image_url || item.image || '';
    if (existingImg) {
        const imgSrc = existingImg.startsWith('http') ? existingImg : '../' + existingImg.replace(/^\.\.\/+/, '');
        document.getElementById('previewImg').src = imgSrc;
        document.getElementById('imagePreview').classList.remove('hidden');
        document.querySelector('.image-upload-label').style.display = 'none';
    } else {
        document.getElementById('previewImg').src = '';
        document.getElementById('imagePreview').classList.add('hidden');
        document.querySelector('.image-upload-label').style.display = '';
    }

    EL.itemModal.classList.remove('hidden');
}

// ===== فتح نافذة الحذف =====
function openDeleteModal(id) {
    const item = menuItems.find(i => i.id == id);
    if (!item) return;
    deleteTargetId = id;
    EL.deleteItemName.textContent = item.name;
    EL.deleteModal.classList.remove('hidden');
}

// ===== فتح نافذة الإضافة =====
function openAddModal() {
    editingItemId = null;
    EL.itemModalTitle.textContent = 'إضافة صنف جديد';
    EL.itemForm.reset();
    document.getElementById('itemAvailable').checked = true;
    document.getElementById('itemPopular').checked = false;
    clearImageSelection();
    EL.itemModal.classList.remove('hidden');
}

// ===== حفظ الصنف =====
async function saveItem() {
    const name = document.getElementById('itemName').value.trim();
    const desc = document.getElementById('itemDesc').value.trim();
    const price = Number(document.getElementById('itemPrice').value);
    const category = document.getElementById('itemCategory').value;
    const image = document.getElementById('itemImage').value.trim();
    const available = document.getElementById('itemAvailable').checked;
    const popular = document.getElementById('itemPopular').checked;

    if (!name) { showToast('اسم الصنف مطلوب', 'warning'); return; }
    if (!category) { showToast('اختر التصنيف', 'warning'); return; }
    if (!price || price <= 0) { showToast('السعر يجب أن يكون رقماً موجباً', 'warning'); return; }

    let imageUrl = image || null;
    if (selectedFile) {
        try {
            showToast('جاري رفع الصورة...', 'info');
            imageUrl = await uploadImage(selectedFile);
        } catch (err) {
            console.error(err);
            showToast('فشل رفع الصورة: ' + (err.message || ''), 'error');
            return;
        }
    }

    const itemData = {
        name,
        description: desc,
        price,
        category,
        image_url: imageUrl,
        available,
        popular
    };

    try {
        if (editingItemId) {
            const { error } = await supabaseClient
                .from('menu_items')
                .update(itemData)
                .eq('id', editingItemId);
            if (error) throw error;
            showToast('تم حفظ التعديلات', 'success');
        } else {
            const { error } = await supabaseClient
                .from('menu_items')
                .insert([itemData]);
            if (error) throw error;
            showToast('تم إضافة الصنف بنجاح', 'success');
        }
        hideModal(EL.itemModal);
        editingItemId = null;
        clearImageSelection();
        await loadMenuItems();
    } catch (err) {
        console.error(err);
        showToast('خطأ في الحفظ: ' + (err.message || ''), 'error');
    }
}

// ===== حذف صنف =====
async function deleteItem() {
    if (!deleteTargetId) return;
    try {
        const { error } = await supabaseClient
            .from('menu_items')
            .delete()
            .eq('id', deleteTargetId);
        if (error) throw error;
        menuItems = menuItems.filter(i => i.id != deleteTargetId);
        renderMenuGrid();
        updateStats();
        showToast('تم حذف الصنف', 'success');
        hideModal(EL.deleteModal);
        deleteTargetId = null;
    } catch (err) {
        console.error(err);
        showToast('خطأ في الحذف', 'error');
    }
}

// ===== تهيئة =====
document.addEventListener('DOMContentLoaded', async () => {
    // تعبئة عناصر DOM
    EL.loginScreen = document.getElementById('loginScreen');
    EL.adminPanel = document.getElementById('adminPanel');
    EL.loginForm = document.getElementById('loginForm');
    EL.loginPassword = document.getElementById('loginPassword');
    EL.loginError = document.getElementById('loginError');
    EL.menuGrid = document.getElementById('menuGrid');
    EL.emptyState = document.getElementById('emptyState');
    EL.itemModal = document.getElementById('itemModal');
    EL.itemForm = document.getElementById('itemForm');
    EL.itemModalTitle = document.getElementById('itemModalTitle');
    EL.deleteModal = document.getElementById('deleteModal');
    EL.deleteItemName = document.getElementById('deleteItemName');
    EL.toastContainer = document.getElementById('toastContainer');
    EL.statTotal = document.getElementById('statTotal');
    EL.statAvailable = document.getElementById('statAvailable');
    EL.statUnavailable = document.getElementById('statUnavailable');
    EL.statPopular = document.getElementById('statPopular');

    try {
        await initDefaultPassword();
    } catch (err) {
        console.error('فشل تهيئة كلمة المرور الافتراضية:', err);
    }

    // فحص الجلسة
    session = getSession();
    if (session) {
        EL.loginScreen.classList.add('hidden');
        EL.adminPanel.classList.remove('hidden');
        loadMenuItems();
        setupRealtime();
    } else {
        EL.loginScreen.classList.remove('hidden');
        EL.adminPanel.classList.add('hidden');
    }

    if (window.lucide) lucide.createIcons();

    // === تسجيل الدخول ===
    EL.loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const hash = await hashPassword(EL.loginPassword.value);
            const stored = localStorage.getItem(ADMIN_CONFIG.PASSWORD_HASH_KEY);
            if (hash === stored) {
                session = createSession();
                EL.loginScreen.classList.add('hidden');
                EL.adminPanel.classList.remove('hidden');
                loadMenuItems();
                setupRealtime();
            } else {
                EL.loginError.classList.remove('hidden');
                EL.loginPassword.value = '';
            }
        } catch (err) {
            console.error('خطأ في تسجيل الدخول:', err);
            EL.loginError.classList.remove('hidden');
            EL.loginPassword.value = '';
        }
    });

    // === إظهار/إخفاء كلمة المرور ===
    document.getElementById('togglePassword').addEventListener('click', () => {
        const inp = EL.loginPassword;
        inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    // === خروج ===
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem(ADMIN_CONFIG.SESSION_KEY);
        session = null;
        supabaseClient.removeAllChannels();
        EL.loginScreen.classList.remove('hidden');
        EL.adminPanel.classList.add('hidden');
        EL.loginPassword.value = '';
    });

    // === إضافة صنف ===
    document.getElementById('addNewItemBtn').addEventListener('click', openAddModal);

    // === حفظ صنف ===
    document.getElementById('saveItemBtn').addEventListener('click', saveItem);

    // === إغلاق النوافذ ===
    document.getElementById('closeItemModal').addEventListener('click', () => hideModal(EL.itemModal));
    document.getElementById('cancelItemModal').addEventListener('click', () => hideModal(EL.itemModal));
    document.getElementById('confirmDelete').addEventListener('click', deleteItem);
    document.getElementById('cancelDelete').addEventListener('click', () => hideModal(EL.deleteModal));

    // === إغلاق بالخلفية ===
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
        bd.addEventListener('click', () => hideModal(bd.closest('.modal')));
    });

    // === رفع الصور ===
    const imageFile = document.getElementById('itemImageFile');
    const uploadArea = document.getElementById('imageUploadArea');

    imageFile.addEventListener('change', (e) => {
        if (e.target.files[0]) handleImageSelect(e.target.files[0]);
    });

    document.getElementById('removeImage').addEventListener('click', (e) => {
        e.preventDefault();
        clearImageSelection();
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        if (e.dataTransfer.files[0]) handleImageSelect(e.dataTransfer.files[0]);
    });

    // === فلترة التصنيفات ===
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.category;
            renderMenuGrid();
        });
    });

    // === أزرار الأصناف (Event Delegation) ===
    EL.menuGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        const id = btn.dataset.id;

        if (action === 'edit') openEditModal(id);
        else if (action === 'delete') openDeleteModal(id);
        else if (action === 'toggle') toggleAvailability(id);
    });

    // === ESC لإغلاق ===
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideModal(EL.itemModal);
            hideModal(EL.deleteModal);
        }
    });
});
