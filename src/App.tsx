import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Header, AppView } from './components/Header';
import { Hero } from './components/Hero';
import { RolesSection } from './components/RolesSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartModal } from './components/CartModal';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal, AuthMode } from './components/AuthModal';
import { CreatorDashboard } from './components/CreatorDashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { AffiliateDashboard } from './components/AffiliateDashboard';
import { MarketplaceMapSection } from './components/MarketplaceMapSection';
import { AdminDashboard } from './components/AdminDashboard';
import { SupabaseSetupBanner } from './components/SupabaseSetupBanner';
import {
  ANGOLA_PROVINCES,
  DIGITAL_LOCATION_LABEL,
  INITIAL_REGISTRATIONS,
  MARKETPLACE_CATEGORIES,
  buildVendorShareUrl,
  formatTelHref,
  formatWhatsAppHref,
  getCategoryById,
  mockProducts,
} from './data';
import {
  CartItem,
  GeoLocation,
  MarketplaceOrder,
  PaymentMethod,
  Product,
  ProductCategory,
  RegistrationStatus,
  User,
  UserRegistration,
} from './types';
import { supabase } from './lib/supabase';
import {
  authorizeDigitalOrderInDb,
  createProductInDb,
  deleteProductInDb,
  deleteStoreInDb,
  extractPurchasedProducts,
  fetchMarketplaceBootstrap,
  placeOrderInDb,
  ProductUpdatePayload,
  signOutFromSupabase,
  updateProductInDb,
  updateRegistrationLocationInDb,
  updateRegistrationStatusInDb,
} from './services/marketplaceDb';
import {
  ArrowRight,
  Store,
  SlidersHorizontal,
  MapPin,
  ShoppingCart,
  Tag,
  X,
  Phone,
  MessageCircle,
  Copy,
  Check,
} from 'lucide-react';

type SortOption = 'recentes' | 'preco_asc' | 'preco_desc';

