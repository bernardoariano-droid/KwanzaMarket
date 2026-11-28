import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  ADMIN_EMAIL,
  ANGOLA_PROVINCE_COORDS,
  getSuggestedUnitForProduct,
  INITIAL_REGISTRATIONS,
  mockProducts,
} from '../data';
import { getDefaultCoverByCategory } from '../assets/media';
import {
  CartItem,
  CourseModule,
  DigitalFileAsset,
  GeoLocation,
  MarketplaceOrder,
  PaymentMethod,
  Product,
  ProductCategory,
  RegistrationStatus,
  User,
  UserRegistration,
  UserRole,
} from '../types';

export interface BootstrapResult {
  configured: boolean;
  schemaMissing: boolean;
  networkError?: boolean;
  products: Product[];
  registrations: UserRegistration[];
  currentUser: User | null;
  orders: MarketplaceOrder[];
  purchasedItems: Product[];
  errorMessage?: string;
}

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  whatsapp?: string;
  role: Exclude<UserRole, 'admin'>;
  vendorName?: string;
  categoryFocus?: ProductCategory;
  socialUrl?: string;
  location: GeoLocation;
}

interface DbProductRow {
  id: string;
  seller_reg_id?: string | null;
  seller_auth_id?: string | null;
  title: string;
  description: string;
  price: number | string;
  original_price?: number | string | null;
  featured?: boolean | null;
  category: ProductCategory;
  subcategory: string;
  image_url: string;
  images?: unknown;
  stock: number | string;
  stock_unit?: string | null;
  province: string;
  municipality?: string | null;
  digital_file?: unknown;
  course_modules?: unknown;
  video_url?: string | null;
  vendor: string;
  rating?: number | string | null;
  reviews?: number | null;
  updated_at?: string | null;
}

interface DbRegistrationRow {
  id: string;
  auth_user_id?: string | null;
  name: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  role: UserRole;
  vendor_name?: string | null;
  category_focus?: ProductCategory | null;
  social_url?: string | null;
  status: RegistrationStatus;
  lat: number;
  lng: number;
  address: string;
  province: string;
  municipality?: string | null;
  place_id?: string | null;
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

interface DbOrderRow {
  id: string;
  order_code: string;
  buyer_name: string;
  buyer_email: string;
  payment_method: PaymentMethod;
  total_amount: number | string;
  delivery_location?: GeoLocation | null;
  items?: unknown;
  status: 'confirmed' | 'delivered' | 'cancelled';
  created_at: string;
}

const PLACEHOLDER_SEED_IMAGE = '/assets/aistudio/AngoMerket_bfd7d2dd.png';

export function isSchemaMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; hint?: string };
  const msg = `${e.message || ''} ${e.hint || ''}`;
  return (
    e.code === 'PGRST205' ||
    e.code === '42P01' ||
    msg.includes('PGRST205') ||
    msg.includes('Could not find the table') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist')
  );
}

function resolveProductImage(rawUrl: string | null | undefined, category: ProductCategory): string {
  const cleaned = (rawUrl || '').trim();
  if (!cleaned || cleaned === PLACEHOLDER_SEED_IMAGE) {
    return getDefaultCoverByCategory(category);
  }
  return cleaned;
}

const PRODUCT_UNITS_CACHE_KEY = 'kwanza_product_units_v1';

