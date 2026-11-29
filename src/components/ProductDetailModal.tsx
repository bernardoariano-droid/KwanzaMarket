import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Plus,
  Minus,
  ShoppingCart,
  MapPin,
  Package,
  FileDown,
  Star,
  ShieldCheck,
  Phone,
  MessageCircle,
  Store,
} from 'lucide-react';
import { Product, UserRegistration } from '../types';
import {
  formatCurrency,
  formatFileSize,
  formatStockWithUnit,
  formatTelHref,
  formatUnitLabel,
  formatWhatsAppHref,
  getCategoryById,
  getSuggestedUnitForProduct,
} from '../data';
import { getDefaultCoverByCategory } from '../assets/media';

interface ProductDetailModalProps {
  product: Product | null;
  vendorRegistration?: UserRegistration;
  onSelectVendorStore?: (vendorName: string) => void;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  vendorRegistration,
  onSelectVendorStore,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setActiveImageIdx(0);
    setImgFailed(false);
  }, [product?.id]);

  if (!product) return null;

  const categoryDef = getCategoryById(product.category);
  const isDigital = product.category === 'produtos_digitais';
  const isOutOfStock = !isDigital && product.stock <= 0;
  const maxQty = isDigital ? 99 : Math.max(1, product.stock);
  const resolvedUnit =
    product.stockUnit ||
    getSuggestedUnitForProduct(product.category, product.subcategory);

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : [product.imageUrl || getDefaultCoverByCategory(product.category)];

  const activeSrc =
    !imgFailed && galleryImages[activeImageIdx]
      ? galleryImages[activeImageIdx]
      : getDefaultCoverByCategory(product.category);

  const vendorTelHref = formatTelHref(vendorRegistration?.phone);
  const vendorWhatsAppHref = formatWhatsAppHref(
    vendorRegistration?.whatsapp || vendorRegistration?.phone,
    `Olá ${product.vendor}, tenho interesse no produto "${product.title}" no Kwanza Market.`
  );

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-gray-900/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          className="relative w-full max-w-4xl bg-white rounded-2xl border border-gray-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/95 border border-gray-200 flex items-center justify-center text-gray-800 hover:bg-[#15803D] hover:text-white transition-colors"
            aria-label="Fechar detalhes"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-12 overflow-y-auto">
            {/* Left Gallery Column */}
            <div className="md:col-span-6 bg-[#F4F7F5] p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-gray-200">
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-white border border-gray-200">
                  <img
                    src={activeSrc}
                    alt={product.title}
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {galleryImages.length > 1 && (
                  <div className="grid grid-cols-4 gap-2.5 mt-3">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setImgFailed(false);
                          setActiveImageIdx(idx);
                        }}
                        className={`aspect-[4/3] rounded-lg overflow-hidden border transition-all ${
                          activeImageIdx === idx
                            ? 'border-[#15803D] ring-2 ring-[#15803D]/30'
                            : 'border-gray-200 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={src}
                          alt={`${product.title} — foto ${idx + 1}`}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 pt-5 border-t border-gray-200 space-y-2.5 text-xs text-gray-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>
                    Localização:{' '}
                    <strong className="text-gray-900">
                      {product.municipality
                        ? `${product.municipality}, ${product.province}`
                        : product.province}
                    </strong>
                  </span>
                </div>

                {isDigital ? (
                  <div className="flex items-start gap-2.5">
                    <FileDown className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>
                      Download e acesso ao vídeo liberados na sua Área do Comprador após autorização do vendedor
                      {product.digitalFile
                        ? ` (${product.digitalFile.name} · ${formatFileSize(product.digitalFile.size)})`
                        : ''}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <Package className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>
                      Stock disponível:{' '}
                      <strong className="text-gray-900 tabular-nums">
                        {formatStockWithUnit(product.stock, resolvedUnit, product.category)}
                      </strong>
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#15803D] shrink-0 mt-0.5" />
                  <span>
                    Pagamento em Kwanzas
                    {product.paymentInfo?.ibans?.length || product.paymentInfo?.expressNumber
                      ? ` (${[
                          product.paymentInfo?.ibans?.length
                            ? `${product.paymentInfo.ibans.length} IBAN do vendedor`
                            : '',
                          product.paymentInfo?.expressNumber ? 'MCX Express do vendedor' : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')})`
                      : ' (MCX Express, Referência, IBAN, PayPay)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Contiguous Purchase Module */}
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col">
              <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                {categoryDef.label} · {product.subcategory}
              </p>

              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">
                {product.title}
              </h2>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-gray-500">
                <span>
                  Vendido por <span className="text-gray-900 font-semibold">{product.vendor}</span>
                </span>
                {onSelectVendorStore && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectVendorStore(product.vendor);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] hover:underline"
                  >
                    <Store className="h-3 w-3" />
                    Ver loja
                  </button>
                )}
              </div>

              {(vendorTelHref || vendorWhatsAppHref) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {vendorTelHref && (
                    <a
                      href={vendorTelHref}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-300 bg-white text-xs font-bold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#15803D]" />
                      Ligar ao Vendedor
                    </a>
                  )}
                  {vendorWhatsAppHref && (
                    <a
                      href={vendorWhatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#15803D] hover:bg-emerald-100 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Falar no WhatsApp
                    </a>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-extrabold text-[#15803D] tabular-nums">
                  {formatCurrency(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-gray-400 line-through tabular-nums">
                    {formatCurrency(product.originalPrice)}
                  </span>
                )}
                {product.reviews > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 tabular-nums ml-auto">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {(Number(product.rating) || 0).toFixed(1)} ({product.reviews})
                  </span>
                )}
              </div>

              <div
                className={`mt-3 flex items-center gap-2 text-xs font-semibold ${
                  isOutOfStock ? 'text-red-600' : 'text-[#15803D]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOutOfStock ? 'bg-red-600' : 'bg-[#15803D]'
                  }`}
                />
                {isDigital
                  ? 'Disponível para download/vídeo após autorização do vendedor'
                  : isOutOfStock
                  ? 'Temporariamente esgotado'
                  : `${formatStockWithUnit(product.stock, resolvedUnit, product.category)} em stock`}
              </div>

              <p className="mt-5 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>

              <div className="mt-auto pt-8 space-y-4">
                {!isOutOfStock && (
                  <div className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Quantidade{!isDigital ? ` (${formatUnitLabel(resolvedUnit, quantity)})` : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-800 hover:bg-gray-100"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-sm font-bold tabular-nums min-w-[20px] text-center">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                        className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-800 hover:bg-gray-100"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => {
                      onAddToCart(product, quantity);
                      onClose();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-[#15803D] bg-white text-[#15803D] text-sm font-bold hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {isOutOfStock ? 'Esgotado' : 'Adicionar'}
                  </button>
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => {
                      onBuyNow(product, quantity);
                      onClose();
                    }}
                    className="w-full inline-flex items-center justify-center px-5 py-3.5 rounded-full bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Comprar Agora
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
