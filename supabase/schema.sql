-- ============================================================================
-- Kwanza Market — Schema Completo para Supabase (PostgreSQL + RLS + Storage)
-- Execute este script no SQL Editor do seu projeto Supabase:
-- https://supabase.com/dashboard/project/orwzoxxwvqbjglrosbcf/sql/new
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabela de Cadastros (Compradores, Vendedores, Afiliados e Administradores)
CREATE TABLE IF NOT EXISTS public.registrations (
  id TEXT PRIMARY KEY DEFAULT ('reg-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL UNIQUE CHECK (char_length(trim(email)) BETWEEN 5 AND 160),
  phone TEXT,
  whatsapp TEXT,
  role TEXT NOT NULL DEFAULT 'aluno' CHECK (role IN ('aluno', 'vendedor', 'afiliado', 'admin')),
  vendor_name TEXT,
  category_focus TEXT CHECK (
    category_focus IS NULL OR category_focus IN (
      'tecnologia', 'agropecuaria', 'comercio_geral',
      'cosmetica_higiene', 'vestuario_moda', 'produtos_digitais'
    )
  ),
  social_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  lat DOUBLE PRECISION NOT NULL DEFAULT -8.8383,
  lng DOUBLE PRECISION NOT NULL DEFAULT 13.2344,
  address TEXT NOT NULL DEFAULT 'Luanda, Angola',
  province TEXT NOT NULL DEFAULT 'Luanda',
  municipality TEXT,
  place_id TEXT,
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS whatsapp TEXT;

-- 2. Tabela de Produtos (6 Categorias Nacionais + Entrega Digital)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY DEFAULT ('km-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  seller_reg_id TEXT REFERENCES public.registrations(id) ON DELETE SET NULL,
  seller_auth_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 200),
  description TEXT NOT NULL,
  price NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
  original_price NUMERIC(14, 2),
  featured BOOLEAN NOT NULL DEFAULT TRUE,
  category TEXT NOT NULL CHECK (
    category IN (
      'tecnologia', 'agropecuaria', 'comercio_geral',
      'cosmetica_higiene', 'vestuario_moda', 'produtos_digitais'
    )
  ),
  subcategory TEXT NOT NULL,
  image_url TEXT NOT NULL,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  stock NUMERIC(14, 2) NOT NULL DEFAULT 1 CHECK (stock >= 0),
  stock_unit TEXT NOT NULL DEFAULT 'unidade',
  province TEXT NOT NULL DEFAULT 'Luanda',
  municipality TEXT,
  digital_file JSONB,
  course_modules JSONB,
  video_url TEXT,
  payment_info JSONB,
  vendor TEXT NOT NULL,
  rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
  reviews INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS stock_unit TEXT NOT NULL DEFAULT 'unidade';
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS payment_info JSONB;
ALTER TABLE public.products
  ALTER COLUMN stock TYPE NUMERIC(14, 2);

-- 3. Tabela de Pedidos / Compras
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  buyer_auth_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  buyer_reg_id TEXT REFERENCES public.registrations(id) ON DELETE SET NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('express', 'referencia', 'transferencia', 'paypay', 'visa')
  ),
  total_amount NUMERIC(14, 2) NOT NULL CHECK (total_amount >= 0),
  delivery_location JSONB,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'delivered', 'cancelled')),
  digital_authorized BOOLEAN NOT NULL DEFAULT FALSE,
  digital_authorized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS digital_authorized BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS digital_authorized_at TIMESTAMPTZ;

-- 4. Vista Pública para o Diretório Nacional (expõe telefone e WhatsApp para contacto direto)
DROP VIEW IF EXISTS public.marketplace_map_pins;
CREATE VIEW public.marketplace_map_pins AS
SELECT
  id,
  name,
  vendor_name,
  phone,
  whatsapp,
  role,
  category_focus,
  status,
  lat,
  lng,
  address,
  province,
  municipality,
  place_id,
  created_at
FROM public.registrations
WHERE status = 'approved'
  AND role IN ('vendedor', 'aluno');

GRANT SELECT ON public.marketplace_map_pins TO anon, authenticated;