function readCachedProductUnits(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PRODUCT_UNITS_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveCachedProductUnit(productId: string, stockUnit?: string) {
  if (typeof window === 'undefined' || !productId || !stockUnit) return;
  try {
    const current = readCachedProductUnits();
    current[productId] = stockUnit;
    window.localStorage.setItem(PRODUCT_UNITS_CACHE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

function isMissingColumnError(err: unknown, columnName?: string): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string; details?: string; hint?: string };
  const msg = `${e.message || ''} ${e.details || ''} ${e.hint || ''}`.toLowerCase();
  const isColErr =
    e.code === 'PGRST204' ||
    e.code === '42703' ||
    msg.includes('could not find the') ||
    msg.includes('column') ||
    msg.includes('schema cache');
  if (!columnName) return isColErr;
  return isColErr && msg.includes(columnName.toLowerCase());
}

export function dbProductToProduct(row: DbProductRow): Product {
  const category = row.category;
  const primaryImage = resolveProductImage(row.image_url, category);
  const parsedImages = Array.isArray(row.images)
    ? row.images
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((url) => resolveProductImage(url, category))
    : [];
  const cachedUnits = readCachedProductUnits();
  const seedMatch = mockProducts.find((item) => item.id === row.id);
  const resolvedUnit =
    (row.stock_unit && row.stock_unit.trim()) ||
    cachedUnits[row.id] ||
    seedMatch?.stockUnit ||
    getSuggestedUnitForProduct(category, row.subcategory);

  return {
    id: row.id,
    title: row.title || 'Produto',
    description: row.description || '',
    price: Number(row.price) || 0,
    originalPrice:
      row.original_price !== null && row.original_price !== undefined
        ? Number(row.original_price)
        : undefined,
    featured: row.featured ?? true,
    category,
    subcategory: row.subcategory || '',
    imageUrl: primaryImage,
    images: parsedImages.length > 0 ? parsedImages : [primaryImage],
    stock: Number(row.stock) || 0,
    stockUnit: category === 'produtos_digitais' ? 'digital' : resolvedUnit,
    updatedAt: row.updated_at || undefined,
    province: row.province || 'Luanda',
    municipality: row.municipality || undefined,
    digitalFile:
      row.digital_file && typeof row.digital_file === 'object'
        ? (row.digital_file as DigitalFileAsset)
        : undefined,
    courseModules: Array.isArray(row.course_modules)
      ? (row.course_modules as CourseModule[])
      : undefined,
    videoUrl: row.video_url || undefined,
    sellerRegId: row.seller_reg_id || undefined,
    vendor: row.vendor || 'Vendedor Kwanza',
    rating: Number(row.rating) || 0,
    reviews: Number(row.reviews) || 0,
  };
}

export function dbRegistrationToRegistration(row: DbRegistrationRow): UserRegistration {
  const province = row.province || 'Luanda';
  const fallbackCoords = ANGOLA_PROVINCE_COORDS[province] || ANGOLA_PROVINCE_COORDS.Luanda;
  const seedMatch = INITIAL_REGISTRATIONS.find((item) => item.id === row.id);
  const resolvedPhone = row.phone || seedMatch?.phone || undefined;
  const resolvedWhatsapp = row.whatsapp || row.phone || seedMatch?.whatsapp || seedMatch?.phone || undefined;
  return {
    id: row.id,
    name: row.name || 'Utilizador',
    email: row.email || '',
    phone: resolvedPhone,
    whatsapp: resolvedWhatsapp,
    role: row.role || 'aluno',
    vendorName: row.vendor_name || undefined,
    categoryFocus: row.category_focus || undefined,
    socialUrl: row.social_url || undefined,
    status: row.status || 'pending',
    location: {
      lat: Number(row.lat) || fallbackCoords.lat,
      lng: Number(row.lng) || fallbackCoords.lng,
      address: row.address || `${province}, Angola`,
      province,
      municipality: row.municipality || undefined,
    },
    createdAt: row.created_at || new Date().toISOString(),
    reviewedAt: row.reviewed_at || undefined,
    reviewNote: row.review_note || undefined,
  };
}

export function registrationToUser(reg: UserRegistration): User {
  return {
    id: reg.id,
    name: reg.name,
    email: reg.email,
    phone: reg.phone,
    whatsapp: reg.whatsapp || reg.phone,
    role: reg.role,
    vendorName: reg.vendorName,
    status: reg.status,
    location: reg.location,
  };
}

function dbOrderToOrder(row: DbOrderRow, catalog: Product[]): MarketplaceOrder {
  const catalogById = new Map(catalog.map((p) => [p.id, p]));
  const rawItems = Array.isArray(row.items) ? (row.items as CartItem[]) : [];
  const hydratedItems = rawItems.map((item) => {
    const fresh = catalogById.get(item.id);
    if (!fresh) return item;
    return {
      ...fresh,
      ...item,
      imageUrl: resolveProductImage(item.imageUrl || fresh.imageUrl, fresh.category),
      digitalFile: item.digitalFile || fresh.digitalFile,
      videoUrl: item.videoUrl || fresh.videoUrl,
    };
  });

  return {
    id: row.id,
    orderCode: row.order_code,
    buyerName: row.buyer_name,
    buyerEmail: row.buyer_email,
    paymentMethod: row.payment_method,
    totalAmount: Number(row.total_amount) || 0,
    deliveryLocation: row.delivery_location || null,
    items: hydratedItems,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function extractPurchasedProducts(orders: MarketplaceOrder[]): Product[] {
  const seen = new Set<string>();
  const purchased: Product[] = [];
  for (const order of orders) {
    for (const item of order.items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        const { quantity: _qty, ...product } = item;
        purchased.push(product);
      }
    }
  }
  return purchased;
}

function userFromSessionMetadata(sessionUser: {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): User {
  const meta = sessionUser.user_metadata || {};
  const normalizedEmail = (sessionUser.email || '').trim().toLowerCase();
  const isAdminEmail = normalizedEmail === ADMIN_EMAIL;
  const rawRole = typeof meta.role === 'string' ? meta.role : '';
  const resolvedRole: UserRole = isAdminEmail
    ? 'admin'
    : rawRole === 'vendedor' || rawRole === 'afiliado' || rawRole === 'aluno'
    ? rawRole
    : 'aluno';

  const phone = typeof meta.phone === 'string' && meta.phone.trim() ? meta.phone.trim() : undefined;
  const whatsapp =
    (typeof meta.whatsapp === 'string' && meta.whatsapp.trim() ? meta.whatsapp.trim() : undefined) ||
    phone;
  const province =
    typeof meta.province === 'string' && meta.province.trim() ? meta.province.trim() : 'Luanda';
  const fallbackCoords = ANGOLA_PROVINCE_COORDS[province] || ANGOLA_PROVINCE_COORDS.Luanda;
  const address =
    typeof meta.address === 'string' && meta.address.trim()
      ? meta.address.trim()
      : `${province}, Angola`;
  const municipality =
    typeof meta.municipality === 'string' && meta.municipality.trim()
      ? meta.municipality.trim()
      : undefined;

  return {
    id: sessionUser.id,
    name:
      (typeof meta.name === 'string' && meta.name.trim()) ||
      normalizedEmail.split('@')[0] ||
      'Utilizador',
    email: normalizedEmail,
    phone,
    whatsapp,
    role: resolvedRole,
    vendorName:
      resolvedRole === 'vendedor' && typeof meta.vendor_name === 'string' && meta.vendor_name.trim()
        ? meta.vendor_name.trim()
        : undefined,
    status: isAdminEmail ? 'approved' : 'pending',
    location: {
      lat: typeof meta.lat === 'number' ? meta.lat : fallbackCoords.lat,
      lng: typeof meta.lng === 'number' ? meta.lng : fallbackCoords.lng,
      address,
      province,
      municipality,
    },
  };
}

export async function fetchUserRegistrationByAuth(
  authUserId: string,
  email?: string | null
): Promise<UserRegistration | null> {
  if (!supabase) return null;

  try {
    const { data: byAuth, error: byAuthErr } = await supabase
      .from('registrations')
      .select('*')
      .eq('auth_user_id', authUserId)
      .maybeSingle();

    if (!byAuthErr && byAuth) {
      return dbRegistrationToRegistration(byAuth as DbRegistrationRow);
    }

    if (email) {
      const { data: byEmail, error: byEmailErr } = await supabase
        .from('registrations')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .maybeSingle();

      if (!byEmailErr && byEmail) {
        const row = byEmail as DbRegistrationRow;
        if (!row.auth_user_id) {
          void supabase
            .from('registrations')
            .update({ auth_user_id: authUserId })
            .eq('id', row.id);
        }
        return dbRegistrationToRegistration(row);
      }
    }
  } catch {
    // Non-fatal: caller falls back safely to user_metadata
  }

  return null;
}

export async function fetchMarketplaceBootstrap(): Promise<BootstrapResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      configured: false,
      schemaMissing: false,
      products: mockProducts,
      registrations: INITIAL_REGISTRATIONS,
      currentUser: null,
      orders: [],
      purchasedItems: [],
    };
  }

  try {
    const [productsRes, pinsRes, sessionRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase
        .from('marketplace_map_pins')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.auth.getSession(),
    ]);

    if (
      isSchemaMissingError(productsRes.error) ||
      isSchemaMissingError(pinsRes.error)
    ) {
      return {
        configured: true,
        schemaMissing: true,
        products: mockProducts,
        registrations: INITIAL_REGISTRATIONS,
        currentUser: null,
        orders: [],
        purchasedItems: [],
        errorMessage:
          'As tabelas do Supabase ainda não foram criadas neste projeto.',
      };
    }

    let finalProductsRes = productsRes;
    let finalPinsRes = pinsRes;
    let finalSessionRes = sessionRes;

    const isJwtError = (err: unknown): boolean => {
      if (!err || typeof err !== 'object') return false;
      const e = err as { code?: string; message?: string; status?: number };
      const msg = (e.message || '').toLowerCase();
      return (
        e.code === 'PGRST301' ||
        e.status === 401 ||
        msg.includes('jwt expired') ||
        msg.includes('invalid jwt') ||
        msg.includes('bad_jwt')
      );
    };

    if (finalProductsRes.error && isJwtError(finalProductsRes.error)) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // ignore stale token cleanup error
      }
      const [retryProducts, retryPins] = await Promise.all([
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase
          .from('marketplace_map_pins')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);
      finalProductsRes = retryProducts;
      finalPinsRes = retryPins;
      finalSessionRes = { data: { session: null }, error: null } as typeof sessionRes;
    }

    if (finalProductsRes.error) {
      throw finalProductsRes.error;
    }

    const products = ((finalProductsRes.data || []) as DbProductRow[]).map(
      dbProductToProduct
    );
    const publicPins =
      !finalPinsRes.error && finalPinsRes.data
        ? (finalPinsRes.data as DbRegistrationRow[]).map(dbRegistrationToRegistration)
        : INITIAL_REGISTRATIONS;

    let sessionUser = finalSessionRes.data.session?.user ?? null;
    if (finalSessionRes.error && !sessionUser) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // ignore stale token cleanup error
      }
      sessionUser = null;
    }

    if (!sessionUser) {
      return {
        configured: true,
        schemaMissing: false,
        products,
        registrations: publicPins,
        currentUser: null,
        orders: [],
        purchasedItems: [],
      };
    }

    const ownReg = await fetchUserRegistrationByAuth(
      sessionUser.id,
      sessionUser.email
    );

    const currentUser: User = ownReg
      ? registrationToUser(ownReg)
      : userFromSessionMetadata(sessionUser);

    let registrations = publicPins;
    if (currentUser.role === 'admin') {
      const { data: allRegs, error: allRegsErr } = await supabase
        .from('registrations')
        .select('*')
        .order('created_at', { ascending: false });
      if (!allRegsErr && allRegs) {
        registrations = (allRegs as DbRegistrationRow[]).map(
          dbRegistrationToRegistration
        );
      }
    } else if (ownReg && !publicPins.some((p) => p.id === ownReg.id)) {
      registrations = [ownReg, ...publicPins];
    }

    const { data: orderRows, error: ordersErr } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    const orders =
      !ordersErr && orderRows
        ? (orderRows as DbOrderRow[]).map((row) => dbOrderToOrder(row, products))
        : [];

    return {
      configured: true,
      schemaMissing: false,
      products,
      registrations,
      currentUser,
      orders,
      purchasedItems: extractPurchasedProducts(orders),
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Erro ao ligar ao Supabase.';
    const schemaMissing = isSchemaMissingError(err);
    return {
      configured: true,
      schemaMissing,
      networkError: !schemaMissing,
      products: mockProducts,
      registrations: INITIAL_REGISTRATIONS,
      currentUser: null,
      orders: [],
      purchasedItems: [],
      errorMessage: msg,
    };
  }
}

