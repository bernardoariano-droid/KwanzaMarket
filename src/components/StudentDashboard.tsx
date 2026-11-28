import React, { useState } from 'react';
import { BookOpen, Download, Package, PlayCircle, ArrowRight, MapPin, Clock, CheckCircle2, Phone, MessageCircle } from 'lucide-react';
import { GeoLocation, Product, RegistrationStatus } from '../types';
import {
  ANGOLA_PROVINCE_COORDS,
  formatFileSize,
  formatTelHref,
  formatWhatsAppHref,
  triggerDigitalDownload,
} from '../data';
import { ProductCard } from './ProductCard';
import { getDefaultCoverByCategory } from '../assets/media';
import { LocationPicker } from './LocationPicker';

interface StudentDashboardProps {
  userName: string;
  phone?: string;
  whatsapp?: string;
  purchasedItems: Product[];
  availableProducts: Product[];
  onExplore: () => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  registrationStatus?: RegistrationStatus;
  location?: GeoLocation;
  onUpdateLocation?: (location: GeoLocation) => void;
}

export function StudentDashboard({
  userName,
  phone,
  whatsapp,
  purchasedItems,
  availableProducts,
  onExplore,
  onAddToCart,
  onSelectProduct,
  registrationStatus = 'approved',
  location,
  onUpdateLocation,
}: StudentDashboardProps) {
  const telHref = formatTelHref(phone);
  const waHref = formatWhatsAppHref(
    whatsapp || phone,
    `Olá ${userName}, contacto sobre entregas no Kwanza Market.`
  );
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [buyerLocation, setBuyerLocation] = useState<GeoLocation>(
    location || {
      lat: ANGOLA_PROVINCE_COORDS.Luanda.lat,
      lng: ANGOLA_PROVINCE_COORDS.Luanda.lng,
      address: 'Luanda, Angola',
      province: 'Luanda',
      municipality: 'Luanda',
    }
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const digitalItems = purchasedItems.filter(
    (item) => item.category === 'produtos_digitais'
  );
  const physicalItems = purchasedItems.filter(
    (item) => item.category !== 'produtos_digitais'
  );

  const purchasedIds = new Set(purchasedItems.map((item) => item.id));
  const recommendedProducts = availableProducts
    .filter((item) => !purchasedIds.has(item.id))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="pb-8 border-b border-[#E5E5E3] mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#15803D] mb-1.5">
            Área do Comprador
          </p>
          <h2 className="font-display text-3xl font-bold text-[#141413] tracking-tight">
            Compras & Entregas Digitais
          </h2>
          <p className="text-sm text-[#525252] mt-1">
            Bem-vindo, <span className="font-semibold text-[#141413]">{userName}</span>. Aceda aos seus ficheiros digitais e configure o seu endereço de entrega por província e município.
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

        {onUpdateLocation && (
          <button
            type="button"
            onClick={() => {
              setIsEditingLocation(!isEditingLocation);
              setSavedNotice(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-gray-300 text-xs font-bold text-gray-800 hover:border-[#15803D] transition-colors shrink-0"
          >
            <MapPin className="h-4 w-4 text-[#15803D]" />
            {isEditingLocation ? 'Fechar Endereço' : 'Minha Localização de Entrega'}
          </button>
        )}
      </div>

      {registrationStatus === 'pending' && (
        <div className="mb-8 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs">
          <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Cadastro pendente de autorização administrativa</p>
            <p className="mt-0.5 text-amber-800">
              Pode atualizar a sua província, município e morada enquanto o administrador aprova o seu cadastro no Painel Administrativo.
            </p>
          </div>
        </div>
      )}

      {isEditingLocation && onUpdateLocation && (
        <div className="mb-10 bg-white p-6 rounded-2xl border border-gray-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-gray-900">
                Ponto de Entrega do Comprador (Província, Município e Endereço)
              </h3>
              <p className="text-xs text-gray-500">
                Os vendedores autorizados utilizam a sua província, município e morada para entregas rápidas em Angola.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onUpdateLocation(buyerLocation);
                setSavedNotice(true);
                setIsEditingLocation(false);
              }}
              className="px-5 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
            >
              Guardar Localização
            </button>
          </div>
          <LocationPicker
            value={buyerLocation}
            onChange={setBuyerLocation}
            label="Endereço de Receção"
          />
        </div>
      )}

      {savedNotice && (
        <div className="mb-8 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold inline-flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          Localização de entrega atualizada com sucesso.
        </div>
      )}

      {/* Purchased Digital Products (Automatic Delivery) */}
      <section className="mb-12">
        <h3 className="font-display text-lg font-bold text-[#141413] mb-5">
          Produtos Digitais Desbloqueados
        </h3>

        {digitalItems.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-[#D4D4D0]">
            <BookOpen className="h-10 w-10 text-[#A3A3A3] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#525252]">
              Ainda não adquiriu nenhum curso, vídeo, e-book, aplicativo ou software.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
            >
              Explorar Produtos Digitais <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {digitalItems.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="bg-white rounded-xl border border-[#E5E5E3] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#F2F0EC]">
                  <img
                    src={item.imageUrl || getDefaultCoverByCategory(item.category)}
                    alt={item.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getDefaultCoverByCategory(item.category);
                    }}
                    className="object-cover w-full h-full"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] mb-1">
                    {item.subcategory} · Entrega Automática
                  </p>
                  <h4 className="font-display text-base font-semibold text-[#141413] mb-1.5 line-clamp-2">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#525252] mb-4 line-clamp-2">
                    {item.digitalFile?.name
                      ? `Ficheiro: ${item.digitalFile.name} (${formatFileSize(item.digitalFile.size)})`
                      : item.description}
                  </p>

                  <div className="mt-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => triggerDigitalDownload(item)}
                      className="flex-1 bg-[#141413] text-white text-xs font-semibold py-2.5 px-3 rounded-lg hover:bg-[#15803D] transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download className="h-3.5 w-3.5" /> Descarregar Ficheiro
                    </button>
                    {item.videoUrl && (
                      <a
                        href={item.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2.5 rounded-lg border border-[#E5E5E3] text-[#141413] hover:border-[#141413] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <PlayCircle className="h-3.5 w-3.5" /> Abrir
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Purchased Physical Orders */}
      {physicalItems.length > 0 && (
        <section className="mb-12">
          <h3 className="font-display text-lg font-bold text-[#141413] mb-5">
            Encomendas de Produtos Físicos
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {physicalItems.map((product, idx) => (
              <div
                key={`${product.id}-${idx}`}
                className="bg-white rounded-xl border border-[#E5E5E3] p-4 flex items-center gap-4"
              >
                <img
                  src={product.imageUrl || getDefaultCoverByCategory(product.category)}
                  alt={product.title}
                  onError={(e) => {
                    e.currentTarget.src = getDefaultCoverByCategory(product.category);
                  }}
                  className="w-20 h-20 object-cover rounded-lg border border-[#E5E5E3] shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] truncate">
                    {product.subcategory}
                  </p>
                  <h4 className="font-display text-sm font-semibold text-[#141413] line-clamp-1 mt-0.5">
                    {product.title}
                  </h4>
                  <p className="text-xs text-[#525252] mt-1 inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />{' '}
                    {product.municipality
                      ? `${product.municipality}, ${product.province}`
                      : product.province}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-emerald-700 inline-flex items-center gap-1 block">
                    <Package className="h-3.5 w-3.5" /> Pedido Confirmado
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Available Catalog Recommendations */}
      <section className="pt-10 border-t border-[#E5E5E3]">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display text-lg font-bold text-[#141413]">
            Explorar Catálogo Nacional
          </h3>
          <button
            type="button"
            onClick={onExplore}
            className="text-xs font-semibold uppercase tracking-wider text-[#15803D] hover:underline inline-flex items-center gap-1"
          >
            Ver tudo <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recommendedProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E5E3] rounded-xl p-8 text-center">
            <p className="text-sm text-[#525252]">
              Não há outros produtos publicados no catálogo neste momento.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recommendedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
