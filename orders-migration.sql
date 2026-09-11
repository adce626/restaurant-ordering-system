-- ============================================
-- راناغور - ترقية جدول الطلبات
-- شغّل هذا في Supabase Dashboard > SQL Editor
-- يضيف vat و status_updated_at والفهارس والـ Realtime
-- ============================================

-- 1. إضافة عمود VAT
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='vat') THEN
        ALTER TABLE orders ADD COLUMN vat numeric NOT NULL DEFAULT 0;
    END IF;
END $$;

-- 2. إضافة عمود status_updated_at
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='status_updated_at') THEN
        ALTER TABLE orders ADD COLUMN status_updated_at timestamptz DEFAULT now();
    END IF;
END $$;

-- 3. تحديثvat للطلبات القديمة
UPDATE orders SET vat = ROUND(subtotal * 0.05 * 100) / 100 WHERE vat = 0 AND subtotal > 0;

-- 4. تحديث status_updated_at للطلبات القديمة
UPDATE orders SET status_updated_at = created_at WHERE status_updated_at IS NULL;

-- 5. إضافة فهارس
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_table ON orders(table_number);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);

-- 6. تفعيل Realtime (قد يكون مفعلاً بالفعل)
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE orders;
    EXCEPTION WHEN duplicate_object THEN
        NULL;
    END;
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE waiter_calls;
    EXCEPTION WHEN duplicate_object THEN
        NULL;
    END;
END $$;

-- 7. تأكيد تفعيل RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE waiter_calls ENABLE ROW LEVEL SECURITY;

-- 8. سياسات الوصول (قد تكون موجودة بالفعل)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='orders' AND policyname='الجميع يقرأ الطلبات') THEN
        CREATE POLICY "الجميع يقرأ الطلبات" ON orders FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='orders' AND policyname='الجميع يكتب الطلبات') THEN
        CREATE POLICY "الجميع يكتب الطلبات" ON orders FOR INSERT WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='orders' AND policyname='الجميع يعدّل الطلبات') THEN
        CREATE POLICY "الجميع يعدّل الطلبات" ON orders FOR UPDATE USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='waiter_calls' AND policyname='الجميع يقرأ النداءات') THEN
        CREATE POLICY "الجميع يقرأ النداءات" ON waiter_calls FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='waiter_calls' AND policyname='الجميع يكتب النداءات') THEN
        CREATE POLICY "الجميع يكتب النداءات" ON waiter_calls FOR INSERT WITH CHECK (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='waiter_calls' AND policyname='الجميع يعدّل النداءات') THEN
        CREATE POLICY "الجميع يعدّل النداءات" ON waiter_calls FOR UPDATE USING (true);
    END IF;
END $$;

-- 9. دالة تحديث updated_at تلقائياً (قد تكون موجودة)
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 10. trigger لتحديث updated_at (قد يكون موجوداً)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='orders_updated_at') THEN
        CREATE TRIGGER orders_updated_at
            BEFORE UPDATE ON orders
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at();
    END IF;
END $$;

-- انتهى! تم ترقية الجدول بنجاح.
