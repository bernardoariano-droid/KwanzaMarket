import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  MapPin,
  Search,
  Store,
  UserCheck,
  Share2,
  Phone,
  MessageCircle,
  Mail,
  RotateCcw,
  ArrowLeft,
  Building2,
  Package,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Users,
  Trash2,
} from 'lucide-react';
import {
  Product,
  RegistrationStatus,
  UserRegistration,
  UserRole,
} from '../types';
import {
  ANGOLA_PROVINCES,
  formatCurrency,
  formatStockWithUnit,
  formatTelHref,
  formatWhatsAppHref,
  getCategoryById,
} from '../data';

interface AdminDashboardProps {
  adminName: string;
  registrations: UserRegistration[];
  products: Product[];
  onUpdateStatus: (
    id: string,
    status: RegistrationStatus,
    reviewNote?: string
  ) => Promise<{ ok: boolean; error?: string } | void>;
  onDeleteStore?: (
    registration: UserRegistration
  ) => Promise<{ ok: boolean; error?: string } | void>;
  onRefresh?: () => Promise<void> | void;
  onBackToStore: () => void;
}

type StatusTab = 'all' | 'pending' | 'approved' | 'rejected';
type RoleFilter = 'all' | 'vendedor' | 'aluno' | 'afiliado';

export function AdminDashboard({
  adminName,
  registrations,
  products,
  onUpdateStatus,
  onDeleteStore,
  onRefresh,
  onBackToStore,
}: AdminDashboardProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteStoreId, setConfirmDeleteStoreId] = useState<string | null>(null);
  const [deletingStoreId, setDeletingStoreId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedSellerProductsId, setExpandedSellerProductsId] = useState<string | null>(null);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);

  const nonAdminRegistrations = useMemo(
    () => registrations.filter((r) => r.role !== 'admin'),
    [registrations]
  );

  const productsBySeller = useMemo(() => {
    const map = new Map<string, Product[]>();
    const sellers = nonAdminRegistrations.filter((r) => r.role === 'vendedor');

    for (const seller of sellers) {
      map.set(seller.id, []);
    }

    for (const product of products) {
      let matchedSeller = product.sellerRegId
        ? sellers.find((s) => s.id === product.sellerRegId)
        : undefined;

      if (!matchedSeller) {
        const vendorLower = (product.vendor || '').trim().toLowerCase();
        if (vendorLower) {
          matchedSeller = sellers.find(
            (s) =>
              (s.vendorName || '').trim().toLowerCase() === vendorLower ||
              (s.name || '').trim().toLowerCase() === vendorLower
          );
        }
      }

      if (matchedSeller) {
        map.get(matchedSeller.id)?.push(product);
      }
    }

    return map;
  }, [nonAdminRegistrations, products]);

  const counts = useMemo(() => {
    return {
      pending: nonAdminRegistrations.filter((r) => r.status === 'pending').length,
      approved: nonAdminRegistrations.filter((r) => r.status === 'approved').length,
      rejected: nonAdminRegistrations.filter((r) => r.status === 'rejected').length,
      total: nonAdminRegistrations.length,
      vendedores: nonAdminRegistrations.filter((r) => r.role === 'vendedor').length,
      compradores: nonAdminRegistrations.filter((r) => r.role === 'aluno').length,
      afiliados: nonAdminRegistrations.filter((r) => r.role === 'afiliado').length,
      totalProdutos: products.length,
    };
  }, [nonAdminRegistrations, products.length]);

  const filteredList = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return nonAdminRegistrations
      .filter((r) => statusTab === 'all' || r.status === statusTab)
      .filter((r) => roleFilter === 'all' || r.role === roleFilter)
      .filter((r) => provinceFilter === 'all' || r.location?.province === provinceFilter)
      .filter((r) => {
        if (!q) return true;
        return (
          (r.name || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.phone || '').toLowerCase().includes(q) ||
          (r.whatsapp || '').toLowerCase().includes(q) ||
          (r.vendorName || '').toLowerCase().includes(q) ||
          (r.location?.province || '').toLowerCase().includes(q) ||
          (r.location?.municipality || '').toLowerCase().includes(q) ||
          (r.location?.address || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0));
  }, [nonAdminRegistrations, statusTab, roleFilter, provinceFilter, searchTerm]);

  const roleBadge = (role: UserRole) => {
    switch (role) {
      case 'vendedor':
        return {
          label: 'Vendedor',
          icon: Store,
          cls: 'bg-emerald-100 text-[#15803D]',
        };
      case 'afiliado':
        return {
          label: 'Afiliado',
          icon: Share2,
          cls: 'bg-amber-100 text-amber-800',
        };
      default:
        return {
          label: 'Comprador',
          icon: UserCheck,
          cls: 'bg-blue-100 text-blue-700',
        };
    }
  };

  const triggerStatusUpdate = async (
    id: string,
    status: RegistrationStatus,
    reviewNote?: string
  ) => {
    setAdminActionError(null);
    setUpdatingId(id);
    try {
      const res = await onUpdateStatus(id, status, reviewNote);
      if (res && !res.ok) {
        setAdminActionError(
          res.error || 'Erro ao atualizar estado no Supabase.'
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmReject = async (id: string) => {
    await triggerStatusUpdate(
      id,
      'rejected',
      rejectReason.trim() || 'Dados ou localização não validados.'
    );
    setRejectingId(null);
    setRejectReason('');
  };

  const handleConfirmDeleteStore = async (reg: UserRegistration) => {
    if (!onDeleteStore) return;
    setAdminActionError(null);
    setDeletingStoreId(reg.id);
    try {
      const res = await onDeleteStore(reg);
      if (res && !res.ok) {
        setAdminActionError(
          res.error || 'Erro ao apagar a loja no Supabase.'
        );
        return;
      }
      setConfirmDeleteStoreId(null);
      if (expandedSellerProductsId === reg.id) {
        setExpandedSellerProductsId(null);
      }
    } finally {
      setDeletingStoreId(null);
    }
  };

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao Marketplace
          </button>
          <p className="text-xs font-bold uppercase tracking-widest text-[#15803D] inline-flex items-center gap-1.5 block">
            <ShieldCheck className="h-4 w-4" />
            Painel Administrativo · Kwanza Market
          </p>
          <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-tight mt-0.5">
            Gestão de Cadastros, Perfis & Produtos
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Administrador ativo: <strong className="text-gray-900">{adminName}</strong>. Visualize todos os vendedores, compradores e afiliados cadastrados e acompanhe o número de produtos por vendedor.
          </p>
        </div>

        {onRefresh && (
          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-gray-300 text-xs font-bold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] disabled:opacity-60 transition-colors self-start md:self-auto shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'A sincronizar...' : 'Atualizar Dados'}
          </button>
        )}
      </div>

      {/* Role Breakdown Cards (Clickable Filters) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <button
          type="button"
          onClick={() => {
            setRoleFilter('all');
            setStatusTab('all');
          }}
          className={`text-left rounded-2xl p-5 border transition-all ${
            roleFilter === 'all'
              ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm'
              : 'bg-white border-gray-200 hover:border-[#15803D]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-bold uppercase tracking-wider ${roleFilter === 'all' ? 'text-emerald-100' : 'text-gray-500'}`}>
              Todos Cadastrados
            </span>
            <Users className={`h-4 w-4 ${roleFilter === 'all' ? 'text-white' : 'text-[#15803D]'}`} />
          </div>
          <p className="font-display text-3xl font-extrabold tabular-nums">
            {counts.total}
          </p>
          <p className={`text-xs mt-1 ${roleFilter === 'all' ? 'text-emerald-100' : 'text-gray-500'}`}>
            {counts.pending} pendente(s) · {counts.approved} autorizado(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(roleFilter === 'vendedor' ? 'all' : 'vendedor')}
          className={`text-left rounded-2xl p-5 border transition-all ${
            roleFilter === 'vendedor'
              ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm'
              : 'bg-emerald-50 border-emerald-200 hover:border-emerald-400'
          }`}
        >
          <div className={`flex items-center justify-between mb-2 ${roleFilter === 'vendedor' ? 'text-emerald-100' : 'text-[#15803D]'}`}>
            <span className="text-xs font-bold uppercase tracking-wider">Vendedores</span>
            <Store className="h-4 w-4" />
          </div>
          <p className={`font-display text-3xl font-extrabold tabular-nums ${roleFilter === 'vendedor' ? 'text-white' : 'text-emerald-950'}`}>
            {counts.vendedores}
          </p>
          <p className={`text-xs mt-1 ${roleFilter === 'vendedor' ? 'text-emerald-100' : 'text-[#15803D]'}`}>
            Lojas registadas no portal
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(roleFilter === 'aluno' ? 'all' : 'aluno')}
          className={`text-left rounded-2xl p-5 border transition-all ${
            roleFilter === 'aluno'
              ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
              : 'bg-blue-50 border-blue-200 hover:border-blue-400'
          }`}
        >
          <div className={`flex items-center justify-between mb-2 ${roleFilter === 'aluno' ? 'text-blue-100' : 'text-blue-700'}`}>
            <span className="text-xs font-bold uppercase tracking-wider">Compradores</span>
            <UserCheck className="h-4 w-4" />
          </div>
          <p className={`font-display text-3xl font-extrabold tabular-nums ${roleFilter === 'aluno' ? 'text-white' : 'text-blue-950'}`}>
            {counts.compradores}
          </p>
          <p className={`text-xs mt-1 ${roleFilter === 'aluno' ? 'text-blue-100' : 'text-blue-700'}`}>
            Contas de clientes
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRoleFilter(roleFilter === 'afiliado' ? 'all' : 'afiliado')}
          className={`text-left rounded-2xl p-5 border transition-all ${
            roleFilter === 'afiliado'
              ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
              : 'bg-amber-50 border-amber-200 hover:border-amber-400'
          }`}
        >
          <div className={`flex items-center justify-between mb-2 ${roleFilter === 'afiliado' ? 'text-amber-100' : 'text-amber-800'}`}>
            <span className="text-xs font-bold uppercase tracking-wider">Afiliados</span>
            <Share2 className="h-4 w-4" />
          </div>
          <p className={`font-display text-3xl font-extrabold tabular-nums ${roleFilter === 'afiliado' ? 'text-white' : 'text-amber-950'}`}>
            {counts.afiliados}
          </p>
          <p className={`text-xs mt-1 ${roleFilter === 'afiliado' ? 'text-amber-100' : 'text-amber-800'}`}>
            Parceiros divulgadores
          </p>
        </button>

        <div className="bg-white border border-gray-200 rounded-2xl p-5 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-gray-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Produtos Ativos</span>
            <Package className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-gray-900 tabular-nums">
            {counts.totalProdutos}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Publicados pelos vendedores
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Todos (${counts.total})` },
                { id: 'pending', label: `Pendentes (${counts.pending})` },
                { id: 'approved', label: `Autorizados (${counts.approved})` },
                { id: 'rejected', label: `Rejeitados (${counts.rejected})` },
              ] as { id: StatusTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
                  statusTab === tab.id
                    ? 'bg-[#15803D] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              aria-label="Filtrar por província"
              className="px-3.5 py-2 text-xs font-semibold border border-gray-300 rounded-full bg-white focus:outline-none focus:border-[#15803D]"
            >
              <option value="all">Todas Províncias</option>
              {ANGOLA_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              aria-label="Filtrar por tipo de conta"
              className="px-3.5 py-2 text-xs font-semibold border border-gray-300 rounded-full bg-white focus:outline-none focus:border-[#15803D]"
            >
              <option value="all">Todos os Perfis</option>
              <option value="vendedor">Vendedores</option>
              <option value="aluno">Compradores</option>
              <option value="afiliado">Afiliados</option>
            </select>

            <div className="relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar nome, município, endereço..."
                className="pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-full focus:outline-none focus:border-[#15803D] w-60"
              />
            </div>
          </div>
        </div>

        {adminActionError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
            {adminActionError}
          </div>
        )}

        {/* Registrations List */}
        {filteredList.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-200 rounded-xl bg-[#F4F7F5]/60">
            <CheckCircle2 className="h-9 w-9 text-[#15803D] mx-auto mb-2" />
            <p className="font-display text-base font-bold text-gray-900">
              Nenhum cadastro encontrado nesta fila.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Altere o separador de estado ou a pesquisa para consultar outros registos.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredList.map((reg) => {
              const badge = roleBadge(reg.role);
              const RoleIcon = badge.icon;
              const isRejecting = rejectingId === reg.id;
              const isConfirmingDeleteStore = confirmDeleteStoreId === reg.id;
              const isDeletingThisStore = deletingStoreId === reg.id;
              const sellerProducts =
                reg.role === 'vendedor' ? productsBySeller.get(reg.id) || [] : [];
              const isProductsExpanded = expandedSellerProductsId === reg.id;

              return (
                <div
                  key={reg.id}
                  className="border border-gray-200 rounded-xl p-4 sm:p-5 bg-white hover:border-gray-300 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}
                        >
                          <RoleIcon className="h-3 w-3" />
                          {badge.label}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            reg.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : reg.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {reg.status === 'approved'
                            ? 'Autorizado'
                            : reg.status === 'rejected'
                            ? 'Rejeitado'
                            : 'Aguardando Autorização'}
                        </span>
                        {reg.role === 'vendedor' && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSellerProductsId(
                                isProductsExpanded ? null : reg.id
                              )
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors tabular-nums ${
                              sellerProducts.length > 0
                                ? 'bg-[#F4F7F5] text-[#15803D] border-emerald-200 hover:bg-emerald-100'
                                : 'bg-gray-50 text-gray-600 border-gray-200'
                            }`}
                          >
                            <Package className="h-3 w-3" />
                            {sellerProducts.length}{' '}
                            {sellerProducts.length === 1
                              ? 'produto cadastrado'
                              : 'produtos cadastrados'}
                            {sellerProducts.length > 0 &&
                              (isProductsExpanded ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              ))}
                          </button>
                        )}
                        {reg.categoryFocus && (
                          <span className="text-[11px] font-medium text-gray-500">
                            · {getCategoryById(reg.categoryFocus).shortLabel}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-gray-900">
                          {reg.vendorName ? `${reg.vendorName} — ${reg.name}` : reg.name}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-600 mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5 text-gray-400" />
                            {reg.email}
                          </span>
                          {formatTelHref(reg.phone) && (
                            <a
                              href={formatTelHref(reg.phone) || undefined}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 font-semibold hover:bg-emerald-50 hover:text-[#15803D] transition-colors"
                              title="Clique para ligar"
                            >
                              <Phone className="h-3 w-3 text-[#15803D]" />
                              {reg.phone}
                            </a>
                          )}
                          {formatWhatsAppHref(
                            reg.whatsapp || reg.phone,
                            `Olá ${reg.name}, contacto da administração Kwanza Market.`
                          ) && (
                            <a
                              href={
                                formatWhatsAppHref(
                                  reg.whatsapp || reg.phone,
                                  `Olá ${reg.name}, contacto da administração Kwanza Market.`
                                ) || undefined
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803D] font-semibold hover:bg-emerald-100 transition-colors"
                              title="Clique para abrir WhatsApp"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WhatsApp: {reg.whatsapp || reg.phone}
                            </a>
                          )}
                          <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                            <Building2 className="h-3.5 w-3.5" />
                            {reg.location.municipality
                              ? `${reg.location.municipality}, ${reg.location.province}`
                              : reg.location.province}
                          </span>
                          <span className="inline-flex items-center gap-1 text-gray-600">
                            <MapPin className="h-3.5 w-3.5 text-gray-400" />
                            {reg.location.address}
                          </span>
                          {reg.socialUrl && (
                            <a
                              href={reg.socialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#15803D] font-semibold hover:underline"
                            >
                              <Share2 className="h-3 w-3" />
                              Rede Social
                            </a>
                          )}
                        </div>
                        {reg.reviewNote && reg.status === 'rejected' && (
                          <p className="text-xs text-red-600 mt-1.5">
                            Motivo: {reg.reviewNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">

                      {reg.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={updatingId === reg.id}
                          onClick={() => void triggerStatusUpdate(reg.id, 'approved')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] disabled:opacity-60 transition-colors"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {updatingId === reg.id ? 'A guardar...' : 'Autorizar Cadastro'}
                        </button>
                      )}

                      {reg.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={updatingId === reg.id}
                          onClick={() => {
                            setRejectingId(isRejecting ? null : reg.id);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 disabled:opacity-60 transition-colors"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Rejeitar
                        </button>
                      )}

                      {reg.status !== 'pending' && (
                        <button
                          type="button"
                          disabled={updatingId === reg.id || isDeletingThisStore}
                          onClick={() => void triggerStatusUpdate(reg.id, 'pending')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60"
                          title="Reabrir como pendente"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Pendente
                        </button>
                      )}

                      {reg.role === 'vendedor' && onDeleteStore && (
                        <button
                          type="button"
                          disabled={updatingId === reg.id || isDeletingThisStore}
                          onClick={() => {
                            setRejectingId(null);
                            setConfirmDeleteStoreId(
                              isConfirmingDeleteStore ? null : reg.id
                            );
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-red-300 bg-white text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-60 transition-colors"
                          title="Apagar loja e produtos cadastrados"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Apagar Loja
                        </button>
                      )}
                    </div>
                  </div>

                  {isProductsExpanded && sellerProducts.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-2.5">
                        Produtos Cadastrados por {reg.vendorName || reg.name} ({sellerProducts.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {sellerProducts.map((prod) => (
                          <div
                            key={prod.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-[#F4F7F5]/70 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 truncate">
                                {prod.title}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate">
                                {prod.subcategory} ·{' '}
                                {prod.category === 'produtos_digitais'
                                  ? 'Digital'
                                  : `Stock: ${formatStockWithUnit(
                                      prod.stock,
                                      prod.stockUnit,
                                      prod.category
                                    )}`}
                              </p>
                            </div>
                            <span className="font-bold text-[#15803D] shrink-0 tabular-nums">
                              {formatCurrency(prod.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {isConfirmingDeleteStore && (
                    <div className="mt-4 pt-4 border-t border-red-200 bg-red-50/70 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-red-900 space-y-0.5">
                        <p className="font-bold">
                          Confirmar exclusão permanente da loja «{reg.vendorName || reg.name}»?
                        </p>
                        <p className="text-red-800">
                          Serão removidos o cadastro da loja e{' '}
                          <span className="font-bold tabular-nums">
                            {sellerProducts.length}
                          </span>{' '}
                          {sellerProducts.length === 1
                            ? 'produto associado'
                            : 'produtos associados'}{' '}
                          do marketplace.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isDeletingThisStore}
                          onClick={() => void handleConfirmDeleteStore(reg)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {isDeletingThisStore
                            ? 'A apagar loja...'
                            : 'Confirmar Exclusão da Loja'}
                        </button>
                        <button
                          type="button"
                          disabled={isDeletingThisStore}
                          onClick={() => setConfirmDeleteStoreId(null)}
                          className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}

                  {isRejecting && (
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                      <input
                        type="text"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Indique o motivo da rejeição (opcional)..."
                        className="flex-1 px-3.5 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-red-500"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmReject(reg.id)}
                          className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
                        >
                          Confirmar Rejeição
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectingId(null)}
                          className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
