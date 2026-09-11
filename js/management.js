/**
 * راناغور - إدارة الطاولات
 */

document.addEventListener('DOMContentLoaded', () => {
    const tableInput = document.getElementById('tableCount');

    // تحميل عدد الطاولات المحفوظ
    const savedCount = localStorage.getItem('rannaghor_table_count');
    if (savedCount && tableInput) {
        tableInput.value = savedCount;
    }

    renderQRManagementGrid();

    // مراقبة تغييرات عدد الطاولات
    if (tableInput) {
        tableInput.addEventListener('input', () => {
            localStorage.setItem('rannaghor_table_count', tableInput.value);

            clearTimeout(tableInput._timeout);
            tableInput._timeout = setTimeout(renderQRManagementGrid, 300);
        });
    }

    if (window.lucide) {
        lucide.createIcons();
    }
});

/**
 * عرض شبكة رموز QR وروابط الطاولات
 */
function renderQRManagementGrid() {
    const qrGridContainer = document.getElementById('qrGridContainer');
    const tableInput = document.getElementById('tableCount');
    if (!qrGridContainer) return;

    const tableCount = parseInt(tableInput?.value) || parseInt(tableInput?.getAttribute('value')) || 4;
    const baseUrl = window.location.href.split('management/')[0];

    qrGridContainer.innerHTML = '';
    const fragment = document.createDocumentFragment();

    for (let i = 1; i <= tableCount; i++) {
        const tableNum = i;
        const orderUrl = `${baseUrl}index.html?table=${tableNum}`;

        const card = document.createElement('div');
        card.className = 'qr-management-card';

        card.innerHTML = `
            <div class="qr-card-header">
                <span class="qr-table-number">الطاولة ${tableNum}</span>
                <button class="btn-icon-qr" title="تنزيل QR" onclick="downloadQR('${tableNum}', 'https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&data=${encodeURIComponent(orderUrl)}&color=0d0500')">
                    <i data-lucide="download"></i>
                </button>
            </div>
            <div class="qr-card-body">
                <img 
                    src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(orderUrl)}&color=0d0500" 
                    alt="QR الطاولة ${tableNum}"
                    loading="lazy"
                    class="qr-preview"
                />
            </div>
            <div class="qr-card-footer">
                <button class="btn btn-primary btn-sm btn-full" onclick="openTable('${orderUrl}')">
                    <i data-lucide="external-link"></i>
                    <span>فتح قائمة الطاولة</span>
                </button>
            </div>
        `;

        fragment.appendChild(card);
    }

    qrGridContainer.appendChild(fragment);

    if (window.lucide) {
        lucide.createIcons();
    }
}

/**
 * فتح قائمة طاولة في نافذة جديدة
 * @param {string} url - رابط طلب الطاولة
 */
window.openTable = (url) => {
    window.open(url, '_blank');
};

/**
 * تنزيل رمز QR كصورة PNG
 * @param {string} tableNum - رقم الطاولة
 * @param {string} url - رابط صورة QR
 */
window.downloadQR = async (tableNum, url) => {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `طاولة-${tableNum}-qr.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectBlob(blobUrl), 100);
    } catch (error) {
        console.error('خطأ في التنزيل:', error);
        alert("فشل تنزيل رمز QR.");
    }
};
