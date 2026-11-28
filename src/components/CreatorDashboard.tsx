import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Package,
  Image as ImageIcon,
  X,
  UploadCloud,
  PlusCircle,
  FileArchive,
  Film,
  Trash2,
  ArrowRight,
  MapPin,
  CheckCircle2,
  Clock,
  XCircle,
  Share2,
  Copy,
  Check,
  Phone,
  MessageCircle,
  ExternalLink,
  Pencil,
  RefreshCw,
  AlertTriangle,
  Scale,
} from 'lucide-react';
import {
  CourseModule,
  DigitalFileAsset,
  GeoLocation,
  Product,
  ProductCategory,
  RegistrationStatus,
} from '../types';
import {
  ANGOLA_PROVINCE_COORDS,
  ANGOLA_PROVINCES,
  buildVendorShareUrl,
  DIGITAL_LOCATION_LABEL,
  formatCurrency,
  formatFileSize,
  formatStockWithUnit,
  formatTelHref,
  formatUnitLabel,
  formatWhatsAppHref,
  getCategoryById,
  getMunicipalitiesByProvince,
  getSuggestedUnitForProduct,
  getUnitsForCategory,
  isFractionalUnit,
  MARKETPLACE_CATEGORIES,
} from '../data';
import { getDefaultCoverByCategory } from '../assets/media';
import { WithdrawalModal } from './WithdrawalModal';
import { LocationPicker } from './LocationPicker';

import { uploadMarketplaceAsset } from '../services/marketplaceDb';

interface CreatorDashboardProps {
  vendorName: string;
  vendorPhone?: string;
  vendorWhatsapp?: string;
  products: Product[];
  onAddProduct: (
    product: Omit<Product, 'id' | 'vendor' | 'rating' | 'reviews'>
  ) => Promise<{ ok: boolean; error?: string } | void>;
  onUpdateProduct?: (
    productId: string,
    updates: { stock: number; stockUnit?: string; price?: number }
  ) => Promise<{ ok: boolean; error?: string } | void>;
  registrationStatus?: RegistrationStatus;
  location?: GeoLocation;
  onUpdateLocation?: (location: GeoLocation) => Promise<void> | void;
  onPreviewStore?: () => void;
}

