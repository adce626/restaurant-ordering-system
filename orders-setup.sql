-- ============================================
-- راناغور - إعداد جداول الطلبات
-- شغّل هذا في Supabase Dashboard > SQL Editor
-- ============================================

-- حذف الجداول القديمة وإعادة الإنشاء
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS waiter_calls CASCADE;

-- ============================================
-- جدول الطلبات
-- ============================================
CREATE TABLE orders (
  id              bigserial PRIMARY KEY,
  order_number    text NOT NULL UNIQUE,
  table_number    integer NOT NULL,
  items           jsonb NOT NULL DEFAULT '[]',
  subtotal        numeric NOT NULL DEFAULT 0,
  vat             numeric NOT NULL DEFAULT 0,
  total           numeric NOT NULL DEFAULT 0,
  instructions    text DEFAULT '',
  status          text NOT NULL DEFAULT 'received'
                    CHECK (status IN ('received', 'preparing', 'ready', 'served', 'cancelled')),
  status_updated_at timestamptz DEFAULT now(),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- فهارس لتسريع الاستعلامات
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_table ON orders(table_number);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
CREATE INDEX idx_orders_number ON orders(order_number);

-- ============================================
-- جدول نداءات النادل
-- ============================================
CREATE TABLE waiter_calls (
  id              bigserial PRIMARY KEY,
  table_number    integer NOT NULL,
  message         text DEFAULT '',
  status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'resolved')),
  created_at      timestamptz DEFAULT now()
);

CREATE INDEX idx_waiter_calls_status ON waiter_calls(status);

-- ============================================
-- دالة تحديث updated_at تلقائياً
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================
-- تفعيل Realtime للجداول
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE waiter_calls;

-- ============================================
-- تفعيل RLS
-- ============================================
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE waiter_calls ENABLE ROW LEVEL SECURITY;

-- سياسات الطلبات: الجميع يقرأ، الجميع يكتب (للتطبيق)
CREATE POLICY "الجميع يقرأ الطلبات" ON orders
  FOR SELECT USING (true);

CREATE POLICY "الجميع يكتب الطلبات" ON orders
  FOR INSERT WITH CHECK (true);

CREATE POLICY "الجميع يعدّل الطلبات" ON orders
  FOR UPDATE USING (true);

-- سياسات النداءات: الجميع يقرأ، الجميع يكتب
CREATE POLICY "الجميع يقرأ النداءات" ON waiter_calls
  FOR SELECT USING (true);

CREATE POLICY "الجميع يكتب النداءات" ON waiter_calls
  FOR INSERT WITH CHECK (true);

CREATE POLICY "الجميع يعدّل النداءات" ON waiter_calls
  FOR UPDATE USING (true);

-- ============================================
-- بيانات تجريبية (اختياري - للاختبار)
-- ============================================
-- INSERT INTO orders (order_number, table_number, items, subtotal, vat, total, status)
-- VALUES ('ORD-TEST-001', 1, '[{"name":"حمص بالطحينة","price":5000,"qty":2}]', 10000, 500, 10500, 'received');
