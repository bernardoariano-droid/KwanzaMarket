import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Laptop,
  Leaf,
  ShoppingBag,
  Sparkles,
  Shirt,
  CloudDownload,
  Flame,
  Star,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Headphones,
  Handshake,
} from 'lucide-react';
import { STORE_MEDIA, getDefaultCoverByCategory } from '../assets/media';
import { formatCurrency, MARKETPLACE_CATEGORIES } from '../data';
import { Product, ProductCategory } from '../types';

interface HeroProps {
  products: Product[];
  onVendorClick: () => void;
  onSelectCategory: (category: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onViewOffers: () => void;
}

const CATEGORY_VISUALS: Record<
  ProductCategory,
  {
    gradient: string;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }
> = {
  tecnologia: {
    gradient: 'from-sky-500 via-blue-600 to-blue-700',
    icon: Laptop,
    iconColor: 'text-blue-600',
  },
  agropecuaria: {
    gradient: 'from-emerald-500 via-green-600 to-green-700',
    icon: Leaf,
    iconColor: 'text-green-600',
  },
  comercio_geral: {
    gradient: 'from-amber-400 via-amber-500 to-orange-500',
    icon: ShoppingBag,
    iconColor: 'text-amber-600',
  },
  cosmetica_higiene: {
    gradient: 'from-pink-400 via-pink-500 to-rose-600',
    icon: Sparkles,
    iconColor: 'text-pink-600',
  },
  vestuario_moda: {
    gradient: 'from-orange-400 via-orange-500 to-red-500',
    icon: Shirt,
    iconColor: 'text-orange-600',
  },
  produtos_digitais: {
    gradient: 'from-violet-500 via-indigo-600 to-indigo-700',
    icon: CloudDownload,
    iconColor: 'text-indigo-600',
  },
};

const HERO_SLIDES = [
  {
    badge: 'Marketplace Nacional',
    titleAccent: 'Market',
    subtitle: 'O maior marketplace de Angola',
    description: 'Produtos nacionais, negócios locais, para uma Angola mais forte!',
    tagline: 'Comprar em Angola é valorizar o nosso país!',
    image: STORE_MEDIA.heroStorefront,
  },
  {
    badge: 'Do Campo à Cidade',
    titleAccent: 'Angola',
    subtitle: 'Direto dos produtores locais até si',
    description: 'Frutas frescas, café do planalto, moda e tecnologia em todas as províncias.',
    tagline: 'Apoie produtores locais em todo o território nacional.',
    image: STORE_MEDIA.agropecuaria,
  },
  {
    badge: 'Entrega Automática',
    titleAccent: 'Digital',
    subtitle: 'Cursos, vídeos, e-books e softwares',
    description: 'Pague em Kwanzas e receba o ficheiro digital automaticamente no momento.',
    tagline: 'Download imediato após confirmação do pagamento.',
    image: STORE_MEDIA.produtos_digitais,
  },
];

export function Hero({
  products,
  onVendorClick,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onViewOffers,
}: HeroProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  const handleCategoryClick = (category: ProductCategory) => {
    onSelectCategory(category);
    setTimeout(() => {
      document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  // Pick up to 4 eye-catching featured products
  const featuredProducts = (
    products.filter((p) => p.featured).length > 0
      ? products.filter((p) => p.featured)
      : products
  ).slice(0, 4);

  const slide = HERO_SLIDES[activeSlide];

  return (
    <section className="pt-4 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* 1. Main Green-to-Gold Angolan Marketplace Hero Banner */}
        <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-r from-[#0B6E31] via-[#15803D] to-[#0E7490] text-white shadow-md">
          {/* Subtle warm solar glow on the right */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(250,204,21,0.32),transparent_55%)] pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center px-6 py-8 sm:px-10 sm:py-10">
            <motion.div
              key={activeSlide}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-xs px-3 py-1 rounded-full text-xs font-semibold tracking-wide text-yellow-200 mb-3">
                <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
                {slide.badge}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.05]">
                Kwanza <span className="text-[#FACC15]">{slide.titleAccent}</span>
              </h1>
              <p className="mt-2 font-display text-lg sm:text-2xl font-bold text-white/95">
                {slide.subtitle}
              </p>
              <p className="mt-2 text-sm sm:text-base text-emerald-50/90 max-w-xl">
                {slide.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('produtos')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="inline-flex items-center gap-2 bg-[#FACC15] hover:bg-[#EAB308] text-[#111827] font-bold text-sm px-6 py-3 rounded-full shadow-sm transition-colors"
                >
                  Explorar Agora
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onVendorClick}
                  className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm px-5 py-3 rounded-full transition-colors"
                >
                  Vender no Kwanza Market
                </button>
              </div>
            </motion.div>

            <div className="lg:col-span-5 flex flex-col items-end gap-3">
              <div className="w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 border-white/25 shadow-lg bg-white/10">
                <img
                  src={slide.image}
                  alt={slide.subtitle}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-full flex items-center justify-between gap-4">
                <p className="text-xs sm:text-sm font-medium italic text-yellow-100">
                  {slide.tagline}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {HERO_SLIDES.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className={`h-2.5 rounded-full transition-all ${
                        activeSlide === idx ? 'w-6 bg-[#FACC15]' : 'w-2.5 bg-white/50 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Six Vibrant Category Cards matching reference layout */}
        <div
          id="departamentos"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4"
        >
          {MARKETPLACE_CATEGORIES.map((cat) => {
            const visual = CATEGORY_VISUALS[cat.id];
            const Icon = visual.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`group relative rounded-2xl bg-gradient-to-br ${visual.gradient} p-2.5 text-left text-white shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between overflow-hidden`}
              >
                <div className="w-full aspect-[16/10] rounded-xl overflow-hidden bg-white/20 mb-2.5">
                  <img
                    src={getDefaultCoverByCategory(cat.id)}
                    alt={cat.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs ${visual.iconColor}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-display text-xs font-bold leading-tight line-clamp-2 flex-1">
                    {cat.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>

        {/* 3. Split Showcase: Produtos em Destaque (Green Panel) + Ofertas Especiais (Yellow Card) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Produtos em Destaque */}
          <div className="lg:col-span-8 bg-gradient-to-br from-[#0F7A36] to-[#15803D] rounded-2xl p-4 sm:p-5 text-white shadow-sm flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#FACC15] text-[#111827] flex items-center justify-center">
                  <Flame className="h-4 w-4" />
                </span>
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight">
                  Produtos em Destaque
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById('produtos')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-xs font-semibold text-white/90 hover:text-[#FACC15] inline-flex items-center gap-1 transition-colors"
              >
                Ver todos <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {featuredProducts.length === 0 ? (
              <div className="bg-white/10 rounded-xl p-6 text-center text-sm text-emerald-50">
                Os produtos em destaque adicionados pelos vendedores aparecerão aqui.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 flex-1">
                {featuredProducts.map((product) => {
                  const discountPct =
                    product.originalPrice && product.originalPrice > product.price
                      ? Math.round(
                          ((product.originalPrice - product.price) / product.originalPrice) * 100
                        )
                      : null;

                  return (
                    <div
                      key={product.id}
                      className="bg-white rounded-xl p-3 text-gray-900 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-gray-100 mb-2.5 block text-left"
                        >
                          <img
                            src={product.imageUrl || getDefaultCoverByCategory(product.category)}
                            alt={product.title}
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getDefaultCoverByCategory(product.category);
                            }}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                          {discountPct && (
                            <span className="absolute top-1.5 right-1.5 bg-[#15803D] text-white text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums">
                              -{discountPct}%
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left block w-full"
                        >
                          <h3 className="font-display text-sm font-bold text-gray-900 line-clamp-1 hover:text-[#15803D] transition-colors">
                            {product.title}
                          </h3>
                        </button>
                        <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                          {product.subcategory} · {product.province}
                        </p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#15803D] tabular-nums leading-tight">
                            {formatCurrency(product.price)}
                          </p>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <p className="text-[10px] text-gray-400 line-through tabular-nums">
                              {formatCurrency(product.originalPrice)}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddToCart(product)}
                          className="w-8 h-8 rounded-full bg-[#15803D] hover:bg-[#166534] text-white flex items-center justify-center shrink-0 transition-colors"
                          aria-label={`Adicionar ${product.title} ao carrinho`}
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Ofertas Especiais Golden Card */}
          <div className="lg:col-span-4 bg-gradient-to-br from-[#FDE047] via-[#FACC15] to-[#F59E0B] rounded-2xl p-5 sm:p-6 text-[#111827] shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 relative z-10">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#111827] text-[#FACC15] flex items-center justify-center">
                  <Star className="h-4 w-4 fill-current" />
                </span>
                <h2 className="font-display text-lg font-bold">Ofertas Especiais</h2>
              </div>
              <button
                type="button"
                onClick={onViewOffers}
                className="text-xs font-semibold text-[#111827]/80 hover:text-[#111827] inline-flex items-center gap-1"
              >
                Ver todas <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-12 gap-3 items-center my-4 relative z-10">
              <div className="col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#111827]/75">
                  Promoções da Semana
                </p>
                <p className="font-display text-3xl sm:text-4xl font-extrabold leading-none mt-1">
                  Até <span className="text-[#15803D]">50%</span>
                </p>
                <p className="font-display text-lg font-bold mt-1">de Desconto</p>
                <p className="text-xs text-[#111827]/80 mt-2">
                  Tecnologia, moda e cursos digitais em Kwanzas.
                </p>
              </div>
              <div className="col-span-5">
                <div className="aspect-square rounded-xl overflow-hidden border-2 border-white/60 shadow-sm bg-white">
                  <img
                    src={STORE_MEDIA.tecnologia}
                    alt="Ofertas especiais em tecnologia e acessórios"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="relative z-10">
              <button
                type="button"
                onClick={onViewOffers}
                className="inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold px-5 py-2.5 rounded-full shadow-xs transition-colors"
              >
                Aproveite Já
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4. Bottom Trust Strip matching reference */}
        <div className="bg-white border border-gray-200 rounded-2xl px-4 py-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4 gap-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-gray-900">Compra Segura</p>
              <p className="text-[11px] text-gray-500 truncate">Pagamentos em Kwanzas</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
              <Truck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-gray-900">Entrega em Todo Angola</p>
              <p className="text-[11px] text-gray-500 truncate">18 províncias e digital</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
              <Headphones className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-gray-900">Suporte 24/7</p>
              <p className="text-[11px] text-gray-500 truncate">Atendimento rápido</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
              <Handshake className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-gray-900">Valorize o que é Nosso</p>
              <p className="text-[11px] text-gray-500 truncate">Negócios locais fortes</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
