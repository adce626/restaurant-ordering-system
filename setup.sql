-- ============================================
-- راناغور - إعداد جدول الأصناف
-- انفذ هذا في Supabase Dashboard > SQL Editor
-- ============================================

-- حذف الجدول القديم وإعادة الإنشاء
DROP TABLE IF EXISTS menu_items;

CREATE TABLE menu_items (
  id            bigserial PRIMARY KEY,
  name          text NOT NULL,
  description   text DEFAULT '',
  price         numeric NOT NULL DEFAULT 0,
  category      text NOT NULL DEFAULT 'main',
  image_url     text DEFAULT '',
  available     boolean NOT NULL DEFAULT true,
  popular       boolean NOT NULL DEFAULT false,
  is_special    boolean NOT NULL DEFAULT false,
  original_price numeric,
  created_at    timestamptz DEFAULT now()
);

-- تفعيل RLS
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

-- سياسات الوصول
CREATE POLICY "الجميع يقرأون" ON menu_items FOR SELECT USING (true);
CREATE POLICY "الإدارة تضيف" ON menu_items FOR INSERT WITH CHECK (true);
CREATE POLICY "الإدارة تعدّل" ON menu_items FOR UPDATE USING (true);
CREATE POLICY "الإدارة تحذف" ON menu_items FOR DELETE USING (true);

-- ============================================
-- تعبئة الأصناف العراقية
-- ============================================

-- مقبلات
INSERT INTO menu_items (name, description, price, category, image_url, available, popular) VALUES
('حمص بالطحينة', 'حمص طازج مخفوق مع طحينة وزيت زيتون', 5000, 'appetizer', 'assets/images/food/samosa.jpg', true, true),
('متبل باذنجان', 'باذنجان مشوي مخفوق مع طحينة وثوم', 5000, 'appetizer', 'assets/images/food/chotpoti.jpg', true, true),
('فتوش', 'سلطة عراقية مع خبز مقرمش ودبس الرمان', 4000, 'appetizer', 'assets/images/food/beguni.jpg', true, false),
('سلطة عراقية', 'خضار طازجة مع الليمون والزعتر', 3500, 'appetizer', 'assets/images/food/fuchka.jpg', true, false),
('كبة مشوية', 'كبة بطحينة البنجر مشوية على الفحم', 8000, 'appetizer', 'assets/images/food/singara.jpg', true, false),
('ورق عنب', 'ورق عنب محشي بالأرز واللحم المفروم', 6000, 'appetizer', 'assets/images/food/peyaju.jpg', true, false),
('تبولة', 'بقدونس ناعم مع بصل وطماطم وليمون', 4000, 'appetizer', 'assets/images/food/jhalmuri.jpg', true, false),

-- أطباق رئيسية
('مسكوف', 'سمك مشوي على الجذور مع أرز عراقي', 18000, 'main', 'assets/images/food/ilish-bhapa.jpg', true, true),
('قوزي', 'أرز مع لحم ضأن ومكسرات', 15000, 'main', 'assets/images/food/mutton-leg-roast.jpg', true, false),
('تريشي', 'أرز مع بازلاء ولحم مطهو ببطء', 12000, 'main', 'assets/images/food/mutton-bhuna.jpg', true, false),
('دزبري', 'خضار محشوة بالأرز واللحم بصوص الطماطم', 14000, 'main', 'assets/images/food/beef-kala-bhuna.jpg', true, false),
('برياني عراقي', 'أرز معطر بالهيل والقرفة مع لحم أو دجاج', 13000, 'main', 'assets/images/food/kacchi-biriyani.jpg', true, true),
('تابعة دجاج', 'دجاج مشوي مع أرز وسلطة', 16000, 'main', 'assets/images/food/chicken-kosha.jpg', true, false),
('كبسة دجاج', 'أرز معطر مع دجاج طازج وبهارات خاصة', 11000, 'main', 'assets/images/food/chicken-biriyani.jpg', true, false),

-- مشويات
('كباب لحم', 'لحم بقري مشوي على الفحم مع بهارات خاصة', 14000, 'grill', 'assets/images/food/beef-seekh-kebab.jpg', true, true),
('تكه دجاج', 'صدور دجاج متبلة بالتوابل العراقية مشوية', 12000, 'grill', 'assets/images/food/chicken-tikka.jpg', true, false),
('شيش طاووق', 'شرائح دجاج متبلة بالأعشاب والليمون', 13000, 'grill', 'assets/images/food/tangri-kebab.jpg', true, false),
('كفتة مشوية', 'لحم مفروم متبل مشوي على أسياخ', 11000, 'grill', 'assets/images/food/reshmi-kebab.jpg', true, false),
('مشكل مشاوي', 'تشكيلة من الكباب والشيش والكفتة مع الأرز', 22000, 'grill', 'assets/images/food/mutton-boti-kebab.jpg', true, false),
('ريش غنم', 'أضلاع غنم مشوية بالتوابل العراقية', 18000, 'grill', 'assets/images/food/mutton-leg-roast.jpg', true, false),

-- حلويات
('بقلاوة', 'بقلاوة بالفستق والقطر', 6000, 'dessert', 'assets/images/food/jilapi.jpg', true, true),
('كنافة نابلسية', 'كنافة بالجبنة مع قطر الزهر', 7000, 'dessert', 'assets/images/food/chomchom.jpg', true, false),
('حلقوم', 'حلقوم عراقي تقليدي بالفستق', 5000, 'dessert', 'assets/images/food/roshogolla.jpg', true, false),
('مهلبية', 'حلوى حليب ناعمة مع ماء الزهر', 4000, 'dessert', 'assets/images/food/mishti-doi.jpg', true, false),
('أم علي', 'حلوى مصرية مع المكسرات والعسل', 7000, 'dessert', 'assets/images/food/rasmalai.jpg', true, false),

-- مشروبات
('شاي عراقي', 'شاي أحمر محضر بالطريقة العراقية', 2000, 'drinks', 'assets/images/food/tea.jpg', true, true),
('لبن عيران', 'لبن رائب منعش مع نكهة النعناع', 3000, 'drinks', 'assets/images/food/lassi.jpg', true, false),
('عصير رمان', 'عصير رمان طازج طبيعي', 4000, 'drinks', 'assets/images/food/lemonade.jpg', true, false),
('قهوة عربية', 'قهوة عربية بالهيل مع التمر', 3000, 'drinks', 'assets/images/food/coffee.jpg', true, false),
('شمام بالنعناع', 'عصير شمام طازج مع أوراق النعناع', 3500, 'drinks', 'assets/images/food/mango-lassi.jpg', true, false);

-- أصناف مميزة
INSERT INTO menu_items (name, description, price, category, image_url, available, popular, is_special, original_price) VALUES
('مسكوف كامل', 'سمك مشوي كامل مع أرز عراقي وخضار مشوية - وجبة مميزة للعائلات', 25000, 'main', 'assets/images/food/whole-tandoori-chicken.jpg', true, false, true, 30000),
('مشكل مشاوي فاخر', 'تشكيلة فاخرة من جميع أنواع المشاوي مع الأرز والسلط - يكفي 3-4 أشخاص', 35000, 'grill', 'assets/images/food/chicken-tikka.jpg', true, false, true, 40000);
