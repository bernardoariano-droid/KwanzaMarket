import React, { useMemo, useState } from 'react';
import {
  MapPin,
  Store,
  UserCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  Building2,
  X,
  Phone,
  MessageCircle,
} from 'lucide-react';
import { Product, UserRegistration } from '../types';
import {
  ANGOLA_PROVINCES,
  formatTelHref,
  formatWhatsAppHref,
  getMunicipalitiesByProvince,
} from '../data';

interface MarketplaceMapSectionProps {
  registrations: UserRegistration[];
  products: Product[];
  selectedProvince: string;
  onSelectVendorFilter: (vendorName: string) => void;
  onSelectProvince: (province: string) => void;
}

type DirectoryRoleFilter = 'all' | 'vendedor' | 'aluno';

export function MarketplaceMapSection({
  registrations,
  products,
  selectedProvince,
  onSelectVendorFilter,
  onSelectProvince,
}: MarketplaceMapSectionProps) {
  const [roleFilter, setRoleFilter] = useState<DirectoryRoleFilter>('all');
  const [selectedMunicipality, setSelectedMunicipality] = useState<string>('all');
  const [addressQuery, setAddressQuery] = useState('');
  const [includePending, setIncludePending] = useState(false);

  const baseRegistrations = useMemo(() => {
    return registrations
      .filter((reg) => reg.role === 'vendedor' || reg.role === 'aluno')
      .filter((reg) =>
        includePending ? reg.status !== 'rejected' : reg.status === 'approved'
      );
  }, [registrations, includePending]);

  const provinceStats = useMemo(() => {
    return ANGOLA_PROVINCES.map((prov) => {
      const items = baseRegistrations.filter((r) => r.location?.province === prov);
      return {
        province: prov,
        sellers: items.filter((r) => r.role === 'vendedor').length,
        buyers: items.filter((r) => r.role === 'aluno').length,
        total: items.length,
      };
    }).sort((a, b) => b.total - a.total || a.province.localeCompare(b.province));
  }, [baseRegistrations]);

  const availableMunicipalities = useMemo(() => {
    const set = new Set<string>();
    if (selectedProvince !== 'all' && !selectedProvince.includes('Digital')) {
      getMunicipalitiesByProvince(selectedProvince).forEach((m) => set.add(m));
    }
    baseRegistrations
      .filter(
        (r) =>
          selectedProvince === 'all' ||
          selectedProvince.includes('Digital') ||
          r.location?.province === selectedProvince
      )
      .forEach((r) => {
        if (r.location?.municipality) {
          set.add(r.location.municipality);
        }
      });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [baseRegistrations, selectedProvince]);

  const visibleRegistrations = useMemo(() => {
    const q = addressQuery.toLowerCase().trim();
    return baseRegistrations
      .filter((reg) => roleFilter === 'all' || reg.role === roleFilter)
      .filter(
        (reg) =>
          selectedProvince === 'all' ||
          selectedProvince.includes('Digital') ||
          reg.location?.province === selectedProvince
      )
      .filter(
        (reg) =>
          selectedMunicipality === 'all' ||
          (reg.location?.municipality || '').toLowerCase() ===
            selectedMunicipality.toLowerCase()
      )
      .filter((reg) => {
        if (!q) return true;
        return (
          (reg.vendorName || '').toLowerCase().includes(q) ||
          (reg.name || '').toLowerCase().includes(q) ||
          (reg.phone || '').toLowerCase().includes(q) ||
          (reg.whatsapp || '').toLowerCase().includes(q) ||
          (reg.location?.province || '').toLowerCase().includes(q) ||
          (reg.location?.municipality || '').toLowerCase().includes(q) ||
          (reg.location?.address || '').toLowerCase().includes(q)
        );
      });
  }, [
    baseRegistrations,
    roleFilter,
    selectedProvince,
    selectedMunicipality,
    addressQuery,
  ]);

  const sellerCount = visibleRegistrations.filter((r) => r.role === 'vendedor').length;
  const buyerCount = visibleRegistrations.filter((r) => r.role === 'aluno').length;

  const handleProvincePick = (province: string) => {
    onSelectProvince(province);
    setSelectedMunicipality('all');
  };

  return (
    <section
      id="mapa-kwanza"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
    >
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {/* Top Controls Header */}
        <div className="p-5 sm:p-6 border-b border-gray-200 bg-gradient-to-r from-[#F4F7F5] via-white to-emerald-50/40">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#15803D] inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                Rede Nacional · Províncias e Municípios
              </p>
              <h2 className="font-display text-2xl font-extrabold text-gray-900 tracking-tight mt-0.5">
                Localizar Vendedores e Compradores em Angola
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Pesquise lojas autorizadas e compradores por província, município, bairro e endereço completo.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'all'
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                Todos ({sellerCount + buyerCount})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('vendedor')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'vendedor'
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-[#15803D]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] border border-[#FACC15]" />
                Vendedores ({sellerCount})
              </button>
              <button
                type="button"
                onClick={() => setRoleFilter('aluno')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                  roleFilter === 'aluno'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-blue-600'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Compradores ({buyerCount})
              </button>
            </div>
          </div>

          {/* Search by Address, Municipality & Province Filters */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-5 relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={addressQuery}
                onChange={(e) => setAddressQuery(e.target.value)}
                placeholder="Pesquisar loja, município, bairro ou endereço..."
                className="w-full pl-10 pr-8 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#15803D]"
              />
              {addressQuery && (
                <button
                  type="button"
                  onClick={() => setAddressQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  aria-label="Limpar pesquisa de endereço"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3 flex items-center gap-2 bg-white border border-gray-300 rounded-xl px-3 py-2.5">
              <MapPin className="h-4 w-4 text-[#15803D] shrink-0" />
              <select
                value={selectedProvince}
                onChange={(e) => handleProvincePick(e.target.value)}
                aria-label="Filtrar diretório por província"
                className="w-full text-xs font-semibold text-gray-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">Todas as Províncias</option>
                {ANGOLA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2 bg-white border border-gray-300 rounded-xl px-3 py-2.5">
              <Building2 className="h-4 w-4 text-[#15803D] shrink-0" />
              <select
                value={selectedMunicipality}
                onChange={(e) => setSelectedMunicipality(e.target.value)}
                aria-label="Filtrar diretório por município"
                className="w-full text-xs font-semibold text-gray-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="all">Todos Municípios</option>
                {availableMunicipalities.map((mun) => (
                  <option key={mun} value={mun}>
                    {mun}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 flex items-center justify-end">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includePending}
                  onChange={(e) => setIncludePending(e.target.checked)}
                  className="rounded border-gray-300 text-[#15803D] focus:ring-[#15803D]"
                />
                Incluir pendentes
              </label>
            </div>
          </div>
        </div>

        {/* Province Coverage + Directory Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Provinces Selector Panel */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-gray-200 bg-[#F4F7F5]/60 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Províncias de Angola
              </h3>
              {selectedProvince !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleProvincePick('all')}
                  className="text-xs font-semibold text-[#15803D] hover:underline"
                >
                  Ver todas
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
              {provinceStats.map((item) => {
                const isSelected = selectedProvince === item.province;
                return (
                  <button
                    key={item.province}
                    type="button"
                    onClick={() =>
                      handleProvincePick(isSelected ? 'all' : item.province)
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-[#15803D] text-white border-[#15803D] shadow-xs'
                        : 'bg-white text-gray-900 border-gray-200 hover:border-[#15803D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-xs font-bold truncate">
                        {item.province}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-[#FACC15] text-gray-900'
                            : item.total > 0
                            ? 'bg-emerald-50 text-[#15803D]'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {item.total}
                      </span>
                    </div>
                    <p
                      className={`text-[10px] mt-1 truncate ${
                        isSelected ? 'text-emerald-100' : 'text-gray-500'
                      }`}
                    >
                      {item.sellers} loja(s) · {item.buyers} comprador(es)
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Filtered Locations Directory */}
          <div className="lg:col-span-7 flex flex-col max-h-[520px]">
            <div className="px-5 py-3.5 border-b border-gray-200 bg-white flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-500">
              <span>
                Endereços Registados ({visibleRegistrations.length})
              </span>
              <span className="text-[#15803D]">
                {selectedProvince === 'all' ? 'Todo o País' : selectedProvince}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-white">
              {visibleRegistrations.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-gray-200 rounded-xl bg-[#F4F7F5]/60 px-4">
                  <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="font-display text-sm font-bold text-gray-800">
                    Nenhum vendedor ou comprador encontrado nesta localização.
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Experimente selecionar outra província, município ou limpar a pesquisa de endereço.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {visibleRegistrations.map((reg) => {
                    const isSeller = reg.role === 'vendedor';
                    const vendorLabel = reg.vendorName || reg.name;
                    const productCount = isSeller
                      ? products.filter((p) => p.vendor === vendorLabel).length
                      : 0;
                    const telHref = formatTelHref(reg.phone);
                    const waHref = formatWhatsAppHref(
                      reg.whatsapp || reg.phone,
                      isSeller
                        ? `Olá ${vendorLabel}, vi a sua loja no Kwanza Market.`
                        : `Olá ${reg.name}, contacto a partir do Kwanza Market.`
                    );

                    return (
                      <div
                        key={reg.id}
                        className="rounded-xl border border-gray-200 p-4 bg-[#F4F7F5]/40 hover:border-[#15803D] transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isSeller
                                  ? 'bg-emerald-100 text-[#15803D]'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {isSeller ? (
                                <Store className="h-3 w-3" />
                              ) : (
                                <UserCheck className="h-3 w-3" />
                              )}
                              {isSeller ? 'Vendedor' : 'Comprador'}
                            </span>

                            {reg.status === 'approved' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> Autorizado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                                <Clock className="h-3 w-3" /> Pendente
                              </span>
                            )}
                          </div>

                          <h4 className="font-display text-sm font-bold text-gray-900 truncate">
                            {vendorLabel}
                          </h4>
                          {isSeller && (
                            <p className="text-[11px] text-gray-500 truncate">
                              Responsável: {reg.name}
                            </p>
                          )}

                          <div className="mt-2.5 space-y-1 text-xs text-gray-600">
                            <p className="flex items-center gap-1.5 font-semibold text-gray-800">
                              <MapPin className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                              <span className="truncate">
                                {reg.location.municipality
                                  ? `${reg.location.municipality}, ${reg.location.province}`
                                  : reg.location.province}
                              </span>
                            </p>
                            <p className="text-[11px] text-gray-600 pl-5 line-clamp-2">
                              {reg.location.address}
                            </p>
                          </div>

                          {(telHref || waHref) && (
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              {telHref && (
                                <a
                                  href={telHref}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-gray-300 text-[11px] font-semibold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] transition-colors"
                                  title={`Ligar para ${reg.phone}`}
                                >
                                  <Phone className="h-3 w-3 text-[#15803D]" />
                                  Ligar
                                </a>
                              )}
                              {waHref && (
                                <a
                                  href={waHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#15803D] hover:bg-emerald-100 transition-colors"
                                  title={`WhatsApp: ${reg.whatsapp || reg.phone}`}
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          )}
                        </div>

                        {isSeller && (
                          <div className="pt-2.5 border-t border-gray-200/80 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-gray-600 tabular-nums">
                              {productCount}{' '}
                              {productCount === 1 ? 'produto' : 'produtos'}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectVendorFilter(vendorLabel)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#15803D] text-white text-[11px] font-bold hover:bg-[#166534] transition-colors"
                            >
                              Ver Produtos
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
