-- ==========================================
-- راناغور - إعداد Supabase Storage
-- شغّل هذا السكريبت من Supabase Dashboard → SQL Editor
-- ==========================================

-- 1. إنشاء Storage Bucket للصور
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'menu-images',
    'menu-images',
    true,
    2097152,  -- 2MB
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- 2. سياسة السماح للجميع بالقراءة
CREATE POLICY "Public read access for menu images"
ON storage.objects FOR SELECT
USING (bucket_id = 'menu-images');

-- 3. سياسة السماح للمستخدمين المصادقين بالرفع
CREATE POLICY "Authenticated upload for menu images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'menu-images');

-- 4. سياسة السماح للمستخدمين المصادقين بالحذف
CREATE POLICY "Authenticated delete for menu images"
ON storage.objects FOR DELETE
USING (bucket_id = 'menu-images');
