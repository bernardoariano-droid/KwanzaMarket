import React, { useState } from 'react';
import {
  ShoppingCart,
  Search,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  Download,
  MapPin,
  User as UserIcon,
  Store,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ProductCategory, User } from '../types';
import { ANGOLA_PROVINCES, DIGITAL_LOCATION_LABEL, MARKETPLACE_CATEGORIES } from '../data';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type AppView =
  | 'store'
  | 'dashboard'
  | 'student_dashboard'
  | 'affiliate_dashboard'
  | 'admin_dashboard';

interface HeaderProps {
  cartItemCount: number;
  onOpenCart: () => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedProvince: string;
  onProvinceChange: (province: string) => void;
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onVendorClick: () => void;
  onAdminClick: () => void;
  pendingRegistrationsCount: number;
  user: User | null;
  onLogout: () => void;
  currentView: AppView;
  onViewChange: (view: AppView) => void;
  onSelectCategory?: (category: ProductCategory | 'all') => void;
}

export function Header({
  cartItemCount,
  onOpenCart,
  searchTerm,
  setSearchTerm,
  selectedProvince,
  onProvinceChange,
  onLoginClick,
  onRegisterClick,
  onVendorClick,
  onAdminClick,
  pendingRegistrationsCount,
  user,
  onLogout,
  currentView,
  onViewChange,
  onSelectCategory,
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const { isInstallable, promptInstall } = usePWAInstall();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onViewChange('store');
    setTimeout(() => {
      document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const navigateToStoreCategory = (cat: ProductCategory | 'all') => {
    onViewChange('store');
    if (onSelectCategory) onSelectCategory(cat);
    setTimeout(() => {
      document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const scrollToMap = () => {
    onViewChange('store');
    setTimeout(() => {
      document.getElementById('mapa-kwanza')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 gap-2 sm:gap-4">
          {/* Left: Kwanza Market Logo */}
          <button
            type="button"
            onClick={() => {
              onViewChange('store');
              if (onSelectCategory) onSelectCategory('all');
            }}
            className="flex items-center gap-2.5 text-left shrink-0 group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shadow-xs group-hover:bg-[#166534] transition-colors">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <div className="font-display text-lg sm:text-xl font-extrabold tracking-tight">
                <span className="text-[#111827]">Kwanza</span>{' '}
                <span className="text-[#15803D]">Market</span>
              </div>
              <p className="text-[10px] font-medium text-gray-500 mt-0.5 hidden sm:block">
                Compre • Venda • Cresça
              </p>
            </div>
          </button>

          {/* Center: Pill Search Bar */}
          {currentView === 'store' && (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex flex-1 max-w-lg items-center bg-white border border-gray-300 rounded-full p-1 pl-4 focus-within:border-[#15803D] focus-within:ring-2 focus-within:ring-[#15803D]/15 transition-all"
            >
              <Search className="h-4 w-4 text-gray-400 shrink-0 mr-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="O que procuras hoje?"
                className="flex-1 text-sm text-gray-900 placeholder-gray-400 bg-transparent focus:outline-none min-w-0"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="p-1 text-gray-400 hover:text-gray-700 mr-1"
                  aria-label="Limpar pesquisa"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-full transition-colors shrink-0"
              >
                Pesquisar
              </button>
            </form>
          )}

          {/* Right: Map, Location, Sell, Admin, Cart & Account */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={scrollToMap}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 hover:text-[#15803D] border border-gray-200 hover:border-[#15803D] bg-gray-50 px-3 py-2 rounded-full transition-colors whitespace-nowrap"
              title="Localizar vendedores e compradores por província e município"
            >
              <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
              Localidades
            </button>

            {currentView === 'store' && (
              <div className="hidden xl:inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-full px-3 py-1.5 hover:border-[#15803D] transition-colors">
                <MapPin className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                <select
                  value={selectedProvince}
                  onChange={(e) => {
                    onProvinceChange(e.target.value);
                    document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  aria-label="Selecionar província"
                  className="text-xs font-semibold text-gray-800 bg-transparent focus:outline-none cursor-pointer pr-1"
                >
                  <option value="all">Angola (Todas)</option>
                  <option value={DIGITAL_LOCATION_LABEL}>Entrega Digital</option>
                  {ANGOLA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isInstallable && (
              <button
                type="button"
                onClick={promptInstall}
                className="hidden 2xl:inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-emerald-50 hover:bg-emerald-100 px-3 py-2 rounded-full transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Instalar App
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (user?.role === 'vendedor') {
                  onViewChange('dashboard');
                } else {
                  onVendorClick();
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] border border-[#15803D]/30 bg-emerald-50/70 hover:bg-[#15803D] hover:text-white px-3 py-2 rounded-full transition-colors whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5" />
              Vender
            </button>

            <button
              type="button"
              onClick={onAdminClick}
              className={`hidden md:inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-full border transition-colors whitespace-nowrap ${
                currentView === 'admin_dashboard'
                  ? 'bg-gray-900 text-[#FACC15] border-gray-900'
                  : 'bg-white text-gray-800 border-gray-200 hover:border-gray-900'
              }`}
              title="Painel Administrativo para autorizar cadastros"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
              Admin
              {pendingRegistrationsCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-gray-950 text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {pendingRegistrationsCount}
                </span>
              )}
            </button>

            {currentView === 'store' && (
              <button
                type="button"
                onClick={onOpenCart}
                className="relative p-2.5 rounded-full bg-gray-50 hover:bg-emerald-50 text-gray-800 hover:text-[#15803D] border border-gray-200 transition-colors"
                aria-label="Abrir carrinho"
              >
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                    {cartItemCount}
                  </span>
                )}
              </button>
            )}

            <div className="hidden md:flex items-center">
              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                    className="flex items-center gap-2 p-1 pr-2.5 rounded-full border border-gray-200 hover:border-[#15803D] bg-white transition-colors"
                  >
                    <span className="w-8 h-8 rounded-full bg-[#15803D] text-white text-xs font-bold flex items-center justify-center">
                      {(user.name || 'U').charAt(0).toUpperCase()}
                    </span>
                    <span className="text-xs font-semibold text-gray-800">
                      {(user.name || 'Utilizador').split(' ')[0]}
                    </span>
                  </button>

                  <AnimatePresence>
                    {isProfileMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-50"
                      >
                        <div className="p-4 border-b border-gray-100 bg-gray-50">
                          <p className="font-semibold text-sm text-gray-900 truncate">{user.name}</p>
                          <p className="text-xs text-gray-500 truncate">{user.email}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#15803D]">
                              {user.role === 'aluno'
                                ? 'Comprador'
                                : user.role === 'admin'
                                ? 'Administrador'
                                : user.role}
                            </span>
                            {user.status === 'pending' && (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                                Pendente
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="p-1.5 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              onViewChange('store');
                              setIsProfileMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl"
                          >
                            <Store className="h-4 w-4 text-gray-500" />
                            Marketplace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onViewChange('student_dashboard');
                              setIsProfileMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl"
                          >
                            <BookOpen className="h-4 w-4 text-gray-500" />
                            Compras & Localização
                          </button>

                          {user.role === 'vendedor' && (
                            <button
                              type="button"
                              onClick={() => {
                                onViewChange('dashboard');
                                setIsProfileMenuOpen(false);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#15803D] font-semibold hover:bg-emerald-50 rounded-xl"
                            >
                              <LayoutDashboard className="h-4 w-4" />
                              Painel do Vendedor
                            </button>
                          )}

                          {user.role === 'afiliado' && (
                            <button
                              type="button"
                              onClick={() => {
                                onViewChange('affiliate_dashboard');
                                setIsProfileMenuOpen(false);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[#15803D] font-semibold hover:bg-emerald-50 rounded-xl"
                            >
                              <TrendingUp className="h-4 w-4" />
                              Painel de Afiliado
                            </button>
                          )}

                          {user.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                onViewChange('admin_dashboard');
                                setIsProfileMenuOpen(false);
                              }}
                              className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-900 font-semibold hover:bg-emerald-50 rounded-xl"
                            >
                              <span className="inline-flex items-center gap-2.5">
                                <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                                Painel Administrativo
                              </span>
                              {pendingRegistrationsCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[10px] font-extrabold">
                                  {pendingRegistrationsCount}
                                </span>
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              onLogout();
                              setIsProfileMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl mt-1 border-t border-gray-100 pt-2"
                          >
                            <LogOut className="h-4 w-4" />
                            Sair
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gray-900 hover:bg-[#15803D] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <UserIcon className="h-4 w-4" />
                  Entrar
                </button>
              )}
            </div>

            <button
              type="button"
              className="md:hidden p-2 rounded-full border border-gray-200 text-gray-800"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Abrir menu"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {currentView === 'store' && (
          <form onSubmit={handleSearchSubmit} className="md:hidden pb-3 flex items-center gap-2">
            <div className="flex-1 flex items-center bg-gray-50 border border-gray-300 rounded-full px-3.5 py-1.5 focus-within:bg-white focus-within:border-[#15803D]">
              <Search className="h-4 w-4 text-gray-400 mr-2 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="O que procuras hoje?"
                className="flex-1 text-sm bg-transparent focus:outline-none min-w-0"
              />
            </div>
            <button
              type="submit"
              className="bg-[#15803D] text-white text-xs font-semibold px-4 py-2 rounded-full shrink-0"
            >
              Pesquisar
            </button>
          </form>
        )}
      </div>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-gray-200 overflow-hidden bg-white"
          >
            <div className="p-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    scrollToMap();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 rounded-xl"
                >
                  <MapPin className="h-4 w-4" />
                  Lojas por Província
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onAdminClick();
                  }}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-bold text-gray-900 bg-amber-50 border border-amber-200 rounded-xl"
                >
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                  Admin ({pendingRegistrationsCount})
                </button>
              </div>

              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <MapPin className="h-4 w-4 text-[#15803D]" />
                <select
                  value={selectedProvince}
                  onChange={(e) => {
                    onProvinceChange(e.target.value);
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex-1 text-sm font-medium bg-transparent focus:outline-none"
                >
                  <option value="all">Angola (Todas as Províncias)</option>
                  <option value={DIGITAL_LOCATION_LABEL}>Entrega Digital</option>
                  {ANGOLA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 pb-2 border-b border-gray-100">
                {MARKETPLACE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      navigateToStoreCategory(cat.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className="py-2 px-3 text-xs font-semibold text-gray-800 bg-gray-50 hover:bg-emerald-50 rounded-xl text-left truncate"
                  >
                    {cat.shortLabel}
                  </button>
                ))}
              </div>

              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onViewChange('student_dashboard');
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-gray-800 bg-gray-50 rounded-xl"
                  >
                    <BookOpen className="h-4 w-4 text-[#15803D]" />
                    Compras & Downloads
                  </button>

                  {user.role === 'vendedor' && (
                    <button
                      type="button"
                      onClick={() => {
                        onViewChange('dashboard');
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-white bg-[#15803D] rounded-xl"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Painel do Vendedor
                    </button>
                  )}

                  {user.role === 'afiliado' && (
                    <button
                      type="button"
                      onClick={() => {
                        onViewChange('affiliate_dashboard');
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-white bg-[#15803D] rounded-xl"
                    >
                      <TrendingUp className="h-4 w-4" />
                      Painel de Afiliado
                    </button>
                  )}

                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        onViewChange('admin_dashboard');
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-[#FACC15] bg-gray-900 rounded-xl"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Painel Administrativo
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-xl"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair da Conta
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onLoginClick();
                    }}
                    className="py-2.5 text-sm font-semibold text-gray-800 border border-gray-300 rounded-xl"
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onRegisterClick();
                    }}
                    className="py-2.5 text-sm font-semibold text-white bg-[#15803D] rounded-xl"
                  >
                    Criar Conta
                  </button>
                </div>
              )}

              {isInstallable && (
                <button
                  type="button"
                  onClick={() => {
                    promptInstall();
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#15803D] bg-emerald-50 rounded-xl"
                >
                  <Download className="h-4 w-4" />
                  Instalar App
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
