import React from 'react';
import { ArrowRight } from 'lucide-react';
import { AuthMode } from './AuthModal';

interface RolesSectionProps {
  onRoleClick: (mode: AuthMode) => void;
}

const ROLES: {
  index: string;
  title: string;
  description: string;
  cta: string;
  mode: AuthMode;
  featured?: boolean;
}[] = [
  {
    index: '01 · Compradores',
    title: 'Compre em qualquer província com segurança',
    description:
      'Encontre tecnologia, produtos do campo, moda, cosmética e ficheiros digitais com entrega automática após confirmação do pagamento em Kz.',
    cta: 'Criar conta de Comprador',
    mode: 'register_aluno',
  },
  {
    index: '02 · Lojas & Produtores',
    title: 'Publique o seu catálogo no Kwanza Market',
    description:
      'Cadastre produtos com fotografias, subcategorias, stock, localização por província ou ficheiros digitais para venda nacional.',
    cta: 'Abrir Loja / Vender',
    mode: 'register_vendedor',
    featured: true,
  },
  {
    index: '03 · Programa de Afiliados',
    title: 'Ganhe 20% por cada venda recomendada',
    description:
      'Divulgue artigos físicos ou produtos digitais através do seu link exclusivo e acompanhe comissões em tempo real.',
    cta: 'Tornar-se Afiliado',
    mode: 'register_afiliado',
  },
];

export function RolesSection({ onRoleClick }: RolesSectionProps) {
  return (
    <section className="py-12 bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#15803D] mb-1.5">
              Ecossistema Kwanza Market
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Participe como comprador, vendedor ou afiliado
            </h2>
          </div>
          <p className="text-sm text-gray-600 max-w-md">
            Contas simples e dedicadas para produtores locais, lojistas, criadores digitais e afiliados em toda Angola.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ROLES.map((role) => (
            <div
              key={role.mode}
              className={`p-6 rounded-2xl border flex flex-col justify-between transition-colors ${
                role.featured
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#F4F7F5] text-gray-900 border-gray-200'
              }`}
            >
              <div>
                <p
                  className={`text-[11px] font-bold uppercase tracking-widest mb-2.5 ${
                    role.featured ? 'text-[#FACC15]' : 'text-[#15803D]'
                  }`}
                >
                  {role.index}
                </p>
                <h3 className="font-display text-xl font-bold leading-snug mb-2.5">
                  {role.title}
                </h3>
                <p
                  className={`text-sm leading-relaxed mb-6 ${
                    role.featured ? 'text-emerald-50' : 'text-gray-600'
                  }`}
                >
                  {role.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onRoleClick(role.mode)}
                className={`w-full inline-flex items-center justify-between px-4 py-3 rounded-full text-sm font-bold transition-colors ${
                  role.featured
                    ? 'bg-[#FACC15] text-gray-900 hover:bg-[#EAB308]'
                    : 'bg-white text-gray-900 border border-gray-300 hover:border-[#15803D]'
                }`}
              >
                <span>{role.cta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