class SectionErrorBoundary extends React.Component<
  { children: React.ReactNode; label: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error(`Erro na secção ${this.props.label}:`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center">
            <p className="text-sm font-semibold text-gray-800">
              Não foi possível apresentar {this.props.label} neste momento.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="mt-3 px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
            >
              Tentar Novamente
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [registrations, setRegistrations] = useState<UserRegistration[]>(
    INITIAL_REGISTRATIONS
  );
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login_aluno');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [activeSubcategory, setActiveSubcategory] = useState<string>('all');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [selectedVendorFilter, setSelectedVendorFilter] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('loja') || null;
    } catch {
      return null;
    }
  });
  const [storeLinkCopied, setStoreLinkCopied] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recentes');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('store');
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [purchasedItems, setPurchasedItems] = useState<Product[]>([]);

  const inFlightSyncRef = useRef<Promise<void> | null>(null);
  const activeUserEmailRef = useRef<string | null>(null);
  const initialNetworkRetryRef = useRef(false);

  useEffect(() => {
    activeUserEmailRef.current = currentUser?.email?.toLowerCase() ?? null;
  }, [currentUser]);

  const syncWithSupabase = useCallback(async (preserveUser?: User | null) => {
    if (inFlightSyncRef.current) {
      return inFlightSyncRef.current;
    }

    const job = (async () => {
      const res = await fetchMarketplaceBootstrap();
      if (res.networkError) {
        if (!initialNetworkRetryRef.current) {
          initialNetworkRetryRef.current = true;
          setTimeout(() => {
            void syncWithSupabase(preserveUser);
          }, 2000);
        }
        return;
      }
      setSchemaMissing(res.schemaMissing);
      setProducts(res.products);
      setRegistrations(res.registrations);
      if (res.currentUser) {
        setCurrentUser(res.currentUser);
      } else if (preserveUser) {
        setCurrentUser(preserveUser);
      } else {
        setCurrentUser(null);
      }
      setOrders(res.orders);
      setPurchasedItems(res.purchasedItems);
    })().finally(() => {
      inFlightSyncRef.current = null;
    });

    inFlightSyncRef.current = job;
    return job;
  }, []);

  useEffect(() => {
    void syncWithSupabase();

    const handleOnline = () => {
      void syncWithSupabase();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
    }

    if (!supabase) {
      return () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('online', handleOnline);
        }
      };
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          if (activeUserEmailRef.current !== null) {
            void syncWithSupabase();
          }
          return;
        }
        if (event === 'SIGNED_IN') {
          const nextEmail = session?.user?.email?.toLowerCase() ?? null;
          if (nextEmail && nextEmail !== activeUserEmailRef.current) {
            void syncWithSupabase();
          }
        }
      }
    );

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
      }
      authListener.subscription.unsubscribe();
    };
  }, [syncWithSupabase]);

  const pendingRegistrationsCount = useMemo(
    () =>
      registrations.filter((r) => r.role !== 'admin' && r.status === 'pending').length,
    [registrations]
  );

  const updateStoreUrlQuery = useCallback((vendorName: string | null) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (vendorName) {
        url.searchParams.set('loja', vendorName);
      } else {
        url.searchParams.delete('loja');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors inside restricted iframes
    }
  }, []);

  const initialProdutoHandledRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const loja = params.get('loja');
      const vendedorId = params.get('vendedor');
      const produtoId = params.get('produto');
      if (loja) {
        setSelectedVendorFilter(loja);
        setTimeout(() => {
          document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else if (vendedorId) {
        const matchedReg = registrations.find((r) => r.id === vendedorId);
        if (matchedReg) {
          setSelectedVendorFilter(matchedReg.vendorName || matchedReg.name);
        }
      }
      if (produtoId && !initialProdutoHandledRef.current) {
        const matchedProduct = products.find((p) => p.id === produtoId);
        if (matchedProduct) {
          initialProdutoHandledRef.current = true;
          setSelectedProduct(matchedProduct);
        }
      }
    } catch {
      // ignore query parsing failure
    }
  }, [registrations, products]);

  const handleSelectCategory = (category: ProductCategory | 'all') => {
    setActiveCategory(category);
    setActiveSubcategory('all');
    setOnlyOffers(false);
  };

  const handleViewOffers = () => {
    setActiveCategory('all');
    setActiveSubcategory('all');
    setOnlyOffers(true);
    setTimeout(() => {
      document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setActiveCategory('all');
    setActiveSubcategory('all');
    setSelectedProvince('all');
    setSelectedVendorFilter(null);
    updateStoreUrlQuery(null);
    setOnlyOffers(false);
  };

  const handleAddToCart = (product: Product, quantity = 1) => {
    const isDigital = product.category === 'produtos_digitais';
    if (!isDigital && product.stock <= 0) return;

    setCartItems((prev) => {
      const existingItem = prev.find((item) => item.id === product.id);
      if (existingItem) {
        const nextQty = isDigital
          ? existingItem.quantity + quantity
          : Math.min(product.stock, existingItem.quantity + quantity);
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      const initialQty = isDigital ? quantity : Math.min(product.stock, quantity);
      return [...prev, { ...product, quantity: initialQty }];
    });
    setIsCartOpen(true);
  };

  const handleBuyNow = (product: Product, quantity = 1) => {
    const isDigital = product.category === 'produtos_digitais';
    if (!isDigital && product.stock <= 0) return;

    setCartItems((prev) => {
      const existingItem = prev.find((item) => item.id === product.id);
      if (existingItem) {
        const nextQty = isDigital
          ? existingItem.quantity + quantity
          : Math.min(product.stock, existingItem.quantity + quantity);
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      const initialQty = isDigital ? quantity : Math.min(product.stock, quantity);
      return [...prev, { ...product, quantity: initialQty }];
    });
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleUpdateQuantity = (id: string, quantity: number) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const maxAllowed =
          item.category === 'produtos_digitais' ? 99 : Math.max(1, item.stock);
        return { ...item, quantity: Math.min(maxAllowed, Math.max(1, quantity)) };
      })
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = async (params: {
    paymentMethod: PaymentMethod;
    deliveryLocation: GeoLocation;
  }) => {
    if (schemaMissing) {
      return {
        ok: false,
        error:
          'Execute o script SQL no Supabase primeiro (clique em "Copiar SQL" no aviso no topo) para gravar encomendas.',
      };
    }

    const res = await placeOrderInDb({
      buyerName: currentUser?.name || 'Cliente Kwanza Market',
      buyerEmail: currentUser?.email || 'cliente@kwanzamarket.ao',
      paymentMethod: params.paymentMethod,
      deliveryLocation: params.deliveryLocation,
      items: cartItems,
    });

    if (!res.ok) {
      if (res.schemaMissing) setSchemaMissing(true);
      return { ok: false, error: res.error };
    }

    if (res.order) {
      const createdOrder = res.order;
      setOrders((prev) => [
        createdOrder,
        ...prev.filter((o) => o.id !== createdOrder.id),
      ]);
    }

    return { ok: true, orderCode: res.order?.orderCode };
  };

  const handleCheckoutSuccess = () => {
    const purchasedQuantities: Record<string, number> = {};
    cartItems.forEach((item) => {
      purchasedQuantities[item.id] = item.quantity;
    });

    setProducts((prev) =>
      prev.map((product) => {
        const boughtQty = purchasedQuantities[product.id];
        if (!boughtQty || product.category === 'produtos_digitais') return product;
        return { ...product, stock: Math.max(0, product.stock - boughtQty) };
      })
    );

    const newPurchases: Product[] = cartItems.map(
      ({ quantity: _qty, ...product }) => product
    );
    setPurchasedItems((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const uniqueNewPurchases = newPurchases.filter((p) => !existingIds.has(p.id));
      return [...prev, ...uniqueNewPurchases];
    });

    setCartItems([]);
    setIsCheckoutOpen(false);
    void syncWithSupabase();
    if (currentUser) {
      setCurrentView('student_dashboard');
    }
  };

  const openAuthModal = (mode: AuthMode) => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleUpdateRegistrationStatus = async (
    id: string,
    status: RegistrationStatus,
    reviewNote?: string
  ) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de autorizar cadastros.',
      };
    }

    const res = await updateRegistrationStatusInDb(id, status, reviewNote);
    if (!res.ok) {
      return res;
    }

    const reviewedAt = new Date().toISOString();
    setRegistrations((prev) =>
      prev.map((reg) =>
        reg.id === id ? { ...reg, status, reviewedAt, reviewNote } : reg
      )
    );
    setCurrentUser((prev) =>
      prev && prev.id === id ? { ...prev, status } : prev
    );
    return { ok: true };
  };

  const handleUpdateUserLocation = async (nextLocation: GeoLocation) => {
    if (!currentUser) return;
    setCurrentUser({ ...currentUser, location: nextLocation });
    setRegistrations((prev) =>
      prev.map((reg) =>
        reg.id === currentUser.id ? { ...reg, location: nextLocation } : reg
      )
    );
    if (!schemaMissing) {
      await updateRegistrationLocationInDb(currentUser.id, nextLocation);
    }
  };

  const handleLoginSuccess = async (user: User) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      setCurrentView('admin_dashboard');
    } else if (user.role === 'vendedor') {
      setCurrentView('dashboard');
    } else if (user.role === 'afiliado') {
      setCurrentView('affiliate_dashboard');
    } else {
      setCurrentView('student_dashboard');
    }
    try {
      await syncWithSupabase(user);
    } catch {
      // Non-fatal: login already succeeded and currentUser is populated
    }
  };

  const handleAdminClick = () => {
    if (currentUser?.role === 'admin') {
      setCurrentView('admin_dashboard');
    } else {
      openAuthModal('login_admin');
    }
  };

  const handleLogout = () => {
    void signOutFromSupabase();
    setCurrentUser(null);
    setOrders([]);
    setPurchasedItems([]);
    setCurrentView('store');
  };

  const handleAddProduct = async (
    newProduct: Omit<Product, 'id' | 'vendor' | 'rating' | 'reviews'>
  ) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de publicar produtos.',
      };
    }
    if (!currentUser) {
      return {
        ok: false,
        error: 'Inicie sessão como vendedor autorizado para publicar.',
      };
    }

    const res = await createProductInDb(newProduct, currentUser);
    if (!res.ok || !res.product) {
      return { ok: false, error: res.error };
    }

    setProducts((prev) => [res.product as Product, ...prev]);
    return { ok: true };
  };

  const handleUpdateProduct = async (
    productId: string,
    updates: ProductUpdatePayload
  ) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de atualizar produtos.',
      };
    }
    if (!currentUser) {
      return {
        ok: false,
        error: 'Inicie sessão como vendedor para atualizar o produto.',
      };
    }

    const res = await updateProductInDb(productId, updates);
    if (!res.ok || !res.product) {
      return { ok: false, error: res.error };
    }

    const updatedProduct = res.product;
    setProducts((prev) =>
      prev.map((item) => (item.id === productId ? updatedProduct : item))
    );
    setSelectedProduct((prev) =>
      prev && prev.id === productId ? updatedProduct : prev
    );
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId
          ? {
              ...updatedProduct,
              quantity:
                updatedProduct.category === 'produtos_digitais'
                  ? item.quantity
                  : Math.min(Math.max(1, updatedProduct.stock || 1), item.quantity),
            }
          : item
      )
    );
    return { ok: true };
  };

  const handleDeleteProduct = async (productId: string) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de apagar produtos.',
      };
    }
    if (!currentUser) {
      return {
        ok: false,
        error: 'Inicie sessão como vendedor para apagar o produto.',
      };
    }

    const res = await deleteProductInDb(productId);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    setProducts((prev) => prev.filter((item) => item.id !== productId));
    setSelectedProduct((prev) => (prev && prev.id === productId ? null : prev));
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
    return { ok: true };
  };

  const handleDeleteStore = async (reg: UserRegistration) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de apagar lojas.',
      };
    }
    if (!currentUser || currentUser.role !== 'admin') {
      return {
        ok: false,
        error: 'Apenas administradores podem apagar lojas.',
      };
    }

    const vendorNames = [reg.vendorName, reg.name]
      .map((v) => (v || '').trim())
      .filter(Boolean);
    const vendorNamesLower = new Set(vendorNames.map((v) => v.toLowerCase()));

    const matchedProductIds = products
      .filter(
        (p) =>
          p.sellerRegId === reg.id ||
          vendorNamesLower.has((p.vendor || '').trim().toLowerCase())
      )
      .map((p) => p.id);

    const res = await deleteStoreInDb({
      regId: reg.id,
      vendorNames,
      productIds: matchedProductIds,
    });

    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    const removedIds = new Set<string>([
      ...matchedProductIds,
      ...(res.deletedProductIds || []),
    ]);

    setRegistrations((prev) => prev.filter((item) => item.id !== reg.id));
    setProducts((prev) =>
      prev.filter(
        (p) =>
          !removedIds.has(p.id) &&
          p.sellerRegId !== reg.id &&
          !vendorNamesLower.has((p.vendor || '').trim().toLowerCase())
      )
    );
    setCartItems((prev) =>
      prev.filter(
        (p) =>
          !removedIds.has(p.id) &&
          p.sellerRegId !== reg.id &&
          !vendorNamesLower.has((p.vendor || '').trim().toLowerCase())
      )
    );
    setSelectedProduct((prev) => {
      if (!prev) return null;
      if (
        removedIds.has(prev.id) ||
        prev.sellerRegId === reg.id ||
        vendorNamesLower.has((prev.vendor || '').trim().toLowerCase())
      ) {
        return null;
      }
      return prev;
    });
    if (
      selectedVendorFilter &&
      vendorNamesLower.has(selectedVendorFilter.trim().toLowerCase())
    ) {
      setSelectedVendorFilter(null);
      updateStoreUrlQuery(null);
    }

    return { ok: true };
  };

  const handleAuthorizeDigitalOrder = async (
    orderId: string,
    authorized: boolean
  ) => {
    if (schemaMissing) {
      return {
        ok: false,
        error: 'Execute o script SQL no Supabase antes de autorizar entregas.',
      };
    }
    const res = await authorizeDigitalOrderInDb(orderId, authorized, products);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...(res.order || o),
              status: authorized ? 'delivered' : 'confirmed',
              digitalAuthorized: authorized,
              digitalAuthorizedAt: authorized
                ? res.order?.digitalAuthorizedAt || new Date().toISOString()
                : undefined,
            }
          : o
      )
    );
    return { ok: true };
  };

  const handleSelectVendorFromMap = (vendorName: string) => {
    setSelectedVendorFilter(vendorName);
    updateStoreUrlQuery(vendorName);
    setActiveCategory('all');
    setActiveSubcategory('all');
    setOnlyOffers(false);
    setCurrentView('store');
    setTimeout(() => {
      document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const activeCategoryDef =
    activeCategory !== 'all' ? getCategoryById(activeCategory) : null;

  const filteredProducts = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();
    const base = products.filter((product) => {
      const matchesSearch =
        !query ||
        (product.title || '').toLowerCase().includes(query) ||
        (product.description || '').toLowerCase().includes(query) ||
        (product.subcategory || '').toLowerCase().includes(query) ||
        (product.province || '').toLowerCase().includes(query) ||
        (product.municipality || '').toLowerCase().includes(query) ||
        (product.vendor || '').toLowerCase().includes(query);

      const matchesCategory =
        activeCategory === 'all' || product.category === activeCategory;
      const matchesSubcategory =
        activeSubcategory === 'all' || product.subcategory === activeSubcategory;
      const matchesProvince =
        selectedProvince === 'all' || product.province === selectedProvince;
      const matchesVendor =
        !selectedVendorFilter || product.vendor === selectedVendorFilter;
      const matchesOffers =
        !onlyOffers ||
        (product.originalPrice && product.originalPrice > product.price);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSubcategory &&
        matchesProvince &&
        matchesVendor &&
        matchesOffers
      );
    });

    if (sortBy === 'preco_asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'preco_desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    return base;
  }, [
    searchTerm,
    activeCategory,
    activeSubcategory,
    selectedProvince,
    selectedVendorFilter,
    onlyOffers,
    products,
    sortBy,
  ]);

  const activeVendorRegistration = useMemo(() => {
    if (!selectedVendorFilter) return undefined;
    const normalized = selectedVendorFilter.toLowerCase();
    return registrations.find(
      (r) =>
        r.role === 'vendedor' &&
        ((r.vendorName || '').toLowerCase() === normalized ||
          (r.name || '').toLowerCase() === normalized)
    );
  }, [registrations, selectedVendorFilter]);

  const selectedProductVendorRegistration = useMemo(() => {
    if (!selectedProduct) return undefined;
    const normalized = (selectedProduct.vendor || '').toLowerCase();
    return registrations.find(
      (r) =>
        r.role === 'vendedor' &&
        ((r.vendorName || '').toLowerCase() === normalized ||
          (r.name || '').toLowerCase() === normalized)
    );
  }, [registrations, selectedProduct]);

  const buyerOrders = useMemo(() => {
    if (!currentUser) return [];
    const emailLower = (currentUser.email || '').trim().toLowerCase();
    return orders.filter(
      (o) =>
        (o.buyerEmail || '').trim().toLowerCase() === emailLower ||
        (currentUser.role === 'aluno' && !o.buyerEmail)
    );
  }, [orders, currentUser]);

  const buyerPurchasedItems = useMemo(() => {
    if (buyerOrders.length > 0) {
      return extractPurchasedProducts(buyerOrders);
    }
    return purchasedItems;
  }, [buyerOrders, purchasedItems]);

  const sellerOrders = useMemo(() => {
    if (!currentUser || currentUser.role !== 'vendedor') return [];
    const myVendorLower = (currentUser.vendorName || currentUser.name)
      .trim()
      .toLowerCase();
    const myProductIds = new Set(
      products
        .filter((p) => (p.vendor || '').trim().toLowerCase() === myVendorLower)
        .map((p) => p.id)
    );
    return orders.filter((o) =>
      o.items.some(
        (item) =>
          (item.vendor || '').trim().toLowerCase() === myVendorLower ||
          myProductIds.has(item.id)
      )
    );
  }, [orders, currentUser, products]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const hasActiveFilters =
    Boolean(searchTerm) ||
    activeCategory !== 'all' ||
    activeSubcategory !== 'all' ||
    selectedProvince !== 'all' ||
    Boolean(selectedVendorFilter) ||
    onlyOffers;

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-gray-900 font-sans flex flex-col">
      {schemaMissing && (
        <SupabaseSetupBanner onRetryConnection={syncWithSupabase} />
      )}

      <Header
        cartItemCount={cartItemCount}
        onOpenCart={() => setIsCartOpen(true)}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedProvince={selectedProvince}
        onProvinceChange={setSelectedProvince}
        onLoginClick={() => openAuthModal('login_aluno')}
        onRegisterClick={() => openAuthModal('register_aluno')}
        onVendorClick={() => openAuthModal('register_vendedor')}
        onAdminClick={handleAdminClick}
        pendingRegistrationsCount={pendingRegistrationsCount}
        user={currentUser}
        onLogout={handleLogout}
        currentView={currentView}
        onViewChange={setCurrentView}
        onSelectCategory={handleSelectCategory}
      />

      <main className="flex-1">
        {currentView === 'admin_dashboard' && currentUser?.role === 'admin' ? (
          <SectionErrorBoundary label="o Painel Administrativo">
            <AdminDashboard
              adminName={currentUser.name}
              registrations={registrations}
              products={products}
              onUpdateStatus={handleUpdateRegistrationStatus}
              onDeleteStore={handleDeleteStore}
              onRefresh={() => syncWithSupabase(currentUser)}
              onBackToStore={() => setCurrentView('store')}
            />
          </SectionErrorBoundary>
        ) : currentView === 'dashboard' && currentUser?.role === 'vendedor' ? (
          <SectionErrorBoundary label="o Painel do Vendedor">
            <CreatorDashboard
              vendorName={currentUser.vendorName || currentUser.name}
              vendorPhone={currentUser.phone}
              vendorWhatsapp={currentUser.whatsapp || currentUser.phone}
              products={products.filter(
                (p) => p.vendor === (currentUser.vendorName || currentUser.name)
              )}
              orders={sellerOrders}
              onAuthorizeDigitalOrder={handleAuthorizeDigitalOrder}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              registrationStatus={currentUser.status}
              location={currentUser.location}
              onUpdateLocation={handleUpdateUserLocation}
              onPreviewStore={() =>
                handleSelectVendorFromMap(currentUser.vendorName || currentUser.name)
              }
            />
          </SectionErrorBoundary>
        ) : currentView === 'student_dashboard' && currentUser ? (
          <SectionErrorBoundary label="a Área do Comprador">
            <StudentDashboard
              userName={currentUser.name}
              phone={currentUser.phone}
              whatsapp={currentUser.whatsapp || currentUser.phone}
              purchasedItems={buyerPurchasedItems}
              orders={buyerOrders}
              registrations={registrations}
              availableProducts={products}
              onExplore={() => setCurrentView('store')}
              onAddToCart={(product) => handleAddToCart(product, 1)}
              onSelectProduct={setSelectedProduct}
              registrationStatus={currentUser.status}
              location={currentUser.location}
              onUpdateLocation={handleUpdateUserLocation}
            />
          </SectionErrorBoundary>
        ) : currentView === 'affiliate_dashboard' && currentUser?.role === 'afiliado' ? (
          <SectionErrorBoundary label="o Painel de Afiliado">
            <AffiliateDashboard
              userName={currentUser.name}
              userId={currentUser.id || 'aff-123'}
              phone={currentUser.phone}
              whatsapp={currentUser.whatsapp || currentUser.phone}
              products={products}
            />
          </SectionErrorBoundary>
        ) : (
          <>
            {!hasActiveFilters && (
              <SectionErrorBoundary label="os Destaques">
                <Hero
                  products={products}
                  onVendorClick={() => openAuthModal('register_vendedor')}
                  onSelectCategory={handleSelectCategory}
                  onSelectProduct={setSelectedProduct}
                  onAddToCart={(p) => handleAddToCart(p, 1)}
                  onViewOffers={handleViewOffers}
                />
              </SectionErrorBoundary>
            )}

            {/* Main Marketplace Catalog Section */}
            <section
              id="produtos"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
            >
              <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 mb-6 shadow-2xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                      Catálogo Completo
                    </p>
                    <h2 className="font-display text-2xl font-extrabold text-gray-900 tracking-tight">
                      {selectedVendorFilter
                        ? `Loja: ${selectedVendorFilter}`
                        : onlyOffers
                        ? 'Ofertas Especiais com Desconto'
                        : searchTerm
                        ? `Resultados para "${searchTerm}"`
                        : activeCategoryDef
                        ? activeCategoryDef.label
                        : 'Explorar Todos os Produtos'}
                    </h2>
                  </div>

                  {/* Easy Controls: Offers Toggle, Location, Sort & Reset */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {selectedVendorFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVendorFilter(null);
                          updateStoreUrlQuery(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-50 text-[#15803D] border border-emerald-200"
                      >
                        <Store className="h-3.5 w-3.5" />
                        {selectedVendorFilter}
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setOnlyOffers(!onlyOffers)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                        onlyOffers
                          ? 'bg-[#FACC15] text-gray-900 border-[#EAB308]'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-[#15803D]'
                      }`}
                    >
                      <Tag className="h-3.5 w-3.5" />
                      Ofertas
                    </button>

                    <div className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-full px-3 py-2">
                      <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
                      <select
                        value={selectedProvince}
                        onChange={(e) => setSelectedProvince(e.target.value)}
                        aria-label="Filtrar por província"
                        className="text-xs font-semibold text-gray-800 bg-transparent focus:outline-none cursor-pointer"
                      >
                        <option value="all">Todas as Províncias</option>
                        <option value={DIGITAL_LOCATION_LABEL}>
                          {DIGITAL_LOCATION_LABEL}
                        </option>
                        {ANGOLA_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-full px-3 py-2">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-gray-500" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        aria-label="Ordenar produtos"
                        className="text-xs font-semibold text-gray-800 bg-transparent focus:outline-none cursor-pointer"
                      >
                        <option value="recentes">Mais recentes</option>
                        <option value="preco_asc">Menor preço (Kz)</option>
                        <option value="preco_desc">Maior preço (Kz)</option>
                      </select>
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-xs font-semibold text-[#15803D] hover:underline px-2"
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>
                </div>

                {/* 6 Main Categories Filter Strip */}
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pt-4">
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                      activeCategory === 'all' && !onlyOffers
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#15803D]'
                    }`}
                  >
                    Todos ({products.length})
                  </button>
                  {MARKETPLACE_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                        activeCategory === cat.id
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#15803D]'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  ))}
                </div>

                {/* Subcategory Quick Chips */}
                {activeCategoryDef && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-gray-100">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mr-1">
                      Subcategorias:
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSubcategory('all')}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        activeSubcategory === 'all'
                          ? 'bg-[#FACC15] text-gray-900'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Todas
                    </button>
                    {activeCategoryDef.subcategories.map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setActiveSubcategory(sub)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                          activeSubcategory === sub
                            ? 'bg-[#FACC15] text-gray-900'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedVendorFilter && (
                <div className="mb-6 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-[#FEFCE8] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D] inline-flex items-center gap-1.5">
                      <Store className="h-3.5 w-3.5" />
                      Loja Oficial no Kwanza Market
                    </p>
                    <h3 className="font-display text-xl font-extrabold text-gray-900">
                      {selectedVendorFilter}
                    </h3>
                    {activeVendorRegistration?.location && (
                      <p className="text-xs text-gray-600 inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
                        {activeVendorRegistration.location.municipality
                          ? `${activeVendorRegistration.location.municipality}, ${activeVendorRegistration.location.province}`
                          : activeVendorRegistration.location.province}
                        {activeVendorRegistration.location.address
                          ? ` — ${activeVendorRegistration.location.address}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {formatTelHref(activeVendorRegistration?.phone) && (
                      <a
                        href={formatTelHref(activeVendorRegistration?.phone) || undefined}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-gray-300 text-xs font-bold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#15803D]" />
                        Ligar ({activeVendorRegistration?.phone})
                      </a>
                    )}
                    {formatWhatsAppHref(
                      activeVendorRegistration?.whatsapp || activeVendorRegistration?.phone,
                      `Olá ${selectedVendorFilter}, vi a sua loja no Kwanza Market.`
                    ) && (
                      <a
                        href={
                          formatWhatsAppHref(
                            activeVendorRegistration?.whatsapp || activeVendorRegistration?.phone,
                            `Olá ${selectedVendorFilter}, vi a sua loja no Kwanza Market.`
                          ) || undefined
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#16A34A] text-white text-xs font-bold hover:bg-[#15803D] transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard
                          ?.writeText(buildVendorShareUrl(selectedVendorFilter))
                          .catch(() => {});
                        setStoreLinkCopied(true);
                        setTimeout(() => setStoreLinkCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#141413] text-white text-xs font-bold hover:bg-[#15803D] transition-colors"
                    >
                      {storeLinkCopied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {storeLinkCopied ? 'Link Copiado' : 'Copiar Link da Loja'}
                    </button>
                  </div>
                </div>
              )}

              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
                  <p className="font-display text-lg font-bold text-gray-900">
                    Nenhum produto encontrado nesta seleção.
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Limpe os filtros para ver todos os artigos ou publique um novo produto na sua loja.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-5 py-2.5 rounded-full bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors"
                    >
                      Ver Todos os Produtos
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        currentUser?.role === 'vendedor'
                          ? setCurrentView('dashboard')
                          : openAuthModal('register_vendedor')
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-300 text-gray-800 text-sm font-semibold hover:border-[#15803D] transition-colors"
                    >
                      <Store className="h-4 w-4" />
                      Cadastrar Produto
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={(p) => handleAddToCart(p, 1)}
                      onSelectProduct={setSelectedProduct}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* National Directory by Province, Municipality & Address */}
            <SectionErrorBoundary label="a Rede Nacional de Localidades">
              <MarketplaceMapSection
                registrations={registrations}
                products={products}
                selectedProvince={selectedProvince}
                onSelectVendorFilter={handleSelectVendorFromMap}
                onSelectProvince={setSelectedProvince}
              />
            </SectionErrorBoundary>

            {!hasActiveFilters && <RolesSection onRoleClick={openAuthModal} />}
          </>
        )}
      </main>

      {/* Kwanza Market Footer */}
      <footer className="bg-[#0B4F24] text-white border-t border-emerald-900 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="w-8 h-8 bg-[#FACC15] text-gray-900 flex items-center justify-center rounded-lg">
                  <ShoppingCart className="h-4 w-4" />
                </span>
                <span className="font-display text-xl font-extrabold tracking-tight">
                  Kwanza <span className="text-[#FACC15]">Market</span>
                </span>
              </div>
              <p className="text-sm text-emerald-100/90 max-w-sm leading-relaxed">
                O maior marketplace nacional de Angola. Compre e venda tecnologia, produtos do campo, comércio geral, cosmética, moda e produtos digitais em Kwanzas.
              </p>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#FACC15] mb-3">
                Categorias Nacionais
              </p>
              <ul className="space-y-1.5 text-sm text-emerald-100">
                {MARKETPLACE_CATEGORIES.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentView('store');
                        handleSelectCategory(cat.id);
                        document
                          .getElementById('produtos')
                          ?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="hover:text-white transition-colors text-left"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-bold uppercase tracking-widest text-[#FACC15] mb-3">
                Pagamentos Aceites (AOA)
              </p>
              <p className="text-sm text-emerald-100 leading-relaxed">
                Multicaixa Express · Pagamento por Referência · Transferência Bancária (IBAN) · PayPay Africa · Cartão VISA
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-emerald-200">
            <p>&copy; {new Date().getFullYear()} Kwanza Market. Todos os direitos reservados.</p>
            <p>Compre • Venda • Cresça em Angola.</p>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        vendorRegistration={selectedProductVendorRegistration}
        onSelectVendorStore={handleSelectVendorFromMap}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        total={cartTotal}
        items={cartItems}
        onPlaceOrder={handlePlaceOrder}
        onSuccess={handleCheckoutSuccess}
        buyerLocation={currentUser?.location}
        onUpdateBuyerLocation={currentUser ? handleUpdateUserLocation : undefined}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authMode}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}
