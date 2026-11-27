import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Building2, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../data';

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableBalance: number;
  userRole: 'vendedor' | 'afiliado';
}

type WithdrawalMethod = 'bank_transfer' | 'mcx_express' | 'paypay';

export function WithdrawalModal({
  isOpen,
  onClose,
  availableBalance,
  userRole,
}: WithdrawalModalProps) {
  const [amount, setAmount] = useState<string>('');
  const [method, setMethod] = useState<WithdrawalMethod>('bank_transfer');
  const [accountDetails, setAccountDetails] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const numAmount = Number(amount);
  const isValidAmount = numAmount > 0 && numAmount <= availableBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidAmount) {
      setError('Por favor, insira um valor válido dentro do seu saldo disponível.');
      return;
    }

    if (!accountDetails.trim()) {
      setError('Por favor, preencha os dados da conta para recebimento.');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);

      setTimeout(() => {
        setIsSuccess(false);
        setAmount('');
        setAccountDetails('');
        onClose();
      }, 2400);
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#141413]/55 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 12 }}
          className="relative w-full max-w-md bg-white rounded-xl border border-[#E5E5E3] shadow-2xl overflow-hidden"
        >
          {isSuccess ? (
            <div className="p-8 text-center">
              <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#141413] mb-2">
                Saque Solicitado
              </h3>
              <p className="text-sm text-[#525252] mb-5">
                O seu pedido de saque de{' '}
                <span className="font-bold text-[#141413] tabular-nums">
                  {formatCurrency(numAmount)}
                </span>{' '}
                foi registado com sucesso.
              </p>
              <div className="bg-[#FAFAF8] border border-[#E5E5E3] rounded-lg p-3.5 text-xs text-[#525252]">
                Transferência via{' '}
                {method === 'bank_transfer'
                  ? 'Transferência Bancária (IBAN)'
                  : method === 'mcx_express'
                  ? 'MCX Express'
                  : 'PayPay Africa'}{' '}
                num prazo de 1 a 3 dias úteis.
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E5E3] bg-[#FAFAF8]">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#141413]">
                    Solicitar Saque
                  </h3>
                  <p className="text-xs text-[#525252] mt-0.5">
                    Retire os seus ganhos disponíveis
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg border border-[#E5E5E3] bg-white flex items-center justify-center text-[#525252] hover:text-[#141413] transition-colors"
                  aria-label="Fechar janela de saque"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-6 py-4 bg-[#FAFAF8] border-b border-[#E5E5E3] flex justify-between items-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                  Saldo Disponível
                </span>
                <span className="font-display text-xl font-bold text-[#15803D] tabular-nums">
                  {formatCurrency(availableBalance)}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                    Valor a Sacar (AOA)
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    max={availableBalance}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] font-semibold text-[#141413] tabular-nums"
                    placeholder="0,00"
                  />
                  <div className="flex justify-between mt-1.5 text-xs">
                    <span className="text-[#737373] tabular-nums">Mínimo: {formatCurrency(1000)}</span>
                    <button
                      type="button"
                      onClick={() => setAmount(availableBalance.toString())}
                      className="font-semibold text-[#15803D] hover:underline"
                    >
                      Sacar tudo
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-2">
                    Método de Recebimento
                  </label>
                  <div className="space-y-2">
                    <label
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        method === 'bank_transfer'
                          ? 'border-[#141413] bg-[#FAFAF8]'
                          : 'border-[#E5E5E3] hover:border-[#A3A3A3]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="withdrawal_method"
                        value="bank_transfer"
                        checked={method === 'bank_transfer'}
                        onChange={() => setMethod('bank_transfer')}
                        className="sr-only"
                      />
                      <Building2 className="h-4 w-4 mr-2.5 text-[#141413]" />
                      <span className="text-sm font-medium text-[#141413]">
                        Transferência Bancária (IBAN)
                      </span>
                    </label>

                    <label
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        method === 'mcx_express'
                          ? 'border-[#141413] bg-[#FAFAF8]'
                          : 'border-[#E5E5E3] hover:border-[#A3A3A3]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="withdrawal_method"
                        value="mcx_express"
                        checked={method === 'mcx_express'}
                        onChange={() => setMethod('mcx_express')}
                        className="sr-only"
                      />
                      <Smartphone className="h-4 w-4 mr-2.5 text-[#141413]" />
                      <span className="text-sm font-medium text-[#141413]">MCX Express</span>
                    </label>

                    <label
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        method === 'paypay'
                          ? 'border-[#141413] bg-[#FAFAF8]'
                          : 'border-[#E5E5E3] hover:border-[#A3A3A3]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="withdrawal_method"
                        value="paypay"
                        checked={method === 'paypay'}
                        onChange={() => setMethod('paypay')}
                        className="sr-only"
                      />
                      <Smartphone className="h-4 w-4 mr-2.5 text-[#141413]" />
                      <span className="text-sm font-medium text-[#141413]">PayPay Africa</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                    {method === 'bank_transfer' ? 'IBAN da Conta' : 'Número de Telefone'}
                  </label>
                  <input
                    type="text"
                    required
                    value={accountDetails}
                    onChange={(e) => setAccountDetails(e.target.value)}
                    className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] tabular-nums"
                    placeholder={
                      method === 'bank_transfer'
                        ? 'AO06.0000.0000.0000.0000.0000.0'
                        : 'Ex: 923 000 000'
                    }
                  />
                  {method === 'bank_transfer' && (
                    <p className="text-xs text-[#737373] mt-1.5">
                      O IBAN deve pertencer ao titular da conta ({userRole}).
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isProcessing || !amount || !accountDetails}
                  className="w-full bg-[#141413] text-white text-sm font-semibold py-3 rounded-lg hover:bg-[#C2410C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? 'A processar...' : 'Confirmar Saque'}
                </button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
