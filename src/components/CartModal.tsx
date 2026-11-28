import React from 'react';
import { X, Trash2, Plus, Minus, ShoppingCart, ArrowRight } from 'lucide-react';
import { CartItem } from '../types';
import {
  formatCurrency,
  formatUnitLabel,
  getSuggestedUnitForProduct,
} from '../data';
import { getDefaultCoverByCategory } from '../assets/media';
import { motion, AnimatePresence } from 'motion/react';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
}

export function CartModal({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartModalProps) {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-xs z-50"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed inset-y-0 right-0 max-w-md w-full bg-white shadow-2xl z-50 flex flex-col border-l border-gray-200"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200 bg-[#F4F7F5]">
              <div>
                <h2 className="font-display text-lg font-bold text-gray-900">
                  Carrinho de Compras
                </h2>
                <p className="text-xs text-gray-600 tabular-nums">
                  {totalUnits} {totalUnits === 1 ? 'artigo selecionado' : 'artigos selecionados'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors"
                aria-label="Fechar carrinho"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-[#15803D] mb-4">
                    <ShoppingCart className="h-6 w-6" />
                  </div>
                  <p className="font-display text-base font-bold text-gray-900">
                    O seu carrinho está vazio
                  </p>
                  <p className="text-sm text-gray-500 mt-1 max-w-xs">
                    Explore o Kwanza Market para adicionar produtos ou ficheiros digitais.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-6 py-2.5 rounded-full bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors"
                  >
                    Continuar a comprar
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {items.map((item) => (
                    <li key={item.id} className="py-5 first:pt-0 flex gap-4">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
                        <img
                          src={item.imageUrl || getDefaultCoverByCategory(item.category)}
                          alt={item.title}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getDefaultCoverByCategory(item.category);
                          }}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      <div className="flex flex-1 flex-col min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-display text-sm font-bold text-gray-900 line-clamp-2 leading-snug">
                            {item.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="text-gray-400 hover:text-red-600 p-1 transition-colors shrink-0"
                            aria-label={`Remover ${item.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <p className="text-[11px] uppercase tracking-wider text-gray-500 mt-1">
                          {item.vendor}
                        </p>

                        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-gray-200 rounded-full bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, Math.max(1, item.quantity - 1))}
                              className="p-1.5 text-gray-500 hover:text-gray-900"
                              aria-label="Diminuir quantidade"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-gray-900 tabular-nums">
                              {item.quantity}
                              {item.category !== 'produtos_digitais'
                                ? ` ${formatUnitLabel(
                                    item.stockUnit ||
                                      getSuggestedUnitForProduct(
                                        item.category,
                                        item.subcategory
                                      ),
                                    item.quantity
                                  )}`
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                              className="p-1.5 text-gray-500 hover:text-gray-900"
                              aria-label="Aumentar quantidade"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>

                          <p className="text-sm font-extrabold text-[#15803D] tabular-nums">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-gray-200 px-6 py-5 bg-[#F4F7F5] space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                    <span>Total a pagar</span>
                    <span className="tabular-nums text-[#15803D]">{formatCurrency(total)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCheckout}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#15803D] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#166534] transition-colors"
                >
                  <span>Finalizar Compra</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
