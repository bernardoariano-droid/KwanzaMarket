import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Clock,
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
} from 'lucide-react';
import { RegistrationStatus, UserRegistration, UserRole } from '../types';
import {
  ANGOLA_PROVINCES,
  formatTelHref,
  formatWhatsAppHref,
  getCategoryById,
} from '../data';

interface AdminDashboardProps {
  adminName: string;
  registrations: UserRegistration[];
  onUpdateStatus: (
    id: string,
    status: RegistrationStatus,
    reviewNote?: string
  ) => Promise<{ ok: boolean; error?: string } | void>;
  onBackToStore: () => void;
}

type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';
type RoleFilter = 'all' | 'vendedor' | 'aluno' | 'afiliado';

export function AdminDashboard({
  adminName,
  registrations,
  onUpdateStatus,
  onBackToStore,
}: AdminDashboardProps) {
  const [statusTab, setStatusTab] = useState<StatusTab>('pending');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);

  const nonAdminRegistrations = useMemo(
    () => registrations.filter((r) => r.role !== 'admin'),
    [registrations]
  );

  const counts = useMemo(() => {
    return {
      pending: nonAdminRegistrations.filter((r) => r.status === 'pending').length,
      approved: nonAdminRegistrations.filter((r) => r.status === 'approved').length,
      rejected: nonAdminRegistrations.filter((r) => r.status === 'rejected').length,
      total: nonAdminRegistrations.length,
    };
  }, [nonAdminRegistrations]);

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
            Autorização de Cadastros & Localidades
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Administrador ativo: <strong className="text-gray-900">{adminName}</strong>. Aprove ou rejeite cadastros verificando província, município e endereço completo.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-amber-800 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Pendentes</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="font-display text-3xl font-extrabold text-amber-950 tabular-nums">
            {counts.pending}
          </p>
          <p className="text-xs text-amber-800 mt-1">Aguardam autorização</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-[#15803D] mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Autorizados</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="font-display text-3xl font-extrabold text-emerald-950 tabular-nums">
            {counts.approved}
          </p>
          <p className="text-xs text-[#15803D] mt-1">Ativos no marketplace</p>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-red-700 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Rejeitados</span>
            <XCircle className="h-4 w-4" />
          </div>
          <p className="font-display text-3xl font-extrabold text-red-950 tabular-nums">
            {counts.rejected}
          </p>
          <p className="text-xs text-red-700 mt-1">Cadastros recusados</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5">
          <div className="flex items-center justify-between text-gray-600 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Registados</span>
            <MapPin className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="font-display text-3xl font-extrabold text-gray-900 tabular-nums">
            {counts.total}
          </p>
          <p className="text-xs text-gray-500 mt-1">Com morada e província</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'pending', label: `Pendentes (${counts.pending})` },
                { id: 'approved', label: `Autorizados (${counts.approved})` },
                { id: 'rejected', label: `Rejeitados (${counts.rejected})` },
                { id: 'all', label: `Todos (${counts.total})` },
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
                          disabled={updatingId === reg.id}
                          onClick={() => void triggerStatusUpdate(reg.id, 'pending')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60"
                          title="Reabrir como pendente"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Pendente
                        </button>
                      )}
                    </div>
                  </div>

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
