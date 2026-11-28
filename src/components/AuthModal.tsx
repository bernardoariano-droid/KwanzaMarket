import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Store,
  CheckCircle2,
  Share2,
  Phone,
  MessageCircle,
  ShieldCheck,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GeoLocation, ProductCategory, User } from '../types';
import {
  ADMIN_EMAIL,
  ANGOLA_PROVINCE_COORDS,
  MARKETPLACE_CATEGORIES,
} from '../data';
import { LocationPicker } from './LocationPicker';
import {
  signInWithSupabase,
  signUpWithSupabase,
} from '../services/marketplaceDb';

export type AuthMode =
  | 'login_aluno'
  | 'login_vendedor'
  | 'login_afiliado'
  | 'login_admin'
  | 'register_aluno'
  | 'register_vendedor'
  | 'register_afiliado';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  onLoginSuccess: (user: User) => Promise<void> | void;
}

const DEFAULT_LOCATION: GeoLocation = {
  lat: ANGOLA_PROVINCE_COORDS.Luanda.lat,
  lng: ANGOLA_PROVINCE_COORDS.Luanda.lng,
  address: 'Luanda, Angola',
  province: 'Luanda',
  municipality: 'Luanda',
};

export function AuthModal({
  isOpen,
  onClose,
  initialMode = 'login_aluno',
  onLoginSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [adminCreateMode, setAdminCreateMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sameWhatsappAsPhone, setSameWhatsappAsPhone] = useState(true);
  const [vendorName, setVendorName] = useState('');
  const [categoryFocus, setCategoryFocus] =
    useState<ProductCategory>('tecnologia');
  const [socialUrl, setSocialUrl] = useState('');
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_LOCATION);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setAdminCreateMode(false);
      setErrorMessage(null);
      setSuccessMessage(null);
      setNeedsEmailConfirm(false);
      setIsPendingApproval(false);
      setName('');
      setEmail(initialMode === 'login_admin' ? ADMIN_EMAIL : '');
      setPassword('');
      setPhone('');
      setWhatsapp('');
      setSameWhatsappAsPhone(true);
      setVendorName('');
      setCategoryFocus('tecnologia');
      setSocialUrl('');
      setLocation(DEFAULT_LOCATION);
    }
  }, [isOpen, initialMode]);

  const isRegistering =
    mode.startsWith('register') || (mode === 'login_admin' && adminCreateMode);
  const isLogin = !isRegistering;

  const completeLogin = async (
    user: User,
    pendingNotice: boolean,
    subtitle: string
  ) => {
    setIsSubmitting(false);
    setIsPendingApproval(pendingNotice);
    setSuccessMessage(subtitle);
    await onLoginSuccess(user);
    setTimeout(() => {
      onClose();
    }, 900);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      if (isLogin) {
        const res = await signInWithSupabase(normalizedEmail, password);
        if (!res.ok || !res.user) {
          setErrorMessage(res.error || 'Não foi possível entrar na conta.');
          setIsSubmitting(false);
          return;
        }

        const roleMsg =
          res.user.role === 'admin'
            ? 'A abrir o Painel Administrativo...'
            : res.user.role === 'vendedor'
            ? 'A redirecionar para o Painel do Vendedor...'
            : res.user.role === 'afiliado'
            ? 'A redirecionar para o Painel de Afiliado...'
            : 'A redirecionar para a sua área de compras...';

        await completeLogin(res.user, res.user.status === 'pending', roleMsg);
        return;
      }

      const roleFromMode: 'aluno' | 'vendedor' | 'afiliado' = mode.includes(
        'vendedor'
      )
        ? 'vendedor'
        : mode.includes('afiliado')
        ? 'afiliado'
        : 'aluno';

      const resolvedWhatsapp = (sameWhatsappAsPhone ? phone : whatsapp).trim() || phone.trim();

      const res = await signUpWithSupabase({
        name: name.trim() || (mode === 'login_admin' ? 'Bernardo Ariano' : 'Utilizador'),
        email: normalizedEmail,
        password,
        phone: phone.trim() || undefined,
        whatsapp: resolvedWhatsapp || undefined,
        role: roleFromMode,
        vendorName:
          roleFromMode === 'vendedor'
            ? vendorName.trim() || 'Minha Loja'
            : undefined,
        categoryFocus: roleFromMode === 'vendedor' ? categoryFocus : undefined,
        socialUrl:
          roleFromMode === 'afiliado'
            ? socialUrl.trim() || undefined
            : undefined,
        location,
      });

      if (!res.ok) {
        setErrorMessage(res.error || 'Erro ao criar conta no Supabase.');
        setIsSubmitting(false);
        return;
      }

      if (res.needsEmailConfirmation || !res.user) {
        setIsSubmitting(false);
        setNeedsEmailConfirm(true);
        setIsPendingApproval(normalizedEmail !== ADMIN_EMAIL);
        setSuccessMessage(
          'Conta criada no Supabase! Verifique a sua caixa de entrada para confirmar o email antes de iniciar sessão (ou desative "Confirm email" em Authentication > Providers > Email no Supabase).'
        );
        return;
      }

      const isAdminAccount = res.user.role === 'admin';
      await completeLogin(
        res.user,
        res.user.status === 'pending' && !isAdminAccount,
        isAdminAccount
          ? 'Conta de Administrador configurada! A abrir o Painel Administrativo...'
          : 'Cadastro enviado! Aguardando autorização no Painel Administrativo.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Erro inesperado de ligação.'
      );
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    if (mode === 'login_admin') {
      return adminCreateMode
        ? 'Ativar Conta de Administrador'
        : 'Acesso ao Painel Administrativo';
    }
    if (isRegistering) {
      switch (mode) {
        case 'register_aluno':
          return 'Cadastro de Comprador';
        case 'register_vendedor':
          return 'Abrir Loja no Kwanza Market';
        case 'register_afiliado':
          return 'Cadastro de Afiliado';
      }
    } else {
      switch (mode) {
        case 'login_aluno':
          return 'Entrar como Comprador';
        case 'login_vendedor':
          return 'Entrar como Vendedor';
        case 'login_afiliado':
          return 'Entrar como Afiliado';
      }
    }
  };

  const getSubtitle = () => {
    if (mode === 'login_admin') {
      return adminCreateMode
        ? 'Registe a palavra-passe do administrador no Supabase Auth pela primeira vez.'
        : 'Autorize ou rejeite cadastros e verifique localizações no mapa.';
    }
    if (isRegistering) {
      switch (mode) {
        case 'register_aluno':
          return 'Indique a sua província, município e endereço para receber entregas em Angola.';
        case 'register_vendedor':
          return 'Cadastre a sua loja e localização. Novos cadastros são autorizados pelo Admin.';
        case 'register_afiliado':
          return 'Recomende produtos e receba 20% de comissão por venda.';
      }
    }
    switch (mode) {
      case 'login_aluno':
        return 'Entre para aceder às suas compras e localização de entrega.';
      case 'login_vendedor':
        return 'Entre para gerir stock, pedidos, localização e novos produtos.';
      case 'login_afiliado':
        return 'Entre para copiar links e acompanhar comissões.';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-gray-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.97, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]"
          >
            {successMessage ? (
              <div className="p-8 sm:p-10 flex flex-col items-center justify-center text-center">
                <div
                  className={`w-14 h-14 rounded-full border flex items-center justify-center mb-5 ${
                    isPendingApproval || needsEmailConfirm
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  {isPendingApproval || needsEmailConfirm ? (
                    <Clock className="h-8 w-8 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-8 w-8 text-[#15803D]" />
                  )}
                </div>
                <h2 className="font-display text-xl font-bold text-gray-900 mb-2">
                  {needsEmailConfirm
                    ? 'Confirme o seu Email'
                    : isPendingApproval
                    ? 'Cadastro Submetido'
                    : 'Sessão Iniciada'}
                </h2>
                <p className="text-sm text-gray-600 max-w-sm leading-relaxed">
                  {successMessage}
                </p>
                {needsEmailConfirm && (
                  <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSuccessMessage(null);
                        setNeedsEmailConfirm(false);
                        setAdminCreateMode(false);
                        setMode(
                          mode === 'login_admin' ? 'login_admin' : 'login_aluno'
                        );
                      }}
                      className="px-5 py-2.5 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
                    >
                      Ir para Entrar
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2.5 rounded-full border border-gray-300 text-xs font-semibold text-gray-700"
                    >
                      Fechar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between px-6 py-5 border-b border-gray-200 bg-[#F4F7F5]">
                  <div>
                    <h2 className="font-display text-xl font-bold text-gray-900">
                      {getTitle()}
                    </h2>
                    <p className="text-xs text-gray-600 mt-1">{getSubtitle()}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors shrink-0"
                    aria-label="Fechar janela de autenticação"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto">
                  <div className="grid grid-cols-4 gap-1 mb-6 p-1 bg-gray-100 rounded-full">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setAdminCreateMode(false);
                        setMode(isRegistering ? 'register_aluno' : 'login_aluno');
                      }}
                      className={`py-2 text-[11px] sm:text-xs font-bold rounded-full transition-colors ${
                        mode.includes('aluno')
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Comprador
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setAdminCreateMode(false);
                        setMode(
                          isRegistering ? 'register_vendedor' : 'login_vendedor'
                        );
                      }}
                      className={`py-2 text-[11px] sm:text-xs font-bold rounded-full transition-colors ${
                        mode.includes('vendedor')
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Vendedor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setAdminCreateMode(false);
                        setMode(
                          isRegistering ? 'register_afiliado' : 'login_afiliado'
                        );
                      }}
                      className={`py-2 text-[11px] sm:text-xs font-bold rounded-full transition-colors ${
                        mode.includes('afiliado')
                          ? 'bg-[#15803D] text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Afiliado
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setMode('login_admin');
                        setEmail(ADMIN_EMAIL);
                      }}
                      className={`py-2 text-[11px] sm:text-xs font-bold rounded-full transition-colors ${
                        mode === 'login_admin'
                          ? 'bg-gray-900 text-[#FACC15] shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Admin
                    </button>
                  </div>

                  {mode === 'login_admin' && (
                    <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs text-emerald-950">
                        <p className="font-bold inline-flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                          Conta Administrativa ({ADMIN_EMAIL})
                        </p>
                        <p className="text-emerald-800 mt-0.5">
                          {adminCreateMode
                            ? 'Defina a palavra-passe para ativar o login do administrador.'
                            : 'Autenticação protegida por palavra-passe via Supabase Auth.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMessage(null);
                          setAdminCreateMode(!adminCreateMode);
                          if (!adminCreateMode) setName('Bernardo Ariano');
                        }}
                        className="px-3.5 py-2 rounded-full bg-white border border-emerald-300 text-[#15803D] text-xs font-bold hover:bg-emerald-100 shrink-0"
                      >
                        {adminCreateMode ? 'Já tenho conta' : '1.º Acesso Admin'}
                      </button>
                    </div>
                  )}

                  {errorMessage && (
                    <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    {isRegistering && mode !== 'login_admin' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                              Nome Completo
                            </label>
                            <div className="relative">
                              <UserIcon className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                                placeholder="O seu nome"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                              Telefone para Chamadas (+244)
                            </label>
                            <div className="relative">
                              <Phone className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="tel"
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                                placeholder="+244 9XX XXX XXX"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-emerald-200/80 bg-[#F4F7F5] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-gray-600 inline-flex items-center gap-1.5">
                              <MessageCircle className="h-3.5 w-3.5 text-[#15803D]" />
                              Número WhatsApp (+244)
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={sameWhatsappAsPhone}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setSameWhatsappAsPhone(checked);
                                  if (checked) setWhatsapp(phone);
                                }}
                                className="rounded border-gray-300 text-[#15803D] focus:ring-[#15803D]"
                              />
                              Mesmo número do telefone
                            </label>
                          </div>
                          <div className="relative">
                            <MessageCircle className="h-4 w-4 text-[#15803D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="tel"
                              required
                              disabled={sameWhatsappAsPhone}
                              value={sameWhatsappAsPhone ? phone : whatsapp}
                              onChange={(e) => setWhatsapp(e.target.value)}
                              className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-xl bg-white disabled:bg-gray-100 disabled:text-gray-600 focus:outline-none focus:border-[#15803D]"
                              placeholder="+244 9XX XXX XXX (WhatsApp)"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {mode === 'register_vendedor' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                            Nome da Loja / Marca
                          </label>
                          <div className="relative">
                            <Store className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              required
                              value={vendorName}
                              onChange={(e) => setVendorName(e.target.value)}
                              className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                              placeholder="Ex: Loja Maianga"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                            Categoria Principal
                          </label>
                          <select
                            value={categoryFocus}
                            onChange={(e) =>
                              setCategoryFocus(e.target.value as ProductCategory)
                            }
                            className="block w-full px-3 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:border-[#15803D]"
                          >
                            {MARKETPLACE_CATEGORIES.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.shortLabel}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}

                    {mode === 'register_afiliado' && (
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                          Principal Rede Social
                        </label>
                        <div className="relative">
                          <Share2 className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="url"
                            required
                            value={socialUrl}
                            onChange={(e) => setSocialUrl(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                            placeholder="https://instagram.com/seu_perfil"
                          />
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                          Email
                        </label>
                        <div className="relative">
                          <Mail className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                            placeholder="seu@email.com"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                          Palavra-passe
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="block w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-[#15803D]"
                            placeholder="Mínimo 6 caracteres"
                          />
                        </div>
                      </div>
                    </div>

                    {isRegistering && mode !== 'login_admin' && (
                      <LocationPicker
                        value={location}
                        onChange={setLocation}
                        label={
                          mode === 'register_vendedor'
                            ? 'Localização da Loja (Província, Município e Endereço)'
                            : 'Sua Localização (Província, Município e Endereço)'
                        }
                      />
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full rounded-full bg-[#15803D] px-6 py-3 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-70 transition-colors mt-2"
                    >
                      {isSubmitting
                        ? 'A autenticar no Supabase...'
                        : isLogin
                        ? 'Entrar na Conta'
                        : mode === 'login_admin'
                        ? 'Criar Conta de Administrador'
                        : 'Submeter Cadastro para Autorização'}
                    </button>
                  </form>

                  {mode !== 'login_admin' && (
                    <div className="mt-5 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
                      {isLogin ? (
                        <p>
                          Ainda não tem conta?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMessage(null);
                              setMode(
                                mode.replace('login', 'register') as AuthMode
                              );
                            }}
                            className="font-bold text-[#15803D] hover:underline"
                          >
                            Criar conta
                          </button>
                        </p>
                      ) : (
                        <p>
                          Já tem uma conta registada?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setErrorMessage(null);
                              setMode(
                                mode.replace('register', 'login') as AuthMode
                              );
                            }}
                            className="font-bold text-[#15803D] hover:underline"
                          >
                            Entrar
                          </button>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