export function translateAuthError(message: string): string {
  const lower = (message || '').toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('aborterror') ||
    lower.includes('the operation was aborted') ||
    lower.includes('timed out') ||
    lower.includes('err_connection') ||
    lower.includes('err_name_not_resolved')
  ) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'Sem ligação à internet. Verifique a sua rede e tente novamente.';
    }
    return 'Não foi possível contactar o servidor de autenticação Supabase. Verifique a sua ligação à internet ou desative bloqueadores de rede/extensões e tente novamente.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Email ou palavra-passe incorretos.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Confirme o seu email na caixa de entrada antes de entrar (ou desative "Confirm email" no painel Auth do Supabase).';
  }
  if (lower.includes('user already registered')) {
    return 'Este email já está registado. Utilize o separador Entrar.';
  }
  if (lower.includes('password should be at least')) {
    return 'A palavra-passe deve ter pelo menos 6 caracteres.';
  }
  if (lower.includes('is invalid') && lower.includes('email')) {
    return 'Endereço de email inválido. Verifique o formato do email utilizado.';
  }
  if (lower.includes('invalid api key') || lower.includes('no api key found')) {
    return 'Chave da API do Supabase inválida ou desatualizada. Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente e faça redeploy.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns segundos.';
  }
  return message;
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  user?: User;
  error?: string;
  schemaMissing?: boolean;
}> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado neste ambiente.' };
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: translateAuthError(error?.message || 'Falha ao iniciar sessão.'),
      };
    }

    const reg = await fetchUserRegistrationByAuth(data.user.id, data.user.email);

    const user: User = reg
      ? registrationToUser(reg)
      : userFromSessionMetadata(data.user);

    return { ok: true, user };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Falha de rede ao iniciar sessão.';
    return {
      ok: false,
      error: translateAuthError(rawMsg),
    };
  }
}

