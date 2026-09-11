/* ============================================
   RANNAGHOR - NOTIFICATION SYSTEM
   Audio, Browser Notifications, Vibration, Kitchen Toast
   ============================================ */

const NotificationSystem = (() => {
    let audioEnabled = false;
    let browserNotificationEnabled = false;
    let audioCtx = null;

    const SOUNDS = {
        newOrder: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3',
        statusUpdate: 'https://assets.mixkit.co/active_storage/sfx/2557/2557-preview.mp3',
        alert: 'https://assets.mixkit.co/active_storage/sfx/1136/1136-preview.mp3'
    };

    function init() {
        const consent = localStorage.getItem('rannaghor_sound_consent');
        if (consent === 'true') {
            audioEnabled = true;
        }
        const bnConsent = localStorage.getItem('rannaghor_browser_notif_consent');
        if (bnConsent === 'true' && 'Notification' in window) {
            browserNotificationEnabled = true;
        }
    }

    function requestAudioConsent() {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'modal visible';
            modal.id = 'soundConsentModal';
            modal.innerHTML = `
                <div class="modal-backdrop" style="position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:9998;"></div>
                <div class="modal-content" style="position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:9999;
                    background:var(--bg-secondary,#1a1a2e);border-radius:16px;padding:32px;max-width:400px;width:90%;text-align:center;
                    border:1px solid rgba(255,255,255,0.1);box-shadow:0 20px 60px rgba(0,0,0,0.5);">
                    <div style="font-size:48px;margin-bottom:16px;">🔔</div>
                    <h3 style="color:#fff;margin-bottom:12px;font-size:18px;">تفعيل الإشعارات الصوتية</h3>
                    <p style="color:rgba(255,255,255,0.7);margin-bottom:24px;font-size:14px;">
                        هل تريد تفعيل الأصوات عند وصول طلبات جديدة؟<br>
                        يمكنك تغيير هذا من الإعدادات لاحقاً.
                    </p>
                    <div style="display:flex;gap:12px;justify-content:center;">
                        <button id="enableSoundBtn" style="flex:1;padding:12px;border-radius:8px;border:none;
                            background:linear-gradient(135deg,#FF8C00,#DC143C);color:#fff;font-size:14px;cursor:pointer;font-family:inherit;">
                            تفعيل الصوت
                        </button>
                        <button id="skipSoundBtn" style="flex:1;padding:12px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);
                            background:transparent;color:rgba(255,255,255,0.7);font-size:14px;cursor:pointer;font-family:inherit;">
                            تخطي
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            document.getElementById('enableSoundBtn').onclick = () => {
                audioEnabled = true;
                localStorage.setItem('rannaghor_sound_consent', 'true');
                playSound(SOUNDS.newOrder);
                modal.remove();
                resolve(true);
            };
            document.getElementById('skipSoundBtn').onclick = () => {
                audioEnabled = false;
                localStorage.setItem('rannaghor_sound_consent', 'false');
                modal.remove();
                resolve(false);
            };
        });
    }

    function playSound(url, volume = 1.0) {
        if (!audioEnabled) return;
        try {
            const audio = new Audio(url);
            audio.volume = Math.min(1, Math.max(0, volume));
            audio.play().catch(() => {});
        } catch (e) {}
    }

    function playNewOrderSound() {
        playSound(SOUNDS.newOrder, 1.0);
    }

    function playStatusUpdateSound() {
        playSound(SOUNDS.statusUpdate, 0.6);
    }

    function playAlertSound() {
        playSound(SOUNDS.alert, 0.8);
    }

    function vibrate(pattern) {
        if ('vibrate' in navigator) {
            navigator.vibrate(pattern);
        }
    }

    function requestBrowserNotificationPermission() {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'granted') {
            browserNotificationEnabled = true;
            return;
        }
        if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    browserNotificationEnabled = true;
                    localStorage.setItem('rannaghor_browser_notif_consent', 'true');
                }
            });
        }
    }

    function sendBrowserNotification(title, body, icon) {
        if (!browserNotificationEnabled || !('Notification' in window)) return;
        if (Notification.permission !== 'granted') return;
        try {
            const notif = new Notification(title, {
                body: body,
                icon: icon || '../assets/images/logo.png',
                badge: '../assets/images/logo.png',
                tag: 'rannaghor-notif',
                renotify: true
            });
            setTimeout(() => notif.close(), 8000);
        } catch (e) {}
    }

    function showKitchenToast(message, type = 'new-order', duration = 8000) {
        let container = document.getElementById('kitchenToastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'kitchenToastContainer';
            container.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:10000;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:500px;width:90%;';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `kitchen-toast kitchen-toast-${type}`;
        toast.style.cssText = `
            background:${type === 'new-order' ? 'linear-gradient(135deg,#FF8C00,#DC143C)' : type === 'alert' ? 'linear-gradient(135deg,#DC143C,#8B0000)' : 'linear-gradient(135deg,#10b981,#059669)'};
            color:#fff;padding:16px 24px;border-radius:12px;font-size:15px;font-weight:600;
            box-shadow:0 8px 32px rgba(0,0,0,0.4);pointer-events:auto;cursor:pointer;
            display:flex;align-items:center;gap:12px;font-family:'Noto Kufi Arabic',sans-serif;
            animation:toastSlideIn 0.4s cubic-bezier(0.16,1,0.3,1);transition:all 0.3s ease;
            border:1px solid rgba(255,255,255,0.2);
        `;
        toast.innerHTML = message;
        toast.onclick = () => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => toast.remove(), 300);
        };

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px)';
            setTimeout(() => toast.remove(), 300);
        }, duration);

        if (!document.getElementById('kitchenToastStyle')) {
            const style = document.createElement('style');
            style.id = 'kitchenToastStyle';
            style.textContent = `
                @keyframes toastSlideIn {
                    from { opacity:0; transform:translateY(-30px) scale(0.95); }
                    to { opacity:1; transform:translateY(0) scale(1); }
                }
            `;
            document.head.appendChild(style);
        }
    }

    function showNewOrderNotification(orderNumber, tableNumber) {
        playNewOrderSound();
        vibrate([200, 100, 200]);
        showKitchenToast(
            `<span style="font-size:20px;">🍽️</span> طلب جديد #${orderNumber} — الطاولة ${tableNumber}`,
            'new-order',
            12000
        );
        sendBrowserNotification(
            `طلب جديد #${orderNumber}`,
            `الطاولة ${tableNumber} — في انتظار التأكيد`,
            '../assets/images/logo.png'
        );
    }

    function showStatusUpdateNotification(orderNumber, newStatus) {
        playStatusUpdateSound();
        const statusLabels = { preparing: 'قيد التحضير', ready: 'جاهز للتقديم', served: 'تم التقديم', received: 'مستلم' };
        const statusEmojis = { preparing: '👨‍🍳', ready: '🍽️', served: '✅', received: '📥' };
        showKitchenToast(
            `<span style="font-size:18px;">${statusEmojis[newStatus] || '🔔'}</span> #${orderNumber} → ${statusLabels[newStatus] || newStatus}`,
            'status-update',
            6000
        );
    }

    function showWaiterCallNotification(tableNumber) {
        playAlertSound();
        vibrate([100, 50, 100, 50, 100]);
        showKitchenToast(
            `<span style="font-size:18px;">🔔</span> الطاولة ${tableNumber} تستدعي النادل!`,
            'alert',
            15000
        );
        sendBrowserNotification(
            `نداء من الطاولة ${tableNumber}`,
            'الطاولة تستدعي النادل!',
            '../assets/images/logo.png'
        );
    }

    return {
        init,
        requestAudioConsent,
        requestBrowserNotificationPermission,
        playNewOrderSound,
        playStatusUpdateSound,
        playAlertSound,
        vibrate,
        showKitchenToast,
        showNewOrderNotification,
        showStatusUpdateNotification,
        showWaiterCallNotification,
        isAudioEnabled: () => audioEnabled,
        toggleAudio: (enabled) => {
            audioEnabled = enabled;
            localStorage.setItem('rannaghor_sound_consent', String(enabled));
        }
    };
})();