-- 5. Função Auxiliar de Administrador (JWT verificado + tabela registrations)
CREATE OR REPLACE FUNCTION public.is_kwanza_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'bernardoariano@gmail.com'
    OR EXISTS (
      SELECT 1
      FROM public.registrations r
      WHERE r.auth_user_id = auth.uid()
        AND r.role = 'admin'
        AND r.status = 'approved'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_seller_in_order(p_items JSONB)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb)) AS item
    WHERE EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = (item ->> 'id')
        AND p.seller_auth_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.registrations r
      WHERE (
        r.auth_user_id = auth.uid()
        OR lower(trim(r.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
      )
      AND r.role = 'vendedor'
      AND r.status = 'approved'
      AND (
        (NULLIF(trim(r.vendor_name), '') IS NOT NULL AND lower(trim(r.vendor_name)) = lower(trim(coalesce(item ->> 'vendor', ''))))
        OR lower(trim(r.name)) = lower(trim(coalesce(item ->> 'vendor', '')))
        OR EXISTS (
          SELECT 1
          FROM public.products p
          WHERE p.id = (item ->> 'id')
            AND (
              p.seller_auth_id = auth.uid()
              OR p.seller_reg_id = r.id
              OR (NULLIF(trim(r.vendor_name), '') IS NOT NULL AND lower(trim(p.vendor)) = lower(trim(r.vendor_name)))
              OR lower(trim(p.vendor)) = lower(trim(r.name))
            )
        )
      )
    )
  );
$$;

-- 6. Trigger Automático ao Registar Utilizador no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  user_email TEXT := lower(trim(COALESCE(NEW.email, '')));
  requested_role TEXT := COALESCE(meta ->> 'role', 'aluno');
  assigned_role TEXT;
  assigned_status TEXT;
BEGIN
  IF user_email = 'bernardoariano@gmail.com' THEN
    assigned_role := 'admin';
    assigned_status := 'approved';
  ELSE
    assigned_role := CASE
      WHEN requested_role IN ('aluno', 'vendedor', 'afiliado') THEN requested_role
      ELSE 'aluno'
    END;
    assigned_status := 'pending';
  END IF;

  INSERT INTO public.registrations (
    auth_user_id,
    name,
    email,
    phone,
    whatsapp,
    role,
    vendor_name,
    category_focus,
    social_url,
    status,
    lat,
    lng,
    address,
    province,
    municipality,
    place_id
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(meta ->> 'name'), ''), split_part(user_email, '@', 1)),
    user_email,
    NULLIF(trim(meta ->> 'phone'), ''),
    COALESCE(NULLIF(trim(meta ->> 'whatsapp'), ''), NULLIF(trim(meta ->> 'phone'), '')),
    assigned_role,
    CASE WHEN assigned_role = 'vendedor' THEN NULLIF(trim(meta ->> 'vendor_name'), '') ELSE NULL END,
    CASE WHEN assigned_role = 'vendedor' THEN NULLIF(trim(meta ->> 'category_focus'), '') ELSE NULL END,
    CASE WHEN assigned_role = 'afiliado' THEN NULLIF(trim(meta ->> 'social_url'), '') ELSE NULL END,
    assigned_status,
    COALESCE((meta ->> 'lat')::double precision, -8.8383),
    COALESCE((meta ->> 'lng')::double precision, 13.2344),
    COALESCE(NULLIF(trim(meta ->> 'address'), ''), 'Luanda, Angola'),
    COALESCE(NULLIF(trim(meta ->> 'province'), ''), 'Luanda'),
    NULLIF(trim(meta ->> 'municipality'), ''),
    NULLIF(trim(meta ->> 'place_id'), '')
  )
  ON CONFLICT (email) DO UPDATE
  SET auth_user_id = EXCLUDED.auth_user_id,
      phone = COALESCE(EXCLUDED.phone, public.registrations.phone),
      whatsapp = COALESCE(EXCLUDED.whatsapp, public.registrations.whatsapp);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 7. RPC Atómico para Criar Pedido e Atualizar Stock com Preços do Servidor