export async function signUpWithSupabase(payload: SignUpPayload): Promise<{
  ok: boolean;
  needsEmailConfirmation?: boolean;
  user?: User;
  error?: string;
}> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado neste ambiente.' };
  }

  try {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const provinceCoords =
      ANGOLA_PROVINCE_COORDS[payload.location.province] || ANGOLA_PROVINCE_COORDS.Luanda;
    const cleanedPhone = payload.phone?.trim() || null;
    const cleanedWhatsapp = payload.whatsapp?.trim() || cleanedPhone;
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: payload.password,
      options: {
        data: {
          name: payload.name.trim(),
          phone: cleanedPhone,
          whatsapp: cleanedWhatsapp,
          role: payload.role,
          vendor_name: payload.vendorName?.trim() || null,
          category_focus: payload.categoryFocus || null,
          social_url: payload.socialUrl?.trim() || null,
          lat: payload.location.lat ?? provinceCoords.lat,
          lng: payload.location.lng ?? provinceCoords.lng,
          address: payload.location.address,
          province: payload.location.province,
          municipality: payload.location.municipality || null,
        },
      },
    });

    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }

    if (!data.session || !data.user) {
      return {
        ok: true,
        needsEmailConfirmation: true,
      };
    }

    const reg = await fetchUserRegistrationByAuth(data.user.id, data.user.email);
    const user: User = reg
      ? registrationToUser(reg)
      : {
          id: data.user.id,
          name: payload.name.trim(),
          email: normalizedEmail,
          phone: cleanedPhone || undefined,
          whatsapp: cleanedWhatsapp || undefined,
          role: normalizedEmail === ADMIN_EMAIL ? 'admin' : payload.role,
          vendorName: payload.vendorName?.trim() || undefined,
          status: normalizedEmail === ADMIN_EMAIL ? 'approved' : 'pending',
          location: payload.location,
        };

    return {
      ok: true,
      needsEmailConfirmation: false,
      user,
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Falha de rede ao criar conta.';
    return {
      ok: false,
      error: translateAuthError(rawMsg),
    };
  }
}

