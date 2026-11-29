import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  Package,
  PlayCircle,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle2,
  Phone,
  MessageCircle,
  Lock,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  DigitalFileAsset,
  GeoLocation,
  MarketplaceOrder,
  Product,
  RegistrationStatus,
  UserRegistration,
} from '../types';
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
  orders?: MarketplaceOrder[];
  registrations?: UserRegistration[];
  availableProducts: Product[];
  onExplore: () => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  registrationStatus?: RegistrationStatus;
  location?: GeoLocation;
  onUpdateLocation?: (location: GeoLocation) => void;
}

function isVideoAsset(file?: DigitalFileAsset): boolean {
  if (!file) return false;
  const mime = (file.mimeType || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  const url = (file.url || file.externalUrl || '').toLowerCase();
  return (
    mime.startsWith('video/') ||
    /\.(mp4|webm|ogg|mov|m4v)(\?|$)/.test(name) ||
    /\.(mp4|webm|ogg|mov|m4v)(\?|$)/.test(url)
  );
}

function toEmbedUrl(rawUrl: string): { kind: 'iframe' | 'video' | 'external'; src: string } {
  const url = (rawUrl || '').trim();
  if (!url) return { kind: 'external', src: '' };

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  if (
    url.startsWith('blob:') ||
    url.startsWith('data:video/') ||
    /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(url)
  ) {
    return { kind: 'video', src: url };
  }

  return { kind: 'external', src: url };
}

export function StudentDashboard({
  userName,
  phone,
  whatsapp,
  purchasedItems,
  orders = [],
  registrations = [],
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
  const [watchingProduct, setWatchingProduct] = useState<Product | null>(null);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string>('');
  const [activeLessonTitle, setActiveLessonTitle] = useState<string>('');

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

  const getDigitalAuthorization = (itemId: string): boolean => {
    const matchingOrders = orders.filter((order) =>
      order.items.some((oi) => oi.id === itemId)
    );
    if (matchingOrders.length === 0) return false;
    return matchingOrders.some(
      (o) => o.digitalAuthorized === true || o.status === 'delivered'
    );
  };

  const getPrimaryVideoUrl = (item: Product): string => {
    const firstLessonUrl = item.courseModules
      ?.flatMap((m) => m.lessons)
      .find((l) => l.videoUrl)?.videoUrl;
    if (firstLessonUrl) return firstLessonUrl;
    if (item.videoUrl) return item.videoUrl;
    if (isVideoAsset(item.digitalFile)) {
      return item.digitalFile?.url || item.digitalFile?.externalUrl || '';
    }
    return '';
  };

  const handleOpenVideoPlayer = (item: Product) => {
    const firstUrl = getPrimaryVideoUrl(item);
    const firstLesson = item.courseModules
      ?.flatMap((m) => m.lessons)
      .find((l) => l.videoUrl);
    setWatchingProduct(item);
    setActiveVideoUrl(firstUrl);
    setActiveLessonTitle(firstLesson?.title || item.title);
  };

  const findSellerContact = (vendorName: string) => {
    const normalized = vendorName.trim().toLowerCase();
    return registrations.find(
      (r) =>
        r.role === 'vendedor' &&
        ((r.vendorName || '').trim().toLowerCase() === normalized ||
          (r.name || '').trim().toLowerCase() === normalized)
    );
  };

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
            Bem-vindo, <span className="font-semibold text-[#141413]">{userName}</span>. Aceda aos seus ficheiros digitais e vídeos após autorização do vendedor.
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

      {/* Purchased Digital Products (Unlocked only after seller authorization) */}
      <section className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="font-display text-lg font-bold text-[#141413]">
              Os Meus Produtos Digitais ({digitalItems.length})
            </h3>
            <p className="text-xs text-[#525252]">
              O botão «Descarregar Agora» e o leitor de vídeo ficam disponíveis assim que o vendedor autorizar o seu pedido.
            </p>
          </div>
        </div>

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
            {digitalItems.map((item, idx) => {
              const isAuthorized = getDigitalAuthorization(item.id);
              const primaryVideo = getPrimaryVideoUrl(item);
              const sellerReg = findSellerContact(item.vendor);
              const sellerWaHref = formatWhatsAppHref(
                sellerReg?.whatsapp || sellerReg?.phone,
                `Olá ${item.vendor}, comprei o produto digital "${item.title}" no Kwanza Market e aguardo autorização para descarregar/assistir.`
              );

              return (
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
                    <span
                      className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${
                        isAuthorized
                          ? 'bg-[#15803D] text-white'
                          : 'bg-amber-400 text-gray-900'
                      }`}
                    >
                      {isAuthorized ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Autorizado pelo Vendedor
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" />
                          Aguardando Autorização
                        </>
                      )}
                    </span>
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] mb-1">
                      {item.subcategory} · {item.vendor}
                    </p>
                    <h4 className="font-display text-base font-semibold text-[#141413] mb-1.5 line-clamp-2">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#525252] mb-4 line-clamp-2">
                      {item.digitalFile?.name
                        ? `Ficheiro: ${item.digitalFile.name} (${formatFileSize(item.digitalFile.size)})`
                        : item.description}
                    </p>

                    {isAuthorized ? (
                      <div className="mt-auto flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => triggerDigitalDownload(item)}
                          className="flex-1 bg-[#15803D] text-white text-xs font-bold py-2.5 px-3 rounded-lg hover:bg-[#166534] transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Descarregar Agora
                        </button>
                        {primaryVideo && (
                          <button
                            type="button"
                            onClick={() => handleOpenVideoPlayer(item)}
                            className="px-3.5 py-2.5 rounded-lg bg-[#141413] text-white hover:bg-gray-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Assistir Vídeo
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="mt-auto space-y-2.5">
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-[11px] flex items-start gap-2">
                          <Lock className="h-3.5 w-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            O botão <strong>«Descarregar Agora»</strong> e o vídeo serão liberados assim que <strong>{item.vendor}</strong> autorizar o pedido.
                          </span>
                        </div>
                        {sellerWaHref && (
                          <a
                            href={sellerWaHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs font-bold hover:bg-emerald-100 transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Solicitar Autorização no WhatsApp
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Built-in Digital Video & Course Viewer Modal */}
      {watchingProduct && (
        <div className="fixed inset-0 z-[70] bg-gray-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 bg-[#F4F7F5]">
              <div className="min-w-0 pr-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                  {watchingProduct.subcategory} · {watchingProduct.vendor}
                </p>
                <h3 className="font-display text-lg font-bold text-gray-900 truncate">
                  {activeLessonTitle || watchingProduct.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWatchingProduct(null)}
                className="w-8 h-8 rounded-full border border-gray-300 bg-white flex items-center justify-center text-gray-600 hover:text-gray-900 shrink-0"
                aria-label="Fechar leitor de vídeo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {(() => {
                const media = toEmbedUrl(activeVideoUrl);
                if (media.kind === 'iframe') {
                  return (
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={media.src}
                        title={activeLessonTitle || watchingProduct.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  );
                }
                if (media.kind === 'video') {
                  return (
                    <video
                      key={media.src}
                      src={media.src}
                      controls
                      className="w-full aspect-video rounded-xl bg-black"
                    />
                  );
                }
                return (
                  <div className="bg-[#F4F7F5] border border-gray-200 rounded-xl p-6 text-center space-y-3">
                    <PlayCircle className="h-10 w-10 text-[#15803D] mx-auto" />
                    <p className="text-sm font-semibold text-gray-800">
                      Este conteúdo abre numa plataforma externa ou ficheiro direto.
                    </p>
                    {media.src && (
                      <a
                        href={media.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir Vídeo / Conteúdo
                      </a>
                    )}
                  </div>
                );
              })()}

              {watchingProduct.courseModules &&
                watchingProduct.courseModules.some((m) => m.lessons.length > 0) && (
                  <div className="space-y-2.5 pt-2 border-t border-gray-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Aulas & Vídeos do Curso
                    </p>
                    <div className="space-y-2">
                      {watchingProduct.courseModules.map((mod) => (
                        <div
                          key={mod.id}
                          className="bg-[#FAFAF8] border border-gray-200 rounded-xl p-3 space-y-1.5"
                        >
                          <p className="text-xs font-bold text-gray-900">{mod.title}</p>
                          <div className="space-y-1">
                            {mod.lessons.map((lesson) => {
                              const selected =
                                lesson.videoUrl && lesson.videoUrl === activeVideoUrl;
                              return (
                                <button
                                  key={lesson.id}
                                  type="button"
                                  disabled={!lesson.videoUrl}
                                  onClick={() => {
                                    setActiveVideoUrl(lesson.videoUrl);
                                    setActiveLessonTitle(lesson.title);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                                    selected
                                      ? 'bg-[#15803D] text-white'
                                      : 'bg-white border border-gray-200 text-gray-800 hover:border-[#15803D]'
                                  } disabled:opacity-50`}
                                >
                                  <span className="inline-flex items-center gap-2 truncate">
                                    <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                                    {lesson.title}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => triggerDigitalDownload(watchingProduct)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descarregar Agora
                </button>
                {activeVideoUrl && (
                  <a
                    href={activeVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 hover:text-[#15803D]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir em nova aba
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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