CREATE OR REPLACE FUNCTION public.place_marketplace_order(
  p_buyer_name TEXT,
  p_buyer_email TEXT,
  p_payment_method TEXT,
  p_delivery_location JSONB,
  p_items JSONB
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_product public.products%ROWTYPE;
  v_qty NUMERIC(14, 2);
  v_total NUMERIC(14, 2) := 0;
  v_order_code TEXT;
  v_reg_id TEXT;
  v_order public.orders%ROWTYPE;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'O carrinho está vazio.';
  END IF;

  IF p_payment_method NOT IN ('express', 'referencia', 'transferencia', 'paypay', 'visa') THEN
    RAISE EXCEPTION 'Método de pagamento inválido.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(0.01, COALESCE((v_item ->> 'quantity')::numeric, 1));
    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item ->> 'id')
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produto não encontrado: %', (v_item ->> 'id');
    END IF;

    IF v_product.category <> 'produtos_digitais' THEN
      IF v_product.stock < v_qty THEN
        RAISE EXCEPTION 'Stock insuficiente para %', v_product.title;
      END IF;
      UPDATE public.products
      SET stock = stock - v_qty
      WHERE id = v_product.id;
    END IF;

    v_total := v_total + (v_product.price * v_qty);
  END LOOP;

  SELECT id INTO v_reg_id
  FROM public.registrations
  WHERE auth_user_id = auth.uid()
  LIMIT 1;

  v_order_code := 'KM-' || lpad((floor(random() * 9000 + 1000))::int::text, 4, '0');

  INSERT INTO public.orders (
    order_code,
    buyer_auth_id,
    buyer_reg_id,
    buyer_name,
    buyer_email,
    payment_method,
    total_amount,
    delivery_location,
    items,
    status
  )
  VALUES (
    v_order_code,
    auth.uid(),
    v_reg_id,
    COALESCE(NULLIF(trim(p_buyer_name), ''), 'Cliente Kwanza Market'),
    COALESCE(NULLIF(trim(p_buyer_email), ''), 'cliente@kwanzamarket.ao'),
    p_payment_method,
    v_total,
    p_delivery_location,
    p_items,
    'confirmed'
  )
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_marketplace_order(TEXT, TEXT, TEXT, JSONB, JSONB) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.authorize_marketplace_digital_order(
  p_order_id UUID,
  p_authorized BOOLEAN
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido não encontrado.';
  END IF;

  IF NOT (public.is_kwanza_admin() OR public.is_seller_in_order(v_order.items)) THEN
    RAISE EXCEPTION 'Sem permissão para autorizar este pedido.';
  END IF;

  UPDATE public.orders
  SET status = CASE WHEN p_authorized THEN 'delivered' ELSE 'confirmed' END,
      digital_authorized = p_authorized,
      digital_authorized_at = CASE WHEN p_authorized THEN NOW() ELSE NULL END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.authorize_marketplace_digital_order(UUID, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_seller_store(p_reg_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg public.registrations%ROWTYPE;
  v_deleted_product_ids TEXT[];
BEGIN
  IF NOT public.is_kwanza_admin() THEN
    RAISE EXCEPTION 'Sem permissão de administrador para apagar lojas.';
  END IF;

  SELECT * INTO v_reg
  FROM public.registrations
  WHERE id = p_reg_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Loja ou registo não encontrado.';
  END IF;

  IF v_reg.role = 'admin' THEN
    RAISE EXCEPTION 'Não é possível apagar uma conta de administrador.';
  END IF;

  WITH deleted_products AS (
    DELETE FROM public.products p
    WHERE p.seller_reg_id = v_reg.id
       OR (v_reg.auth_user_id IS NOT NULL AND p.seller_auth_id = v_reg.auth_user_id)
       OR (
         NULLIF(trim(v_reg.vendor_name), '') IS NOT NULL
         AND lower(trim(p.vendor)) = lower(trim(v_reg.vendor_name))
       )
       OR lower(trim(p.vendor)) = lower(trim(v_reg.name))
    RETURNING p.id
  )
  SELECT COALESCE(array_agg(id), ARRAY[]::TEXT[])
  INTO v_deleted_product_ids
  FROM deleted_products;

  DELETE FROM public.registrations
  WHERE id = v_reg.id;

  RETURN jsonb_build_object(
    'deleted_reg_id', v_reg.id,
    'deleted_product_ids', to_jsonb(v_deleted_product_ids)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_seller_store(TEXT) TO authenticated;

-- 8. Ativar Row Level Security (RLS)
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Políticas de registrations
DROP POLICY IF EXISTS "registrations_select_own_or_admin" ON public.registrations;
CREATE POLICY "registrations_select_own_or_admin"
  ON public.registrations
  FOR SELECT
  TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.is_kwanza_admin()
  );

DROP POLICY IF EXISTS "registrations_insert_self_pending" ON public.registrations;
CREATE POLICY "registrations_insert_self_pending"
  ON public.registrations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth_user_id = auth.uid()
    AND status = 'pending'
    AND role IN ('aluno', 'vendedor', 'afiliado')
  );

DROP POLICY IF EXISTS "registrations_update_admin_or_own_location" ON public.registrations;
CREATE POLICY "registrations_update_admin_or_own_location"
  ON public.registrations
  FOR UPDATE
  TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.is_kwanza_admin()
  )
  WITH CHECK (
    public.is_kwanza_admin()
    OR (
      (auth_user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
      AND role = (SELECT r.role FROM public.registrations r WHERE r.id = id)
      AND status = (SELECT r.status FROM public.registrations r WHERE r.id = id)
    )
  );

DROP POLICY IF EXISTS "registrations_admin_delete" ON public.registrations;
CREATE POLICY "registrations_admin_delete"
  ON public.registrations
  FOR DELETE
  TO authenticated
  USING (public.is_kwanza_admin());

-- Políticas de products
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "products_approved_seller_insert" ON public.products;
CREATE POLICY "products_approved_seller_insert"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_kwanza_admin()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE (r.auth_user_id = auth.uid() OR lower(r.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
        AND r.role = 'vendedor'
        AND r.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "products_owner_or_admin_update" ON public.products;
CREATE POLICY "products_owner_or_admin_update"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (
    seller_auth_id = auth.uid()
    OR public.is_kwanza_admin()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE (r.auth_user_id = auth.uid() OR lower(trim(r.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
        AND r.role = 'vendedor'
        AND r.status = 'approved'
        AND (
          r.id = seller_reg_id
          OR lower(trim(coalesce(NULLIF(trim(r.vendor_name), ''), r.name))) = lower(trim(vendor))
        )
    )
  )
  WITH CHECK (
    seller_auth_id = auth.uid()
    OR public.is_kwanza_admin()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE (r.auth_user_id = auth.uid() OR lower(trim(r.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
        AND r.role = 'vendedor'
        AND r.status = 'approved'
        AND (
          r.id = seller_reg_id
          OR lower(trim(coalesce(NULLIF(trim(r.vendor_name), ''), r.name))) = lower(trim(vendor))
        )
    )
  );

DROP POLICY IF EXISTS "products_owner_or_admin_delete" ON public.products;
CREATE POLICY "products_owner_or_admin_delete"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (
    seller_auth_id = auth.uid()
    OR public.is_kwanza_admin()
    OR EXISTS (
      SELECT 1 FROM public.registrations r
      WHERE (r.auth_user_id = auth.uid() OR lower(trim(r.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', ''))))
        AND r.role = 'vendedor'
        AND r.status = 'approved'
        AND (
          r.id = seller_reg_id
          OR (NULLIF(trim(r.vendor_name), '') IS NOT NULL AND lower(trim(r.vendor_name)) = lower(trim(vendor)))
          OR lower(trim(r.name)) = lower(trim(vendor))
        )
    )
  );

-- Políticas de orders
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    buyer_auth_id = auth.uid()
    OR lower(buyer_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.is_seller_in_order(items)
    OR public.is_kwanza_admin()
  );

DROP POLICY IF EXISTS "orders_seller_or_admin_update" ON public.orders;
CREATE POLICY "orders_seller_or_admin_update"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    public.is_seller_in_order(items)
    OR public.is_kwanza_admin()
  )
  WITH CHECK (
    public.is_seller_in_order(items)
    OR public.is_kwanza_admin()
  );

-- 9. Bucket de Storage para Fotografias e Ficheiros Digitais
INSERT INTO storage.buckets (id, name, public)
VALUES ('kwanza-media', 'kwanza-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "kwanza_media_public_read" ON storage.objects;
CREATE POLICY "kwanza_media_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'kwanza-media');

DROP POLICY IF EXISTS "kwanza_media_auth_upload" ON storage.objects;
CREATE POLICY "kwanza_media_auth_upload"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'kwanza-media');

-- 10. Dados Iniciais (Admin, Vendedores, Compradores, Pendentes e Produtos em Destaque)
INSERT INTO public.registrations (
  id, name, email, phone, whatsapp, role, vendor_name, category_focus, social_url,
  status, lat, lng, address, province, municipality, created_at, reviewed_at
) VALUES
  ('reg-admin-01', 'Bernardo Ariano', 'bernardoariano@gmail.com', '+244 923 000 001', '+244 923 000 001', 'admin', NULL, NULL, NULL, 'approved', -8.8147, 13.2302, 'Ingombota, Luanda, Angola', 'Luanda', 'Ingombota', '2026-01-10T09:00:00Z', '2026-01-10T09:00:00Z'),
  ('reg-vend-01', 'Mateus Domingos', 'vendas@techbanda.ao', '+244 924 110 220', '+244 924 110 220', 'vendedor', 'TechBanda Angola', 'tecnologia', NULL, 'approved', -8.9186, 13.1844, 'Talatona, Luanda, Angola', 'Luanda', 'Talatona', '2026-02-02T10:30:00Z', '2026-02-02T12:00:00Z'),
  ('reg-vend-02', 'Helena Tchiyuka', 'campo@fazendaplanalto.ao', '+244 931 205 440', '+244 931 205 440', 'vendedor', 'Fazenda Planalto', 'agropecuaria', NULL, 'approved', -12.7761, 15.7392, 'Centro da Cidade, Huambo, Angola', 'Huambo', 'Huambo Centro', '2026-02-08T08:15:00Z', '2026-02-08T11:20:00Z'),
  ('reg-vend-03', 'Carlos Benguela', 'contacto@atelieratlantico.ao', '+244 921 440 812', '+244 921 440 812', 'vendedor', 'Atelier Atlântico', 'vestuario_moda', NULL, 'approved', -12.3644, 13.5360, 'Lobito, Benguela, Angola', 'Benguela', 'Lobito', '2026-02-14T14:10:00Z', '2026-02-14T16:45:00Z'),
  ('reg-vend-04', 'Neusa Gaspar', 'ola@essenciatropical.ao', '+244 926 551 903', '+244 926 551 903', 'vendedor', 'Essência Tropical AO', 'cosmetica_higiene', NULL, 'approved', -8.8368, 13.2225, 'Maianga, Luanda, Angola', 'Luanda', 'Maianga', '2026-02-18T11:00:00Z', '2026-02-18T13:15:00Z'),
  ('reg-vend-05', 'António Lubango', 'loja@casahuila.ao', '+244 929 773 108', '+244 929 773 108', 'vendedor', 'Casa Huíla', 'comercio_geral', NULL, 'approved', -14.9172, 13.4925, 'Lubango, Huíla, Angola', 'Huíla', 'Lubango', '2026-02-21T09:40:00Z', '2026-02-21T15:00:00Z'),
  ('reg-vend-06', 'Paulo Kwanza', 'suporte@academiakwanza.ao', '+244 922 880 310', '+244 922 880 310', 'vendedor', 'Academia Kwanza', 'produtos_digitais', NULL, 'approved', -8.8495, 13.2618, 'Kilamba Kiaxi, Luanda, Angola', 'Luanda', 'Kilamba Kiaxi', '2026-02-25T16:20:00Z', '2026-02-25T17:00:00Z'),
  ('reg-comp-01', 'Ana Paula Manuel', 'anapaula.manuel@cliente.ao', '+244 923 412 889', '+244 923 412 889', 'aluno', NULL, NULL, NULL, 'approved', -8.8670, 13.2550, 'Benfica, Luanda, Angola', 'Luanda', 'Benfica', '2026-03-01T10:15:00Z', '2026-03-01T11:30:00Z'),
  ('reg-comp-02', 'Francisco Chissonde', 'francisco.c@cliente.ao', '+244 934 612 004', '+244 934 612 004', 'aluno', NULL, NULL, NULL, 'approved', -12.5763, 13.4055, 'Praia Morena, Benguela, Angola', 'Benguela', 'Benguela', '2026-03-04T15:40:00Z', '2026-03-04T17:10:00Z'),
  ('reg-pend-01', 'Domingos Kiala', 'domingos@kwanzaagrosul.ao', '+244 927 334 510', '+244 927 334 510', 'vendedor', 'Kwanza Agro Sul', 'agropecuaria', NULL, 'pending', -14.9350, 13.5120, 'Bairro Comercial, Lubango, Huíla', 'Huíla', 'Lubango', '2026-11-26T09:15:00Z', NULL),
  ('reg-pend-02', 'Beatriz Ndongala', 'beatriz@modakizomba.ao', '+244 938 119 742', '+244 938 119 742', 'vendedor', 'Moda Kizomba Studio', 'vestuario_moda', NULL, 'pending', -8.9035, 13.3742, 'Viana, Luanda, Angola', 'Luanda', 'Viana', '2026-11-26T14:50:00Z', NULL),
  ('reg-pend-03', 'João Baptista Silva', 'joao.baptista@comprador.ao', '+244 925 890 123', '+244 925 890 123', 'aluno', NULL, NULL, NULL, 'pending', -12.3510, 13.5480, 'Restinga, Lobito, Benguela', 'Benguela', 'Lobito', '2026-11-27T08:05:00Z', NULL),
  ('reg-pend-04', 'Carla Mendes', 'carla.mendes@afiliados.ao', '+244 941 220 980', '+244 941 220 980', 'afiliado', NULL, NULL, 'https://instagram.com/carlamendes.ao', 'pending', -12.7850, 15.7290, 'Académico, Huambo, Angola', 'Huambo', 'Huambo', '2026-11-27T10:10:00Z', NULL)
ON CONFLICT (id) DO UPDATE
SET whatsapp = COALESCE(public.registrations.whatsapp, EXCLUDED.whatsapp);

INSERT INTO public.products (
  id, seller_reg_id, title, description, price, original_price, featured,
  category, subcategory, image_url, images, stock, stock_unit, province, municipality,
  vendor, rating, reviews
) VALUES
  ('km-tec-01', 'reg-vend-01', 'Kit Smartphone 128GB & Auscultadores Studio', 'Smartphone Android 128GB desbloqueado acompanhado de auscultadores sem fios de alta definição. Garantia nacional e entrega imediata em Luanda.', 245000, 290000, true, 'tecnologia', 'Smartphones e Tablets', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 14, 'kit', 'Luanda', 'Talatona', 'TechBanda Angola', 4.9, 38),
  ('km-agr-02', 'reg-vend-02', 'Cesta de Hortícolas Frescas & Café do Planalto', 'Cabaz colhido na hora com mangas frescas, ginguba/gindungo, folhas verdes selecionadas e café torrado artesanal de produção 100% angolana.', 12500, NULL, true, 'agropecuaria', 'Frutas e Hortícolas Frescas', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 30, 'cesta', 'Huambo', 'Huambo Centro', 'Fazenda Planalto', 4.8, 52),
  ('km-mod-03', 'reg-vend-03', 'Conjunto Linho Natural, Mocassins & Mala Tote', 'Peças selecionadas com corte clássico em linho respirável, calçado em pele entrançada e mala estruturada ideal para o clima angolano.', 28000, 34000, true, 'vestuario_moda', 'Moda Masculina', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 18, 'conjunto', 'Benguela', 'Lobito', 'Atelier Atlântico', 4.7, 24),
  ('km-cos-04', 'reg-vend-04', 'Kit Sérum Botânico & Creme Hidratante Natural', 'Conjunto completo de cuidados com a pele com óleo sérum em frasco âmbar, manteiga corporal nutritiva e pente artesanal em madeira.', 32000, NULL, true, 'cosmetica_higiene', 'Cuidados com a Pele', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 22, 'kit', 'Luanda', 'Maianga', 'Essência Tropical AO', 4.9, 41),
  ('km-com-05', 'reg-vend-05', 'Conjunto Cozinha Cerâmica & Chaleira Inox', 'Panela em cerâmica fosca de alta durabilidade, chaleira em aço inoxidável com pega em madeira e panos de linho para cozinha moderna.', 46000, 58000, true, 'comercio_geral', 'Casa, Cozinha e Electrodomésticos', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 9, 'conjunto', 'Huíla', 'Lubango', 'Casa Huíla', 4.8, 19),
  ('km-dig-06', 'reg-vend-06', 'Curso Completo de Comércio Digital em Angola + E-book', 'Formação prática em vídeo com guia em PDF incluído sobre vendas online, pagamentos em Kwanzas e gestão de negócios locais. Entrega automática imediata.', 18000, 36000, true, 'produtos_digitais', 'Cursos', '/assets/aistudio/AngoMerket_bfd7d2dd.png', '[]'::jsonb, 9999, 'digital', 'Nacional (Entrega Digital)', NULL, 'Academia Kwanza', 5.0, 64)
ON CONFLICT (id) DO UPDATE
SET stock_unit = COALESCE(NULLIF(public.products.stock_unit, ''), EXCLUDED.stock_unit);

NOTIFY pgrst, 'reload schema';