export async function signOutFromSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function updateRegistrationStatusInDb(
  id: string,
  status: RegistrationStatus,
  reviewNote?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  const { error } = await supabase
    .from('registrations')
    .update({
      status,
      review_note: reviewNote ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function updateRegistrationLocationInDb(
  regId: string,
  location: GeoLocation
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  const provinceCoords =
    ANGOLA_PROVINCE_COORDS[location.province] || ANGOLA_PROVINCE_COORDS.Luanda;

  const { error } = await supabase
    .from('registrations')
    .update({
      lat: location.lat ?? provinceCoords.lat,
      lng: location.lng ?? provinceCoords.lng,
      address: location.address,
      province: location.province,
      municipality: location.municipality || null,
    })
    .eq('id', regId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler o ficheiro.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler o ficheiro.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadMarketplaceAsset(
  file: File,
  folder: 'products' | 'digital'
): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
  const uniquePath = `${folder}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}-${safeName}`;

  if (supabase) {
    const { data, error } = await supabase.storage
      .from('kwanza-media')
      .upload(uniquePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (!error && data?.path) {
      const { data: publicUrlData } = supabase.storage
        .from('kwanza-media')
        .getPublicUrl(data.path);
      if (publicUrlData?.publicUrl) {
        return publicUrlData.publicUrl;
      }
    }
  }

  if (folder === 'products' || file.size <= 2 * 1024 * 1024) {
    return readFileAsDataUrl(file);
  }

  return URL.createObjectURL(file);
}

export async function createProductInDb(
  product: Omit<Product, 'id' | 'vendor' | 'rating' | 'reviews'>,
  seller: User
): Promise<{ ok: boolean; product?: Product; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  const { data: userRes } = await supabase.auth.getUser();
  const authUserId = userRes.user?.id || null;

  let sellerRegId: string | null = null;
  if (authUserId) {
    const reg = await fetchUserRegistrationByAuth(authUserId, seller.email);
    sellerRegId = reg?.id || null;
  }

  const resolvedUnit =
    product.category === 'produtos_digitais'
      ? 'digital'
      : (product.stockUnit || getSuggestedUnitForProduct(product.category, product.subcategory)).trim();

  const basePayload = {
    seller_reg_id: sellerRegId,
    seller_auth_id: authUserId,
    title: product.title,
    description: product.description,
    price: product.price,
    original_price: product.originalPrice ?? null,
    featured: true,
    category: product.category,
    subcategory: product.subcategory,
    image_url: product.imageUrl,
    images: product.images || [product.imageUrl],
    stock: product.stock,
    province: product.province,
    municipality: product.municipality || null,
    digital_file: product.digitalFile || null,
    course_modules: product.courseModules || null,
    video_url: product.videoUrl || null,
    vendor: seller.vendorName || seller.name,
    rating: 0,
    reviews: 0,
  };

  let { data, error } = await supabase
    .from('products')
    .insert({
      ...basePayload,
      stock_unit: resolvedUnit,
    })
    .select('*')
    .single();

  if (error && (isMissingColumnError(error, 'stock_unit') || error.code === '22P02')) {
    const fallbackPayload: Record<string, unknown> = { ...basePayload };
    if (!isMissingColumnError(error, 'stock_unit')) {
      fallbackPayload.stock_unit = resolvedUnit;
    }
    if (error.code === '22P02') {
      fallbackPayload.stock = Math.max(0, Math.round(Number(product.stock) || 0));
    }
    const retry = await supabase
      .from('products')
      .insert(fallbackPayload)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    const msg =
      error?.code === '42501'
        ? 'A sua conta de vendedor ainda aguarda autorização administrativa para publicar produtos.'
        : error?.message || 'Erro ao publicar produto no Supabase.';
    return { ok: false, error: msg };
  }

  const createdProduct = dbProductToProduct(data as DbProductRow);
  createdProduct.stockUnit = resolvedUnit;
  saveCachedProductUnit(createdProduct.id, resolvedUnit);

  return {
    ok: true,
    product: createdProduct,
  };
}

export async function updateProductInDb(
  productId: string,
  updates: {
    stock: number;
    stockUnit?: string;
    price?: number;
  }
): Promise<{ ok: boolean; product?: Product; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  const cleanStock = Math.max(0, Number(updates.stock) || 0);
  const cleanUnit = updates.stockUnit?.trim() || undefined;
  const nowIso = new Date().toISOString();

  const fullPatch: Record<string, unknown> = {
    stock: cleanStock,
    updated_at: nowIso,
  };
  if (cleanUnit) {
    fullPatch.stock_unit = cleanUnit;
  }
  if (typeof updates.price === 'number' && !Number.isNaN(updates.price) && updates.price >= 0) {
    fullPatch.price = updates.price;
  }

  let { data, error } = await supabase
    .from('products')
    .update(fullPatch)
    .eq('id', productId)
    .select('*')
    .single();

  if (
    error &&
    (isMissingColumnError(error, 'stock_unit') ||
      isMissingColumnError(error, 'updated_at') ||
      error.code === '22P02')
  ) {
    const fallbackPatch: Record<string, unknown> = {
      stock: error.code === '22P02' ? Math.max(0, Math.round(cleanStock)) : cleanStock,
    };
    if (typeof fullPatch.price === 'number') {
      fallbackPatch.price = fullPatch.price;
    }
    const retry = await supabase
      .from('products')
      .update(fallbackPatch)
      .eq('id', productId)
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    const msg =
      error?.code === '42501'
        ? 'Sem permissão para atualizar este produto no Supabase. Re-execute o script SQL para atualizar as políticas.'
        : error?.message || 'Não foi possível atualizar o stock no Supabase.';
    return { ok: false, error: msg };
  }

  const updated = dbProductToProduct(data as DbProductRow);
  if (cleanUnit) {
    updated.stockUnit = cleanUnit;
    saveCachedProductUnit(updated.id, cleanUnit);
  }
  if (!updated.updatedAt) {
    updated.updatedAt = nowIso;
  }

  return {
    ok: true,
    product: updated,
  };
}

export async function placeOrderInDb(params: {
  buyerName: string;
  buyerEmail: string;
  paymentMethod: PaymentMethod;
  deliveryLocation?: GeoLocation | null;
  items: CartItem[];
}): Promise<{
  ok: boolean;
  order?: MarketplaceOrder;
  error?: string;
  schemaMissing?: boolean;
}> {
  if (!supabase) {
    return { ok: false, error: 'Supabase não configurado.' };
  }

  const sanitizedItems = params.items.map((item) => ({
    id: item.id,
    title: item.title,
    price: item.price,
    category: item.category,
    subcategory: item.subcategory,
    imageUrl: item.imageUrl,
    vendor: item.vendor,
    province: item.province,
    municipality: item.municipality,
    quantity: item.quantity,
    digitalFile: item.digitalFile,
    videoUrl: item.videoUrl,
    description: item.description,
    stock: item.stock,
    stockUnit: item.stockUnit,
    rating: item.rating,
    reviews: item.reviews,
  }));

  const { data, error } = await supabase.rpc('place_marketplace_order', {
    p_buyer_name: params.buyerName,
    p_buyer_email: params.buyerEmail,
    p_payment_method: params.paymentMethod,
    p_delivery_location: params.deliveryLocation ?? null,
    p_items: sanitizedItems,
  });

  if (error || !data) {
    return {
      ok: false,
      schemaMissing: isSchemaMissingError(error),
      error: error?.message || 'Não foi possível registar o pedido no Supabase.',
    };
  }

  return {
    ok: true,
    order: dbOrderToOrder(data as DbOrderRow, params.items),
  };
}
