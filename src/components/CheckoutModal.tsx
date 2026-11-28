import React, { useState } from 'react';
import {
  X,
  CreditCard,
  Building2,
  Smartphone,
  CheckCircle2,
  Hash,
  QrCode,
  Upload,
  AlertCircle,
  Lock,
  Download,
  MapPin,
} from 'lucide-react';
import { CartItem, GeoLocation, PaymentMethod } from '../types';
import { ANGOLA_PROVINCE_COORDS, formatCurrency, formatFileSize, triggerDigitalDownload } from '../data';
import { motion, AnimatePresence } from 'motion/react';
import { LocationPicker } from './LocationPicker';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  total: number;
  items: CartItem[];
  onPlaceOrder: (params: {
    paymentMethod: PaymentMethod;
    deliveryLocation: GeoLocation;
  }) => Promise<{ ok: boolean; orderCode?: string; error?: string }>;
  onSuccess: () => void;
  buyerLocation?: GeoLocation;
  onUpdateBuyerLocation?: (location: GeoLocation) => void;
}

const METHODS: {
  id: PaymentMethod;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'express', label: 'MCX Express', sub: 'Notificação no telemóvel', icon: Smartphone },
  { id: 'referencia', label: 'Referência', sub: 'ATM ou Homebanking', icon: Hash },
  { id: 'transferencia', label: 'Transf. Bancária', sub: 'IBAN Angolano (BAI)', icon: Building2 },
  { id: 'paypay', label: 'PayPay Africa', sub: 'Carteira digital', icon: QrCode },
  { id: 'visa', label: 'Cartão VISA', sub: 'Débito ou Crédito', icon: CreditCard },
];

