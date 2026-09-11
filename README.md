<div align="center">
  <img src="assets/images/Screenshot.png" alt="Rannaghor Banner" width="100%">
  
  <h1>راناغور — Rannaghor</h1>
  <p><strong>نظام طلب وتتبع الطعام للمطاعم العراقية</strong></p>

  <p>
    <a href="https://adce626.github.io/restaurant-ordering-system/" target="_blank" rel="noopener noreferrer"><strong>تجربة مباشرة »</strong></a>
  </p>
</div>

***

## نظرة عامة

**راناغور** نظام ويب عصري لتوصيل الطلبات وإدارتها بين العميل والمطبخ. مبني بلغات الويب الأساسية (HTML, CSS, JavaScript) مع Supabase للتزامن الفعلي (Realtime). لا يحتاج تثبيت تطبيقات — يفتح من المتصفح مباشرة عبر رمز QR على الطاولة.

## الميزات الرئيسية

### واجهة العميل
- كود QR لكل طاولة — العميل يمسحه ويفتح القائمة مباشرة
- قائمة أطباق عراقية مع بحث وتصنيف
- سلة مشتريات مع حساب ضريبة 5% تلقائياً
- تتبع الطلب بالوقت الفعلي (مستلم → قيد التحضير → جاهز → تم التقديم)
- تقييم الأطباق بعد التقديم مع تعليقات نصية

### لوحة المطبخ
- تحديثات فورية عبر Supabase Realtime بدون تحديث الصفحة
- أعمدة الطلبات (جديد، قيد التحضير، جاهز، تم التقديم)
- إشعارات صوتية عند وصول طلب جديد
- شريط حالة الاتصال مع إعادة تلقائية عند الانقطاع
- بحث بالطعام أو رقم الطلب أو الطاولة

### لوحة الإدارة
- إضافة وتعديل وحذف الأصناف
- رفع صور الأطباق إلى Supabase Storage
- تفعيل/تعطيل الأصناف

### نظام التقييمات
- تقييم كل صنف بالطلب على حدة (1-5 نجوم)
- تعليقات نصية اختيارية
- منع التقييم المكرر عبر قاعدة البيانات (UNIQUE constraint)
- عرض متوسط التقييم وعدد المقيمين لكل صنف بالقائمة

## بنية المشروع

```text
restaurant-ordering-system/
├── index.html                  # صفحة العميل الرئيسية
├── management/
│   ├── index.html              # لوحة إدارة الطاولات
│   ├── kitchen.html            # لوحة المطبخ
│   └── admin.html              # لوحة إدارة الأصناف
├── css/
│   ├── style.css               # الأنماط الرئيسية + RTL
│   ├── kitchen.css             # أنماط لوحة المطبخ
│   └── admin.css               # أنماط لوحة الإدارة
├── js/
│   ├── supabase-config.js      # إعدادات Supabase
│   ├── ui.js                   # عناصر DOM والtoast
│   ├── cart.js                 # وظائف السلة
│   ├── orders.js               # نظام الطلبات والتتبع
│   ├── ratings.js              # نظام التقييمات
│   ├── notifications.js        # نظام الإشعارات
│   ├── script.js               # المنطق الرئيسي
│   ├── kitchen.js              # لوحة المطبخ
│   ├── management.js           # إدارة الطاولات
│   └── admin.js                # إدارة الأصناف
├── assets/                     # الصور والأيقونات
├── orders-migration.sql        # ترقية جدول الطلبات
└── ratings-migration.sql       # ترقية جدول التقييمات
```

## التثبيت والتشغيل

### 1. استنساخ المستودع
```bash
git clone https://github.com/adce626/restaurant-ordering-system.git
cd restaurant-ordering-system
```

### 2. إعداد Supabase
1. أنشئ حساب مجاني على [Supabase](https://supabase.com/)
2. أنشئ مشروع جديد
3. شغّل ملف `orders-migration.sql` في SQL Editor (يُنشئ جدول الطلبات مع الفهارس وRLS)
4. شغّل ملف `ratings-migration.sql` في SQL Editor (يُنشئ جدول التقييمات)
5. افتح `js/supabase-config.js` وضع مفاتيحك:
   ```js
   const SUPABASE_URL = 'https://your-project.supabase.co';
   const SUPABASE_ANON_KEY = 'your-anon-key';
   ```

### 3. التشغيل
لا يحتاج Node.js أو أي أدوات بناء.افتح `index.html` في المتصفح أو استخدم VS Code Live Server.

## التكنولوجيا

- **الواجهة:** HTML5, CSS3, JavaScript (ES6+) — بدون أطر عمل
- **التصميم:** واجهة عربية RTL بالكامل، وضع داكن مع تأثيرات Glassmorphism
- **الأيقونات:** [Lucide Icons](https://lucide.dev/)
- **الخادج:** [Supabase](https://supabase.com/) — قاعدة بيانات PostgreSQL مع Realtime وStorage

## الرخصة

مشروع مفتوح المصدر按 MIT License. يمكنك النسخ والتعديل والترخيص لأي غرض.
