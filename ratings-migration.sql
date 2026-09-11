-- ============================================
-- راناغور - ترقية جدول التقييمات
-- شغّل هذا في Supabase Dashboard > SQL Editor
-- ============================================

-- حذف الجدول القديم وإعادة الإنشاء ببنية صحيحة
DROP TABLE IF EXISTS ratings CASCADE;

CREATE TABLE ratings (
  id          bigserial PRIMARY KEY,
  order_number text NOT NULL,
  item_id     text NOT NULL,
  item_name   text NOT NULL DEFAULT '',
  rating      integer NOT NULL,
  feedback    text DEFAULT '',
  table_number integer,
  created_at  timestamptz DEFAULT now(),

  -- تقييم بين 1 و 5 فقط
  CONSTRAINT ratings_rating_check CHECK (rating BETWEEN 1 AND 5),

  -- لا تكرار لنفس الطلب + الصنف
  CONSTRAINT ratings_order_item_unique UNIQUE (order_number, item_id)
);

-- فهارس
CREATE INDEX idx_ratings_item ON ratings(item_id);
CREATE INDEX idx_ratings_created ON ratings(created_at DESC);

-- تفعيل Realtime
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE ratings;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- تفعيل RLS
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- الجميع يقرأ (للقائمة العامة)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='ratings' AND policyname='الجميع يقرأ التقييمات') THEN
    CREATE POLICY "الجميع يقرأ التقييمات" ON ratings FOR SELECT USING (true);
  END IF;
END $$;

-- الجميع يكتب (insert فقط - بدون auth)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='ratings' AND policyname='الجميع يضيف التقييمات') THEN
    CREATE POLICY "الجميع يضيف التقييمات" ON ratings FOR INSERT WITH CHECK (true);
  END IF;
END $$;

-- لا تعديل من الفرونت
-- لا حذف من الفرونت
-- (التعديل والحذف فقط من الـ admin إذا لزم لاحقاً)