export function CheckoutModal({
  isOpen,
  onClose,
  total,
  items,
  onPlaceOrder,
  onSuccess,
  buyerLocation,
  onUpdateBuyerLocation,
}: CheckoutModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('express');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<string | null>(null);
  const [deliveredItems, setDeliveredItems] = useState<CartItem[]>([]);
  const [showDeliveryMap, setShowDeliveryMap] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState<GeoLocation>(
    buyerLocation || {
      lat: ANGOLA_PROVINCE_COORDS.Luanda.lat,
      lng: ANGOLA_PROVINCE_COORDS.Luanda.lng,
      address: 'Luanda, Angola',
      province: 'Luanda',
      municipality: 'Luanda',
    }
  );

  const hasPhysicalItems = items.some((item) => item.category !== 'produtos_digitais');
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const digitalDeliveries = deliveredItems.filter(
    (item) => item.category === 'produtos_digitais'
  );

  const handleCheckout = async () => {
    setCheckoutError(null);
    setIsProcessing(true);
    const snapshot = [...items];
    try {
      const result = await onPlaceOrder({
        paymentMethod,
        deliveryLocation,
      });
      if (!result.ok) {
        setCheckoutError(
          result.error || 'Não foi possível concluir o pagamento no Supabase.'
        );
        return;
      }
      setDeliveredItems(snapshot);
      setConfirmedOrderId(
        result.orderCode || `KM-${Math.floor(1000 + Math.random() * 9000)}`
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinishOrder = () => {
    setConfirmedOrderId(null);
    setDeliveredItems([]);
    setCheckoutError(null);
    onSuccess();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-gray-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.97, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0 }}
            className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {confirmedOrderId ? (
              <div className="p-8 sm:p-10 overflow-y-auto flex flex-col items-center text-center">
                <motion.div
                  initial={{ scale: 0.85 }}
                  animate={{ scale: 1 }}
                  className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-4"
                >
                  <CheckCircle2 className="h-8 w-8 text-[#15803D]" />
                </motion.div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#15803D] mb-1">
                  Pedido #{confirmedOrderId} Confirmado
                </p>
                <h2 className="font-display text-2xl font-bold text-gray-900 mb-2">
                  Pagamento concluído com sucesso
                </h2>
                <p className="text-sm text-gray-600 max-w-md mb-6">
                  {digitalDeliveries.length > 0
                    ? 'Os seus produtos digitais foram desbloqueados automaticamente para transferência imediata.'
                    : 'A sua encomenda foi registada e o vendedor já recebeu a confirmação para envio.'}
                </p>

                {digitalDeliveries.length > 0 && (
                  <div className="w-full text-left bg-[#F4F7F5] border border-gray-200 rounded-2xl p-5 mb-6 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#15803D]">
                      Entrega Digital Automática Disponível
                    </p>
                    <div className="divide-y divide-gray-200">
                      {digitalDeliveries.map((item) => (
                        <div
                          key={item.id}
                          className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-gray-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-gray-500">
                              {item.subcategory}
                              {item.digitalFile?.name
                                ? ` · ${item.digitalFile.name} (${formatFileSize(item.digitalFile.size)})`
                                : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => triggerDigitalDownload(item)}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors shrink-0"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Descarregar Agora
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="w-full bg-[#F4F7F5] border border-gray-200 rounded-xl px-5 py-3.5 text-sm flex justify-between items-center mb-6">
                  <span className="text-gray-600">Total liquidado</span>
                  <span className="font-extrabold text-[#15803D] tabular-nums">
                    {formatCurrency(total)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleFinishOrder}
                  className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] transition-colors"
                >
                  Concluir e Continuar
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200 bg-[#F4F7F5]">
                  <div>
                    <h2 className="font-display text-xl font-bold text-gray-900">
                      Finalizar Compra
                    </h2>
                    <p className="text-xs text-gray-600 mt-0.5 tabular-nums">
                      {itemCount} artigo(s) no pedido
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors"
                    aria-label="Fechar checkout"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 space-y-6">
                  <div className="bg-[#F4F7F5] border border-gray-200 rounded-xl px-5 py-4 flex justify-between items-center">
                    <span className="text-sm font-semibold text-gray-600">Total a pagar</span>
                    <span className="font-display text-2xl font-extrabold text-[#15803D] tabular-nums">
                      {formatCurrency(total)}
                    </span>
                  </div>

                  {hasPhysicalItems && (
                    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs">
                          <p className="font-bold uppercase tracking-wider text-gray-500">
                            Local de Entrega (Província, Município e Endereço)
                          </p>
                          <p className="text-sm font-semibold text-gray-900 mt-0.5 inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#15803D]" />
                            {[
                              deliveryLocation.address,
                              deliveryLocation.municipality,
                              deliveryLocation.province,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowDeliveryMap(!showDeliveryMap)}
                          className="text-xs font-bold text-[#15803D] hover:underline"
                        >
                          {showDeliveryMap ? 'Ocultar Endereço' : 'Alterar Endereço'}
                        </button>
                      </div>

                      {showDeliveryMap && (
                        <LocationPicker
                          value={deliveryLocation}
                          onChange={(next) => {
                            setDeliveryLocation(next);
                            if (onUpdateBuyerLocation) onUpdateBuyerLocation(next);
                          }}
                          label="Confirmar Província, Município e Endereço de Entrega"
                        />
                      )}
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">
                      Método de Pagamento
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {METHODS.map((item) => {
                        const Icon = item.icon;
                        const selected = paymentMethod === item.id;
                        return (
                          <label
                            key={item.id}
                            className={`flex items-center gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#15803D] bg-emerald-50/50'
                                : 'border-gray-200 hover:border-gray-400'
                            }`}
                          >
                            <input
                              type="radio"
                              name="payment"
                              value={item.id}
                              checked={selected}
                              onChange={() => setPaymentMethod(item.id)}
                              className="sr-only"
                            />
                            <div
                              className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                                selected
                                  ? 'bg-[#15803D] border-[#15803D] text-white'
                                  : 'bg-white border-gray-200 text-gray-500'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-gray-900">{item.label}</p>
                              <p className="text-xs text-gray-500 truncate">{item.sub}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    {paymentMethod === 'express' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <h4 className="font-display font-bold text-gray-900 mb-3">
                          Pagamento via Multicaixa Express
                        </h4>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                          Número de Telefone Associado
                        </label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-sm text-gray-500 font-medium">
                            +244
                          </span>
                          <input
                            type="tel"
                            placeholder="9XX XXX XXX"
                            className="block w-full pl-14 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D] tabular-nums"
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-3 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#15803D]" />
                          Receberá uma notificação no seu aplicativo Multicaixa Express para autorizar a transação.
                        </p>
                      </motion.div>
                    )}

                    {paymentMethod === 'referencia' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <h4 className="font-display font-bold text-gray-900 mb-3">
                          Pagamento por Referência Multicaixa
                        </h4>
                        <div className="bg-[#F4F7F5] p-4 rounded-xl border border-gray-200 space-y-2.5 text-sm">
                          <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                            <span className="text-gray-600">Entidade</span>
                            <span className="font-bold text-gray-900 tracking-widest tabular-nums">
                              00123
                            </span>
                          </div>
                          <div className="flex justify-between items-center border-b border-gray-200 pb-2">
                            <span className="text-gray-600">Referência</span>
                            <span className="font-bold text-gray-900 tracking-widest tabular-nums">
                              987 654 321
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-600">Montante</span>
                            <span className="font-bold text-[#15803D] tabular-nums">
                              {formatCurrency(total)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {paymentMethod === 'transferencia' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <h4 className="font-display font-bold text-gray-900 mb-3">
                          Transferência Bancária (IBAN)
                        </h4>
                        <div className="bg-[#F4F7F5] p-4 rounded-xl border border-gray-200 mb-4 space-y-2 text-sm">
                          <div>
                            <p className="text-xs text-gray-500">IBAN Kwanza Market</p>
                            <p className="font-mono font-bold text-gray-900 break-all">
                              AO06 0000 0000 0000 0000 0000 0
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Instituição Bancária</p>
                            <p className="font-medium text-gray-900">
                              Banco Angolano de Investimentos (BAI)
                            </p>
                          </div>
                        </div>

                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                          Comprovativo de Transferência
                        </label>
                        <div className="flex justify-center px-6 py-5 border border-dashed border-gray-300 rounded-xl hover:border-[#15803D] transition-colors cursor-pointer bg-[#F4F7F5]">
                          <div className="space-y-1 text-center">
                            <Upload className="mx-auto h-7 w-7 text-gray-400" />
                            <p className="text-xs font-bold text-[#15803D]">
                              Selecionar ficheiro (PDF, PNG ou JPG até 5MB)
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {paymentMethod === 'paypay' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <h4 className="font-display font-bold text-gray-900 mb-3">
                          Pagamento via PayPay Africa
                        </h4>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                          Número PayPay
                        </label>
                        <input
                          type="tel"
                          placeholder="9XX XXX XXX"
                          className="block w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D] tabular-nums"
                        />
                        <p className="text-xs text-gray-500 mt-3 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#15803D]" />
                          Confirme a solicitação diretamente na sua carteira PayPay Africa.
                        </p>
                      </motion.div>
                    )}

                    {paymentMethod === 'visa' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3.5">
                        <h4 className="font-display font-bold text-gray-900">
                          Cartão de Crédito / Débito VISA
                        </h4>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                            Número do Cartão
                          </label>
                          <input
                            type="text"
                            placeholder="0000 0000 0000 0000"
                            className="block w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D] tabular-nums"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                              Validade
                            </label>
                            <input
                              type="text"
                              placeholder="MM/AA"
                              className="block w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                              CVV
                            </label>
                            <input
                              type="text"
                              placeholder="123"
                              className="block w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D] tabular-nums"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                            Nome no Cartão
                          </label>
                          <input
                            type="text"
                            placeholder="Nome impresso no cartão"
                            className="block w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                          />
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-gray-200 bg-[#F4F7F5] space-y-3">
                  {checkoutError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{checkoutError}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-[#15803D] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
                  >
                    <Lock className="h-4 w-4" />
                    {isProcessing ? 'A registar no Supabase...' : `Confirmar Pagamento · ${formatCurrency(total)}`}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