export function CreatorDashboard({
  vendorName,
  vendorPhone,
  vendorWhatsapp,
  products,
  onAddProduct,
  onUpdateProduct,
  registrationStatus = 'approved',
  location,
  onUpdateLocation,
  onPreviewStore,
}: CreatorDashboardProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [justPublishedProductTitle, setJustPublishedProductTitle] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [storeLocation, setStoreLocation] = useState<GeoLocation>(
    location || {
      lat: ANGOLA_PROVINCE_COORDS.Luanda.lat,
      lng: ANGOLA_PROVINCE_COORDS.Luanda.lng,
      address: 'Luanda, Angola',
      province: 'Luanda',
      municipality: 'Luanda',
    }
  );
  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('tecnologia');
  const [subcategory, setSubcategory] = useState<string>(
    MARKETPLACE_CATEGORIES[0].subcategories[0]
  );
  const [stock, setStock] = useState('10');
  const [stockUnit, setStockUnit] = useState<string>(
    getSuggestedUnitForProduct('tecnologia', MARKETPLACE_CATEGORIES[0].subcategories[0])
  );
  const [customStockUnit, setCustomStockUnit] = useState('');
  const [province, setProvince] = useState('Luanda');
  const [municipality, setMunicipality] = useState('');

  // Inline product stock/unit update state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editStockValue, setEditStockValue] = useState<string>('0');
  const [editStockUnit, setEditStockUnit] = useState<string>('unidade');
  const [editCustomUnit, setEditCustomUnit] = useState<string>('');
  const [editPriceValue, setEditPriceValue] = useState<string>('0');
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [productUpdateFeedback, setProductUpdateFeedback] = useState<{
    productId: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Photographs (uploaded files + optional URL)
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Digital delivery state
  const [digitalFile, setDigitalFile] = useState<DigitalFileAsset | undefined>(undefined);
  const [digitalRawFile, setDigitalRawFile] = useState<File | null>(null);
  const [externalDigitalUrl, setExternalDigitalUrl] = useState('');
  const [modules, setModules] = useState<CourseModule[]>([
    { id: '1', title: 'Módulo 1: Introdução', lessons: [] },
  ]);

  const stats = {
    totalEarnings: 0,
    pendingBalance: 0,
    totalSales: 0,
  };

  const storeShareUrl = buildVendorShareUrl(vendorName);
  const shareSocialMessage = `Veja os meus produtos da loja ${vendorName} no Kwanza Market: ${storeShareUrl}`;
  const shareWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(shareSocialMessage)}`;
  const shareFacebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(storeShareUrl)}`;
  const sellerTelHref = formatTelHref(vendorPhone);
  const sellerWhatsAppHref = formatWhatsAppHref(
    vendorWhatsapp || vendorPhone,
    `Olá ${vendorName}, gostaria de saber mais sobre os produtos da sua loja no Kwanza Market.`
  );

  const handleCopyStoreLink = () => {
    navigator.clipboard?.writeText(storeShareUrl).catch(() => {});
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2500);
  };

  const currentCategoryDef = getCategoryById(category);
  const isDigital = category === 'produtos_digitais';
  const categoryUnitOptions = getUnitsForCategory(category);
  const effectiveUnit =
    stockUnit === '__custom__' ? customStockUnit.trim() : stockUnit.trim();

  const handleCategoryChange = (nextCategory: ProductCategory) => {
    setCategory(nextCategory);
    const def = getCategoryById(nextCategory);
    const nextSub = def.subcategories[0] || '';
    setSubcategory(nextSub);
    setStockUnit(getSuggestedUnitForProduct(nextCategory, nextSub));
    setCustomStockUnit('');
    if (nextCategory === 'produtos_digitais') {
      setProvince(DIGITAL_LOCATION_LABEL);
    } else if (province === DIGITAL_LOCATION_LABEL) {
      setProvince('Luanda');
    }
  };

  const handleSubcategoryChange = (nextSub: string) => {
    setSubcategory(nextSub);
    if (category !== 'produtos_digitais') {
      setStockUnit(getSuggestedUnitForProduct(category, nextSub));
      setCustomStockUnit('');
    }
  };

  const openInlineStockEditor = (product: Product) => {
    const units = getUnitsForCategory(product.category);
    const currentUnit =
      product.stockUnit ||
      getSuggestedUnitForProduct(product.category, product.subcategory);
    const matchesPreset = units.some(
      (u) => u.id.toLowerCase() === currentUnit.toLowerCase()
    );
    setEditingProductId(product.id);
    setEditStockValue(String(product.stock));
    setEditPriceValue(String(product.price));
    if (matchesPreset) {
      setEditStockUnit(
        units.find((u) => u.id.toLowerCase() === currentUnit.toLowerCase())!.id
      );
      setEditCustomUnit('');
    } else {
      setEditStockUnit('__custom__');
      setEditCustomUnit(currentUnit);
    }
    setProductUpdateFeedback(null);
  };

  const handleQuickAdjustStock = async (product: Product, delta: number) => {
    if (!onUpdateProduct || product.category === 'produtos_digitais') return;
    const currentUnit =
      product.stockUnit ||
      getSuggestedUnitForProduct(product.category, product.subcategory);
    const stepSize = isFractionalUnit(currentUnit) ? (delta > 0 ? 0.5 : -0.5) : delta;
    const nextStock = Math.max(0, Number((Number(product.stock) + stepSize).toFixed(2)));
    setUpdatingProductId(product.id);
    setProductUpdateFeedback(null);
    try {
      const res = await onUpdateProduct(product.id, {
        stock: nextStock,
        stockUnit: currentUnit,
      });
      if (res && !res.ok) {
        setProductUpdateFeedback({
          productId: product.id,
          type: 'error',
          message: res.error || 'Falha ao atualizar o stock.',
        });
      } else {
        setProductUpdateFeedback({
          productId: product.id,
          type: 'success',
          message: `Actualizado: ${formatStockWithUnit(nextStock, currentUnit, product.category)}`,
        });
      }
    } finally {
      setUpdatingProductId(null);
    }
  };

  const handleSaveInlineProductUpdate = async (
    e: React.FormEvent,
    product: Product
  ) => {
    e.preventDefault();
    if (!onUpdateProduct) return;
    const resolvedUnit =
      editStockUnit === '__custom__' ? editCustomUnit.trim() : editStockUnit.trim();
    if (!resolvedUnit) {
      setProductUpdateFeedback({
        productId: product.id,
        type: 'error',
        message: 'Indique a unidade de medida.',
      });
      return;
    }
    const parsedStock = Math.max(0, Number(editStockValue));
    const parsedPrice = Math.max(0, Number(editPriceValue));
    if (Number.isNaN(parsedStock)) {
      setProductUpdateFeedback({
        productId: product.id,
        type: 'error',
        message: 'Quantidade inválida.',
      });
      return;
    }

    setUpdatingProductId(product.id);
    setProductUpdateFeedback(null);
    try {
      const res = await onUpdateProduct(product.id, {
        stock: parsedStock,
        stockUnit: resolvedUnit,
        price: Number.isNaN(parsedPrice) ? product.price : parsedPrice,
      });
      if (res && !res.ok) {
        setProductUpdateFeedback({
          productId: product.id,
          type: 'error',
          message: res.error || 'Erro ao guardar actualização.',
        });
        return;
      }
      setEditingProductId(null);
      setProductUpdateFeedback({
        productId: product.id,
        type: 'success',
        message: `Stock actualizado: ${formatStockWithUnit(parsedStock, resolvedUnit, product.category)}`,
      });
    } finally {
      setUpdatingProductId(null);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      setPhotoFiles((prev) => [...prev, file]);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedPhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleRemovePhoto = (index: number) => {
    setUploadedPhotos((prev) => prev.filter((_, idx) => idx !== index));
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleDigitalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDigitalRawFile(file);
    const blobUrl = URL.createObjectURL(file);
    setDigitalFile({
      name: file.name,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      url: blobUrl,
      externalUrl: externalDigitalUrl.trim() || undefined,
    });
  };

  const handleAddModule = () => {
    setModules([
      ...modules,
      { id: Date.now().toString(), title: `Módulo ${modules.length + 1}`, lessons: [] },
    ]);
  };

  const handleAddLesson = (moduleId: string) => {
    setModules(
      modules.map((mod) => {
        if (mod.id === moduleId) {
          return {
            ...mod,
            lessons: [
              ...mod.lessons,
              { id: Date.now().toString(), title: `Aula ${mod.lessons.length + 1}`, videoUrl: '' },
            ],
          };
        }
        return mod;
      })
    );
  };

  const handleRemoveLesson = (moduleId: string, lessonId: string) => {
    setModules(
      modules.map((mod) => {
        if (mod.id === moduleId) {
          return {
            ...mod,
            lessons: mod.lessons.filter((l) => l.id !== lessonId),
          };
        }
        return mod;
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishError(null);
    setIsPublishing(true);

    try {
      const uploadedPhotoUrls =
        photoFiles.length > 0
          ? await Promise.all(
              photoFiles.map((file) => uploadMarketplaceAsset(file, 'products'))
            )
          : [...uploadedPhotos];

      const combinedPhotos = [...uploadedPhotoUrls];
      if (imageUrlInput.trim()) {
        combinedPhotos.push(imageUrlInput.trim());
      }
      const primaryCover =
        combinedPhotos[0] || getDefaultCoverByCategory(category);

      let finalDigitalFile: DigitalFileAsset | undefined;
      if (isDigital) {
        if (digitalFile) {
          const persistedDigitalUrl = digitalRawFile
            ? await uploadMarketplaceAsset(digitalRawFile, 'digital')
            : digitalFile.url;
          finalDigitalFile = {
            ...digitalFile,
            url: persistedDigitalUrl,
            externalUrl: externalDigitalUrl.trim() || digitalFile.externalUrl,
          };
        } else if (externalDigitalUrl.trim()) {
          finalDigitalFile = {
            name: `${title.trim() || 'conteudo-digital'}`,
            size: 0,
            mimeType: 'text/uri-list',
            url: '',
            externalUrl: externalDigitalUrl.trim(),
          };
        }
      }

      if (!isDigital) {
        if (!effectiveUnit) {
          setPublishError(
            'Para produtos físicos, selecione ou escreva a unidade de medida (ex: kg, saco, caixa, unidade).'
          );
          setIsPublishing(false);
          return;
        }
        if (stock === '' || Number(stock) < 0 || Number.isNaN(Number(stock))) {
          setPublishError('Indique uma quantidade válida em stock para o produto físico.');
          setIsPublishing(false);
          return;
        }
      }

      const res = await onAddProduct({
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        category,
        subcategory,
        imageUrl: primaryCover,
        images: combinedPhotos.length > 0 ? combinedPhotos : [primaryCover],
        stock: isDigital ? 9999 : Math.max(0, Number(stock) || 0),
        stockUnit: isDigital ? 'digital' : effectiveUnit,
        province: isDigital ? province : province || 'Luanda',
        municipality: !isDigital && municipality.trim() ? municipality.trim() : undefined,
        digitalFile: finalDigitalFile,
        courseModules:
          isDigital && (subcategory === 'Cursos' || subcategory === 'Vídeos')
            ? modules
            : undefined,
        videoUrl:
          isDigital && modules[0]?.lessons[0]?.videoUrl
            ? modules[0].lessons[0].videoUrl
            : externalDigitalUrl.trim() || undefined,
      });

      if (res && !res.ok) {
        setPublishError(
          res.error || 'Não foi possível guardar o produto no Supabase.'
        );
        return;
      }

      const publishedTitle = title.trim();

      // Reset form
      setTitle('');
      setDescription('');
      setPrice('');
      setCategory('tecnologia');
      const firstSub = MARKETPLACE_CATEGORIES[0].subcategories[0];
      setSubcategory(firstSub);
      setStock('10');
      setStockUnit(getSuggestedUnitForProduct('tecnologia', firstSub));
      setCustomStockUnit('');
      setProvince('Luanda');
      setMunicipality('');
      setUploadedPhotos([]);
      setPhotoFiles([]);
      setImageUrlInput('');
      setDigitalFile(undefined);
      setDigitalRawFile(null);
      setExternalDigitalUrl('');
      setModules([{ id: '1', title: 'Módulo 1: Introdução', lessons: [] }]);
      setIsAdding(false);
      setJustPublishedProductTitle(publishedTitle);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E5E5E3] mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#15803D] mb-1.5">
            Gestão de Loja · Kwanza Market
          </p>
          <h2 className="font-display text-3xl font-bold text-[#141413] tracking-tight">
            Painel do Vendedor
          </h2>
          <p className="text-sm text-[#525252] mt-1">
            Loja ativa: <span className="font-semibold text-[#141413]">{vendorName}</span>
          </p>
          {(sellerTelHref || sellerWhatsAppHref) && (
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {sellerTelHref && (
                <a
                  href={sellerTelHref}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-gray-300 text-xs font-semibold text-gray-800 hover:border-[#15803D] hover:text-[#15803D] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#15803D]" />
                  {vendorPhone}
                </a>
              )}
              {sellerWhatsAppHref && (
                <a
                  href={sellerWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#15803D] hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp: {vendorWhatsapp || vendorPhone}
                </a>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onUpdateLocation && (
            <button
              type="button"
              onClick={() => setIsEditingLocation(!isEditingLocation)}
              className="inline-flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-800 px-4 py-3 rounded-lg text-sm font-semibold hover:border-[#15803D] transition-colors"
            >
              <MapPin className="h-4 w-4 text-[#15803D]" />
              {isEditingLocation ? 'Fechar Localização' : 'Localização da Loja'}
            </button>
          )}
          <button
            type="button"
            disabled={registrationStatus !== 'approved'}
            onClick={() => setIsAdding(!isAdding)}
            className="inline-flex items-center justify-center gap-2 bg-[#141413] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:bg-[#15803D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isAdding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {isAdding ? 'Cancelar Registo' : 'Novo Produto'}
          </button>
        </div>
      </div>

      {justPublishedProductTitle && (
        <div className="mb-8 rounded-2xl border-2 border-[#15803D] bg-gradient-to-r from-emerald-50 via-white to-[#FEFCE8] p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                Produto Publicado com Sucesso!
              </div>
              <h3 className="font-display text-xl font-bold text-gray-900">
                «{justPublishedProductTitle}» já está disponível para venda
              </h3>
              <p className="text-xs sm:text-sm text-gray-600">
                Copie e publique o link oficial da sua loja nas suas redes sociais (WhatsApp, Facebook, Instagram, TikTok) para os clientes comprarem diretamente consigo:
              </p>
            </div>
            <button
              type="button"
              onClick={() => setJustPublishedProductTitle(null)}
              className="self-start lg:self-center text-gray-400 hover:text-gray-700 p-1"
              aria-label="Fechar aviso de partilha"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              readOnly
              value={storeShareUrl}
              onClick={(e) => e.currentTarget.select()}
              aria-label="Link da loja para redes sociais"
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm font-medium bg-white border border-emerald-300 rounded-xl text-gray-800 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopyStoreLink}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors shrink-0"
            >
              {linkCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {linkCopied ? 'Link Copiado!' : 'Copiar Link'}
            </button>
            <a
              href={shareWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold hover:bg-[#15803D] transition-colors shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
            <a
              href={shareFacebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors shrink-0"
            >
              <Share2 className="h-4 w-4" />
              Facebook
            </a>
            {onPreviewStore && (
              <button
                type="button"
                onClick={onPreviewStore}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-gray-800 text-xs font-bold hover:border-[#15803D] transition-colors shrink-0"
              >
                <ExternalLink className="h-4 w-4" />
                Abrir Loja
              </button>
            )}
          </div>
        </div>
      )}

      {/* Permanent Seller Social Share Link Bar */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D] inline-flex items-center gap-1.5">
            <Share2 className="h-3.5 w-3.5" />
            Link da Sua Conta para Redes Sociais
          </p>
          <p className="text-xs text-gray-600 mt-0.5 truncate">
            {storeShareUrl}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyStoreLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors"
          >
            {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {linkCopied ? 'Copiado' : 'Copiar Link da Loja'}
          </button>
          <a
            href={shareWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs font-bold hover:bg-emerald-100 transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Partilhar no WhatsApp
          </a>
          {onPreviewStore && (
            <button
              type="button"
              onClick={onPreviewStore}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-gray-300 text-gray-800 text-xs font-bold hover:border-[#15803D] transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver Loja Pública
            </button>
          )}
        </div>
      </div>

      {registrationStatus !== 'approved' && (
        <div
          className={`mb-8 p-5 rounded-xl border flex items-start gap-3.5 ${
            registrationStatus === 'rejected'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          {registrationStatus === 'rejected' ? (
            <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div className="text-sm">
            <p className="font-bold">
              {registrationStatus === 'rejected'
                ? 'Cadastro de Vendedor Rejeitado'
                : 'Cadastro de Loja Aguardando Autorização Administrativa'}
            </p>
            <p className="text-xs mt-1 opacity-90">
              {registrationStatus === 'rejected'
                ? 'Verifique a localização e os dados da sua loja antes de solicitar nova revisão no Painel Administrativo.'
                : 'Assim que um administrador autorizar o seu cadastro no Painel Administrativo, poderá publicar produtos e aparecer no mapa público.'}
            </p>
          </div>
        </div>
      )}

      {isEditingLocation && onUpdateLocation && (
        <div className="mb-8 bg-white p-6 rounded-xl border border-[#E5E5E3] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-[#141413]">
              Atualizar Localização da Loja (Província, Município e Endereço)
            </h3>
            <button
              type="button"
              onClick={() => {
                onUpdateLocation(storeLocation);
                setIsEditingLocation(false);
              }}
              className="px-4 py-2 rounded-full bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534]"
            >
              Guardar Localização
            </button>
          </div>
          <LocationPicker
            value={storeLocation}
            onChange={setStoreLocation}
            label="Endereço Completo da Loja"
          />
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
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
            Vendas Realizadas
          </p>
          <h3 className="font-display text-2xl font-bold text-[#141413] tabular-nums">
            {stats.totalSales}
          </h3>
        </div>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -12, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -12, height: 0 }}
            className="overflow-hidden mb-10"
          >
            <div className="bg-white p-6 md:p-8 rounded-xl border border-[#E5E5E3]">
              <h3 className="font-display text-xl font-bold text-[#141413] mb-6 border-b border-[#E5E5E3] pb-4">
                Cadastrar Novo Produto no Marketplace
              </h3>
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left: Core Product Fields */}
                  <div className="lg:col-span-7 space-y-5">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                        Título do Produto
                      </label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413]"
                        placeholder="Ex: Portátil Pro 14'', Saco de Café do Uíge, E-book de Gestão..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                          Categoria Principal
                        </label>
                        <select
                          value={category}
                          onChange={(e) => handleCategoryChange(e.target.value as ProductCategory)}
                          className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] bg-white"
                        >
                          {MARKETPLACE_CATEGORIES.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                          Subcategoria
                        </label>
                        <select
                          value={subcategory}
                          onChange={(e) => handleSubcategoryChange(e.target.value)}
                          className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] bg-white"
                        >
                          {currentCategoryDef.subcategories.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                        Descrição Completa
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413]"
                        placeholder="Indique especificações, estado, peso/medidas, condições de entrega ou conteúdo incluído..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                          Preço (Kz / AOA){!isDigital && effectiveUnit ? ` · por ${effectiveUnit}` : ''}
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                          className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] tabular-nums"
                          placeholder="0,00"
                        />
                      </div>

                      {isDigital ? (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                            Disponibilidade
                          </label>
                          <div className="px-3.5 py-2.5 text-sm border border-[#E5E5E3] bg-[#FAFAF8] rounded-lg text-[#15803D] font-medium">
                            Entrega Digital Automática (Ilimitado)
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                            Quantidade em Stock
                          </label>
                          <input
                            type="number"
                            required
                            min="0"
                            step={isFractionalUnit(effectiveUnit) ? 'any' : '1'}
                            value={stock}
                            onChange={(e) => setStock(e.target.value)}
                            className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] tabular-nums"
                            placeholder="Ex: 25"
                          />
                        </div>
                      )}
                    </div>

                    {!isDigital && (
                      <div className="rounded-xl border border-emerald-200 bg-[#F4F7F5] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-bold uppercase tracking-wider text-[#15803D] inline-flex items-center gap-1.5">
                            <Scale className="h-3.5 w-3.5" />
                            Unidade de Medida ({currentCategoryDef.shortLabel})
                          </label>
                          <span className="text-[11px] font-semibold text-gray-600 tabular-nums">
                            Stock a registar:{' '}
                            <strong className="text-gray-900">
                              {effectiveUnit
                                ? formatStockWithUnit(Number(stock) || 0, effectiveUnit, category)
                                : 'selecione a unidade'}
                            </strong>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <select
                            required
                            value={stockUnit}
                            onChange={(e) => setStockUnit(e.target.value)}
                            className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
                          >
                            {categoryUnitOptions.map((unit) => (
                              <option key={unit.id} value={unit.id}>
                                {unit.label}
                              </option>
                            ))}
                            <option value="__custom__">Outra unidade de medida...</option>
                          </select>

                          {stockUnit === '__custom__' ? (
                            <input
                              type="text"
                              required
                              value={customStockUnit}
                              onChange={(e) => setCustomStockUnit(e.target.value)}
                              className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg bg-white focus:outline-none focus:border-[#15803D]"
                              placeholder="Ex: saco 50kg, grade 24, balde 5L"
                            />
                          ) : (
                            <div className="px-3.5 py-2.5 text-xs text-gray-600 bg-white/80 border border-emerald-100 rounded-lg flex items-center">
                              Unidade selecionada conforme a natureza de <strong className="ml-1 text-gray-800">{subcategory}</strong>.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                          Província / Localização
                        </label>
                        <select
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413] bg-white"
                        >
                          {isDigital && (
                            <option value={DIGITAL_LOCATION_LABEL}>{DIGITAL_LOCATION_LABEL}</option>
                          )}
                          {ANGOLA_PROVINCES.map((prov) => (
                            <option key={prov} value={prov}>
                              {prov}
                            </option>
                          ))}
                        </select>
                      </div>

                      {!isDigital && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                            Município / Bairro / Endereço (Opcional)
                          </label>
                          <div className="relative">
                            <MapPin className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              list="creator-municipalities-list"
                              value={municipality}
                              onChange={(e) => setMunicipality(e.target.value)}
                              className="block w-full pl-10 pr-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413]"
                              placeholder="Ex: Talatona, Lobito, Lubango..."
                            />
                            <datalist id="creator-municipalities-list">
                              {getMunicipalitiesByProvince(province).map((mun) => (
                                <option key={mun} value={mun} />
                              ))}
                            </datalist>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Multi-Photo Upload Gallery */}
                  <div className="lg:col-span-5 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                        Fotografias do Produto ({uploadedPhotos.length})
                      </label>

                      <label className="block border border-dashed border-[#D4D4D0] bg-[#FAFAF8] hover:border-[#141413] rounded-lg p-6 text-center cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                        <UploadCloud className="h-8 w-8 text-[#737373] mx-auto mb-2" />
                        <p className="text-sm font-semibold text-[#141413]">
                          Carregar fotografias
                        </p>
                        <p className="text-xs text-[#737373] mt-1">
                          Selecione uma ou várias imagens (JPG, PNG, WEBP)
                        </p>
                      </label>

                      {uploadedPhotos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2.5 mt-3">
                          {uploadedPhotos.map((src, idx) => (
                            <div
                              key={idx}
                              className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#E5E5E3] bg-[#F2F0EC] group"
                            >
                              <img
                                src={src}
                                alt={`Fotografia ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(idx)}
                                className="absolute top-1 right-1 w-6 h-6 rounded bg-[#141413]/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
                                aria-label="Remover fotografia"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 relative">
                        <ImageIcon className="h-4 w-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="url"
                          value={imageUrlInput}
                          onChange={(e) => setImageUrlInput(e.target.value)}
                          className="block w-full pl-10 pr-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg focus:outline-none focus:border-[#141413]"
                          placeholder="Ou cole o URL de uma fotografia (opcional)"
                        />
                      </div>

                      {uploadedPhotos.length === 0 && !imageUrlInput && (
                        <div className="mt-3 aspect-[16/9] rounded-lg overflow-hidden border border-[#E5E5E3] bg-[#F2F0EC]">
                          <img
                            src={getDefaultCoverByCategory(category)}
                            alt="Capa padrão da categoria"
                            className="w-full h-full object-cover opacity-90"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Digital Product Upload & Delivery Configuration */}
                {isDigital && (
                  <div className="border-t border-[#E5E5E3] pt-6 space-y-6">
                    <div>
                      <h4 className="font-display text-base font-bold text-[#141413] mb-1">
                        Ficheiro Digital & Entrega Automática ({subcategory})
                      </h4>
                      <p className="text-xs text-[#525252] mb-4">
                        O ficheiro carregado aqui é disponibilizado automaticamente ao comprador assim que o pagamento for confirmado.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <label className="block bg-[#FAFAF8] p-6 rounded-lg border border-dashed border-[#D4D4D0] text-center hover:border-[#141413] transition-colors cursor-pointer">
                          <input
                            type="file"
                            onChange={handleDigitalFileUpload}
                            className="sr-only"
                          />
                          {digitalFile ? (
                            <div className="space-y-1">
                              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                              <p className="text-sm font-semibold text-[#141413] break-all">
                                {digitalFile.name}
                              </p>
                              <p className="text-xs text-[#525252] tabular-nums">
                                {formatFileSize(digitalFile.size)} · Pronto para entrega automática
                              </p>
                            </div>
                          ) : (
                            <div>
                              <FileArchive className="h-8 w-8 text-[#737373] mx-auto mb-2" />
                              <p className="text-sm font-semibold text-[#141413]">
                                Carregar Ficheiro para Entrega Automática
                              </p>
                              <p className="text-xs text-[#737373] mt-1">
                                MP4, PDF, EPUB, ZIP, APK, EXE, DMG
                              </p>
                            </div>
                          )}
                        </label>

                        <div className="bg-[#FAFAF8] p-5 rounded-lg border border-[#E5E5E3] flex flex-col justify-center">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-[#525252] mb-1.5">
                            Link Externo / Espelho (Opcional)
                          </label>
                          <input
                            type="url"
                            value={externalDigitalUrl}
                            onChange={(e) => setExternalDigitalUrl(e.target.value)}
                            className="block w-full px-3.5 py-2.5 text-sm border border-[#D4D4D0] rounded-lg bg-white focus:outline-none focus:border-[#141413]"
                            placeholder="https://drive.google.com/... ou link do vídeo/software"
                          />
                          <p className="text-xs text-[#737373] mt-2">
                            Útil para ficheiros pesados ou acessos a plataformas externas.
                          </p>
                        </div>
                      </div>
                    </div>

                    {(subcategory === 'Cursos' || subcategory === 'Vídeos') && (
                      <div className="space-y-4">
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                          Módulos e Aulas em Vídeo (Opcional)
                        </h5>
                        {modules.map((module, mIdx) => (
                          <div
                            key={module.id}
                            className="bg-[#FAFAF8] p-4 rounded-lg border border-[#E5E5E3]"
                          >
                            <input
                              type="text"
                              value={module.title}
                              onChange={(e) => {
                                const newModules = [...modules];
                                newModules[mIdx].title = e.target.value;
                                setModules(newModules);
                              }}
                              className="font-semibold text-sm text-[#141413] bg-transparent border-b border-transparent hover:border-[#D4D4D0] focus:border-[#141413] focus:outline-none py-1 w-full max-w-sm mb-3"
                            />
                            <div className="space-y-2.5">
                              {module.lessons.map((lesson, lIdx) => (
                                <div
                                  key={lesson.id}
                                  className="flex items-start gap-3 bg-white p-3 rounded-lg border border-[#E5E5E3]"
                                >
                                  <Film className="h-4 w-4 text-[#737373] mt-1 shrink-0" />
                                  <div className="flex-1 space-y-2">
                                    <input
                                      type="text"
                                      value={lesson.title}
                                      onChange={(e) => {
                                        const newModules = [...modules];
                                        newModules[mIdx].lessons[lIdx].title = e.target.value;
                                        setModules(newModules);
                                      }}
                                      placeholder="Título da Aula / Vídeo"
                                      className="block w-full text-sm font-medium text-[#141413] focus:outline-none"
                                    />
                                    <input
                                      type="url"
                                      value={lesson.videoUrl}
                                      onChange={(e) => {
                                        const newModules = [...modules];
                                        newModules[mIdx].lessons[lIdx].videoUrl = e.target.value;
                                        setModules(newModules);
                                      }}
                                      placeholder="URL do Vídeo"
                                      className="w-full text-xs border border-[#E5E5E3] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#141413]"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveLesson(module.id, lesson.id)}
                                    className="text-[#737373] hover:text-red-600 p-1"
                                    aria-label="Remover aula"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => handleAddLesson(module.id)}
                                className="text-xs font-semibold text-[#C2410C] inline-flex items-center gap-1.5 hover:underline mt-1"
                              >
                                <PlusCircle className="h-3.5 w-3.5" /> Adicionar Aula
                              </button>
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={handleAddModule}
                          className="w-full py-2.5 border border-dashed border-[#D4D4D0] rounded-lg text-sm font-medium text-[#525252] hover:border-[#141413] hover:text-[#141413] transition-colors flex items-center justify-center gap-2"
                        >
                          <Plus className="h-4 w-4" /> Adicionar Módulo
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {publishError && (
                  <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                    {publishError}
                  </div>
                )}

                <div className="pt-6 border-t border-[#E5E5E3] flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={() => setIsAdding(false)}
                    className="px-5 py-2.5 border border-[#D4D4D0] text-[#141413] text-sm font-semibold rounded-lg hover:bg-[#F5F5F3] disabled:opacity-60 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPublishing}
                    className="px-6 py-2.5 bg-[#141413] text-white text-sm font-semibold rounded-lg hover:bg-[#15803D] disabled:opacity-70 transition-colors"
                  >
                    {isPublishing ? 'A guardar no Supabase...' : 'Publicar Produto'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h3 className="font-display text-lg font-bold text-[#141413] tabular-nums">
            Os Seus Produtos ({products.length})
          </h3>
          {products.some((p) => p.category !== 'produtos_digitais') && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <RefreshCw className="h-3.5 w-3.5" />
              Actualize o stock sempre que vender ou repor mercadoria
            </span>
          )}
        </div>

        {(() => {
          const physicalProducts = products.filter(
            (p) => p.category !== 'produtos_digitais'
          );
          const outOfStockCount = physicalProducts.filter((p) => p.stock <= 0).length;
          const lowStockCount = physicalProducts.filter(
            (p) => p.stock > 0 && p.stock <= 5
          ).length;

          if (physicalProducts.length > 0 && (outOfStockCount > 0 || lowStockCount > 0)) {
            return (
              <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Atenção à disponibilidade da loja: </span>
                  {outOfStockCount > 0 && (
                    <span>{outOfStockCount} produto(s) esgotado(s). </span>
                  )}
                  {lowStockCount > 0 && (
                    <span>{lowStockCount} produto(s) com stock reduzido (≤ 5). </span>
                  )}
                  Actualize a quantidade e unidade de medida diretamente nos cartões abaixo.
                </div>
              </div>
            );
          }
          return null;
        })()}

        {products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-dashed border-[#D4D4D0]">
            <Package className="h-10 w-10 text-[#A3A3A3] mx-auto mb-3" />
            <p className="font-display text-base font-semibold text-[#141413]">
              Ainda não tem produtos publicados.
            </p>
            <p className="text-sm text-[#525252] mt-1">
              Clique em «Novo Produto» para cadastrar artigos em qualquer uma das 6 categorias nacionais.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const isProdDigital = product.category === 'produtos_digitais';
              const isEditingThis = editingProductId === product.id;
              const isUpdatingThis = updatingProductId === product.id;
              const resolvedProdUnit =
                product.stockUnit ||
                getSuggestedUnitForProduct(product.category, product.subcategory);
              const prodUnitOptions = getUnitsForCategory(product.category);
              const feedback =
                productUpdateFeedback?.productId === product.id
                  ? productUpdateFeedback
                  : null;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-[#E5E5E3] overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F2F0EC]">
                    <img
                      src={product.imageUrl || getDefaultCoverByCategory(product.category)}
                      alt={product.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getDefaultCoverByCategory(product.category);
                      }}
                      className="object-cover w-full h-full"
                      referrerPolicy="no-referrer"
                    />
                    {!isProdDigital && (
                      <span
                        className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs tabular-nums ${
                          product.stock <= 0
                            ? 'bg-red-600 text-white'
                            : product.stock <= 5
                            ? 'bg-amber-400 text-gray-900'
                            : 'bg-white/95 text-[#15803D] border border-emerald-200'
                        }`}
                      >
                        {product.stock <= 0
                          ? 'Esgotado (0)'
                          : formatStockWithUnit(
                              product.stock,
                              resolvedProdUnit,
                              product.category
                            )}
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex flex-col flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#737373] mb-1 truncate">
                      {product.subcategory} · {product.province}
                    </p>
                    <h4 className="font-display text-base font-semibold text-[#141413] line-clamp-2 leading-snug">
                      {product.title}
                    </h4>

                    <div className="mt-3 pt-3 flex items-center justify-between text-xs border-t border-[#F2F0EC]">
                      <span className="text-sm font-bold text-[#141413] tabular-nums">
                        {formatCurrency(product.price)}
                        {!isProdDigital && (
                          <span className="text-[11px] font-normal text-gray-500 ml-1">
                            / {formatUnitLabel(resolvedProdUnit, 1)}
                          </span>
                        )}
                      </span>
                      <span className="text-[#525252] font-semibold tabular-nums">
                        {isProdDigital
                          ? 'Digital'
                          : formatStockWithUnit(
                              product.stock,
                              resolvedProdUnit,
                              product.category
                            )}
                      </span>
                    </div>

                    {!isProdDigital && onUpdateProduct && (
                      <div className="mt-3 pt-3 border-t border-gray-100 space-y-2.5">
                        {isEditingThis ? (
                          <form
                            onSubmit={(e) => handleSaveInlineProductUpdate(e, product)}
                            className="space-y-2.5 bg-[#F4F7F5] p-3 rounded-lg border border-emerald-200"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                  Quantidade
                                </label>
                                <input
                                  type="number"
                                  required
                                  min="0"
                                  step={
                                    isFractionalUnit(
                                      editStockUnit === '__custom__'
                                        ? editCustomUnit
                                        : editStockUnit
                                    )
                                      ? 'any'
                                      : '1'
                                  }
                                  value={editStockValue}
                                  onChange={(e) => setEditStockValue(e.target.value)}
                                  className="w-full px-2.5 py-1.5 text-xs font-bold border border-gray-300 rounded-md bg-white tabular-nums focus:outline-none focus:border-[#15803D]"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                  Unidade
                                </label>
                                <select
                                  value={editStockUnit}
                                  onChange={(e) => setEditStockUnit(e.target.value)}
                                  className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded-md bg-white focus:outline-none focus:border-[#15803D]"
                                >
                                  {prodUnitOptions.map((u) => (
                                    <option key={u.id} value={u.id}>
                                      {u.id}
                                    </option>
                                  ))}
                                  <option value="__custom__">Outra...</option>
                                </select>
                              </div>
                            </div>

                            {editStockUnit === '__custom__' && (
                              <input
                                type="text"
                                required
                                value={editCustomUnit}
                                onChange={(e) => setEditCustomUnit(e.target.value)}
                                placeholder="Unidade (ex: saco 50kg)"
                                className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md bg-white focus:outline-none focus:border-[#15803D]"
                              />
                            )}

                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                                Preço (Kz)
                              </label>
                              <input
                                type="number"
                                required
                                min="0"
                                value={editPriceValue}
                                onChange={(e) => setEditPriceValue(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs border border-gray-300 rounded-md bg-white tabular-nums focus:outline-none focus:border-[#15803D]"
                              />
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="submit"
                                disabled={isUpdatingThis}
                                className="flex-1 py-1.5 rounded-md bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] disabled:opacity-60"
                              >
                                {isUpdatingThis ? 'A guardar...' : 'Guardar'}
                              </button>
                              <button
                                type="button"
                                disabled={isUpdatingThis}
                                onClick={() => setEditingProductId(null)}
                                className="px-2.5 py-1.5 rounded-md border border-gray-300 bg-white text-gray-700 text-xs font-semibold"
                              >
                                Cancelar
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-gray-200 rounded-lg overflow-hidden bg-[#FAFAF8]">
                              <button
                                type="button"
                                disabled={isUpdatingThis || product.stock <= 0}
                                onClick={() => handleQuickAdjustStock(product, -1)}
                                className="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                                title="Reduzir stock"
                              >
                                −
                              </button>
                              <span className="px-2 text-[11px] font-bold text-gray-800 tabular-nums">
                                {Number(product.stock)} {formatUnitLabel(resolvedProdUnit, Number(product.stock))}
                              </span>
                              <button
                                type="button"
                                disabled={isUpdatingThis}
                                onClick={() => handleQuickAdjustStock(product, 1)}
                                className="px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-200 disabled:opacity-40"
                                title="Aumentar stock"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => openInlineStockEditor(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#15803D]/10 text-[#15803D] text-xs font-bold hover:bg-[#15803D] hover:text-white transition-colors"
                            >
                              <Pencil className="h-3 w-3" />
                              Atualizar
                            </button>
                          </div>
                        )}

                        {feedback && (
                          <p
                            className={`text-[11px] font-semibold ${
                              feedback.type === 'error' ? 'text-red-600' : 'text-[#15803D]'
                            }`}
                          >
                            {feedback.message}
                          </p>
                        )}
                      </div>
                    )}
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
        userRole="vendedor"
      />
    </div>
  );
}
