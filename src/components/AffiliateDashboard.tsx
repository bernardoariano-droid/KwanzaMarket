import React, { useState } from 'react';
import {
  Link as LinkIcon,
  CheckCircle2,
  ArrowRight,
  Package,
  Phone,
  MessageCircle,
} from 'lucide-react';
import { Product } from '../types';
import { formatCurrency, formatTelHref, formatWhatsAppHref } from '../data';
import { getDefaultCoverByCategory } from '../assets/media';
import { WithdrawalModal } from './WithdrawalModal';

interface AffiliateDashboardProps {
  userName: string;
  userId: string;
  phone?: string;
  whatsapp?: string;
  products: Product[];
}

export function AffiliateDashboard({
  userName,
  userId,
  phone,
  whatsapp,
  products,
}: AffiliateDashboardProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);

  const AFFILIATE_RATE = 0.20;
  const CREATOR_RATE = 0.70;

  const getAffiliateLink = (productId: string) => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://kwanzamarket.ao';
    return `${origin}/?produto=${encodeURIComponent(productId)}&ref=${encodeURIComponent(userId)}`;
  };

  const handleCopyLink = (productId: string) => {
    const link = getAffiliateLink(productId);
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopiedId(productId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const telHref = formatTelHref(phone);
  const waHref = formatWhatsAppHref(
    whatsapp || phone,
    `Olá ${userName}, contacto de parceria no Kwanza Market.`
  );

  const stats = {
    totalEarnings: 0,
    pendingBalance: 0,
    totalClicks: 0,
    totalSales: 0,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="pb-8 border-b border-[#E5E5E3] mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#15803D] mb-1.5">
          Programa de Parceiros · Kwanza Market
        </p>
        <h2 className="font-display text-3xl font-bold text-[#141413] tracking-tight">
          Painel de Afiliado
        </h2>
        <p className="text-sm text-[#525252] mt-1">
          Parceiro ativo: <span className="font-semibold text-[#141413]">{userName}</span>
        </p>
        {(telHref || waHref) && (
          <div className="flex flex-wrap items-center gap-2 mt-2.5">
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-gray-300 text-xs font-semibold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#15803D]" />
                {phone}
              </a>
            )}
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#15803D] hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp: {whatsapp || phone}
              </a>
            )}
          </div>
        )}
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        <div className="bg-white p-6 rounded-xl border border-[#E5E5E3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] mb-2">
            Ganhos Totais
          </p>
          <h3 className="font-display text-2xl font-bold text-[#141413] tabular-nums">
            {formatCurrency(stats.totalEarnings)}
          </h3>
        </div>

        <div className="bg-white p-6 rounded-xl border border-[#E5E5E3] flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] mb-2">
              Saldo Disponível
            </p>
            <h3 className="font-display text-2xl font-bold text-[#141413] tabular-nums">
              {formatCurrency(stats.pendingBalance)}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsWithdrawalModalOpen(true)}
            className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#15803D] hover:text-[#9A3412] inline-flex items-center gap-1.5 self-start"
          >
            Solicitar Saque <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="bg-white p-6 rounded-xl border border-[#E5E5E3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] mb-2">
            Cliques nos Links
          </p>
          <h3 className="font-display text-2xl font-bold text-[#141413] tabular-nums">
            {stats.totalClicks}
          </h3>
        </div>

        <div className="bg-white p-6 rounded-xl border border-[#E5E5E3]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#737373] mb-2">
            Vendas Convertidas
          </p>
          <h3 className="font-display text-2xl font-bold text-[#141413] tabular-nums">
            {stats.totalSales}
          </h3>
        </div>
      </div>

      {/* Commission Split */}
      <div className="bg-[#141413] text-white rounded-xl p-6 sm:p-7 mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-orange-400 mb-1.5">
            Distribuição Automática
          </p>
          <h3 className="font-display text-lg font-bold mb-1.5">
            Divisão transparente em cada venda realizada
          </h3>
          <p className="text-sm text-neutral-300 max-w-xl">
            Cada compra realizada pelo seu link calcula e credita automaticamente a sua comissão em Kwanzas.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="bg-white/10 px-4 py-3 rounded-lg text-center">
            <p className="text-[11px] uppercase tracking-wider text-neutral-300 mb-1">Vendedor</p>
            <p className="font-display text-lg font-bold tabular-nums">70%</p>
          </div>
          <div className="bg-[#15803D] px-4 py-3 rounded-lg text-center">
            <p className="text-[11px] uppercase tracking-wider text-orange-100 mb-1">Afiliado</p>
            <p className="font-display text-lg font-bold tabular-nums">20%</p>
          </div>
          <div className="bg-white/10 px-4 py-3 rounded-lg text-center">
            <p className="text-[11px] uppercase tracking-wider text-neutral-300 mb-1">Plataforma</p>
            <p className="font-display text-lg font-bold tabular-nums">10%</p>
          </div>
        </div>
      </div>

      {/* Products to Promote */}
      <div>
        <h3 className="font-display text-lg font-bold text-[#141413] mb-5 tabular-nums">
          Produtos Disponíveis para Afiliação ({products.length})
        </h3>

        {products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-dashed border-[#D4D4D0]">
            <Package className="h-10 w-10 text-[#A3A3A3] mx-auto mb-3" />
            <p className="font-display text-base font-semibold text-[#141413]">
              Nenhum produto disponível para afiliação neste momento.
            </p>
            <p className="text-sm text-[#525252] mt-1">
              Assim que os vendedores publicarem artigos na loja, os links aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {products.map((product) => {
              const affiliateCommission = product.price * AFFILIATE_RATE;
              const creatorCommission = product.price * CREATOR_RATE;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-[#E5E5E3] overflow-hidden flex flex-col sm:flex-row"
                >
                  <div className="w-full sm:w-44 h-44 sm:h-auto bg-[#F2F0EC] shrink-0">
                    <img
                      src={product.imageUrl || getDefaultCoverByCategory(product.category)}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getDefaultCoverByCategory(product.category);
                      }}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] truncate">
                      {product.subcategory} · {product.province}
                    </p>
                    <h4 className="font-display text-base font-bold text-[#141413] line-clamp-2 mt-1 mb-1">
                      {product.title}
                    </h4>
                    <p className="text-xs text-[#737373] mb-3">Por {product.vendor}</p>

                    <div className="bg-[#FAFAF8] rounded-lg p-3 mb-4 border border-[#E5E5E3] text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-[#525252]">Preço Final</span>
                        <span className="font-semibold text-[#141413] tabular-nums">
                          {formatCurrency(product.price)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-[#E5E5E3]">
                        <span className="font-semibold text-[#15803D]">Sua Comissão (20%)</span>
                        <span className="font-bold text-[#15803D] tabular-nums">
                          {formatCurrency(affiliateCommission)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#737373]">
                        <span>Vendedor (70%)</span>
                        <span className="tabular-nums">{formatCurrency(creatorCommission)}</span>
                      </div>
                    </div>

                    <div className="mt-auto flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(product.id)}
                        className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                          copiedId === product.id
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-[#141413] text-white hover:bg-[#15803D]'
                        }`}
                      >
                        {copiedId === product.id ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" /> Link Copiado
                          </>
                        ) : (
                          <>
                            <LinkIcon className="h-4 w-4" /> Copiar Link de Afiliado
                          </>
                        )}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Recomendo este produto no Kwanza Market: ${product.title} — ${getAffiliateLink(product.id)}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3.5 rounded-lg bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#15803D] transition-colors shrink-0"
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <WithdrawalModal
        isOpen={isWithdrawalModalOpen}
        onClose={() => setIsWithdrawalModalOpen(false)}
        availableBalance={stats.pendingBalance}
        userRole="afiliado"
      />
    </div>
  );
}
