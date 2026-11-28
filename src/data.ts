import { Product, ProductCategory, UserRegistration } from './types';
import { STORE_MEDIA } from './assets/media';

export const mockProducts: Product[] = [
  {
    id: 'km-tec-01',
    title: 'Kit Smartphone 128GB & Auscultadores Studio',
    description:
      'Smartphone Android 128GB desbloqueado acompanhado de auscultadores sem fios de alta definição. Garantia nacional e entrega imediata em Luanda.',
    price: 245000,
    originalPrice: 290000,
    featured: true,
    category: 'tecnologia',
    subcategory: 'Smartphones e Tablets',
    imageUrl: STORE_MEDIA.tecnologia,
    images: [STORE_MEDIA.tecnologia, STORE_MEDIA.heroStorefront],
    stock: 14,
    stockUnit: 'kit',
    province: 'Luanda',
    municipality: 'Talatona',
    vendor: 'TechBanda Angola',
    rating: 4.9,
    reviews: 38,
  },
  {
    id: 'km-agr-02',
    title: 'Cesta de Hortícolas Frescas & Café do Planalto',
    description:
      'Cabaz colhido na hora com mangas frescas, ginguba/gindungo, folhas verdes selecionadas e café torrado artesanal de produção 100% angolana.',
    price: 12500,
    featured: true,
    category: 'agropecuaria',
    subcategory: 'Frutas e Hortícolas Frescas',
    imageUrl: STORE_MEDIA.agropecuaria,
    images: [STORE_MEDIA.agropecuaria],
    stock: 30,
    stockUnit: 'cesta',
    province: 'Huambo',
    municipality: 'Huambo Centro',
    vendor: 'Fazenda Planalto',
    rating: 4.8,
    reviews: 52,
  },
  {
    id: 'km-mod-03',
    title: 'Conjunto Linho Natural, Mocassins & Mala Tote',
    description:
      'Peças selecionadas com corte clássico em linho respirável, calçado em pele entrançada e mala estruturada ideal para o clima angolano.',
    price: 28000,
    originalPrice: 34000,
    featured: true,
    category: 'vestuario_moda',
    subcategory: 'Moda Masculina',
    imageUrl: STORE_MEDIA.vestuario_moda,
    images: [STORE_MEDIA.vestuario_moda],
    stock: 18,
    stockUnit: 'conjunto',
    province: 'Benguela',
    municipality: 'Lobito',
    vendor: 'Atelier Atlântico',
    rating: 4.7,
    reviews: 24,
  },
  {
    id: 'km-cos-04',
    title: 'Kit Sérum Botânico & Creme Hidratante Natural',
    description:
      'Conjunto completo de cuidados com a pele com óleo sérum em frasco âmbar, manteiga corporal nutritiva e pente artesanal em madeira.',
    price: 32000,
    featured: true,
    category: 'cosmetica_higiene',
    subcategory: 'Cuidados com a Pele',
    imageUrl: STORE_MEDIA.cosmetica_higiene,
    images: [STORE_MEDIA.cosmetica_higiene],
    stock: 22,
    stockUnit: 'kit',
    province: 'Luanda',
    municipality: 'Maianga',
    vendor: 'Essência Tropical AO',
    rating: 4.9,
    reviews: 41,
  },
  {
    id: 'km-com-05',
    title: 'Conjunto Cozinha Cerâmica & Chaleira Inox',
    description:
      'Panela em cerâmica fosca de alta durabilidade, chaleira em aço inoxidável com pega em madeira e panos de linho para cozinha moderna.',
    price: 46000,
    originalPrice: 58000,
    featured: true,
    category: 'comercio_geral',
    subcategory: 'Casa, Cozinha e Electrodomésticos',
    imageUrl: STORE_MEDIA.comercio_geral,
    images: [STORE_MEDIA.comercio_geral],
    stock: 9,
    stockUnit: 'conjunto',
    province: 'Huíla',
    municipality: 'Lubango',
    vendor: 'Casa Huíla',
    rating: 4.8,
    reviews: 19,
  },
  {
    id: 'km-dig-06',
    title: 'Curso Completo de Comércio Digital em Angola + E-book',
    description:
      'Formação prática em vídeo com guia em PDF incluído sobre vendas online, pagamentos em Kwanzas e gestão de negócios locais. Entrega automática imediata.',
    price: 18000,
    originalPrice: 36000,
    featured: true,
    category: 'produtos_digitais',
    subcategory: 'Cursos',
    imageUrl: STORE_MEDIA.produtos_digitais,
    images: [STORE_MEDIA.produtos_digitais],
    stock: 9999,
    province: 'Nacional (Entrega Digital)',
    vendor: 'Academia Kwanza',
    rating: 5.0,
    reviews: 64,
  },
];

export interface CategoryDefinition {
  id: ProductCategory;
  index: string;
  label: string;
  shortLabel: string;
  description: string;
  subcategories: string[];
}

export const MARKETPLACE_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'tecnologia',
    index: '01',
    label: 'Tecnologia e Electrónicos',
    shortLabel: 'Tecnologia',
    description: 'Smartphones, computadores, áudio, periféricos e soluções de energia.',
    subcategories: [
      'Smartphones e Tablets',
      'Computadores e Portáteis',
      'Acessórios e Periféricos',
      'Áudio, TV e Electrónica',
      'Redes e Energia Solar',
    ],
  },
  {
    id: 'agropecuaria',
    index: '02',
    label: 'Produtos do Campo e Agropecuária',
    shortLabel: 'Campo & Agro',
    description: 'Colheitas frescas, cereais, café, mel, ovos, carnes e insumos agrícolas.',
    subcategories: [
      'Cereais, Raízes e Tubérculos',
      'Frutas e Hortícolas Frescas',
      'Carnes, Ovos e Lacticínios',
      'Café, Mel e Especiarias',
      'Sementes, Insumos e Equipamentos',
    ],
  },
  {
    id: 'comercio_geral',
    index: '03',
    label: 'Comércio Geral',
    shortLabel: 'Comércio Geral',
    description: 'Mercearia, utilidades domésticas, construção, escritório e automóvel.',
    subcategories: [
      'Mercearia e Alimentação',
      'Casa, Cozinha e Electrodomésticos',
      'Ferramentas e Construção',
      'Papelaria e Escritório',
      'Automóvel e Peças',
    ],
  },
  {
    id: 'cosmetica_higiene',
    index: '04',
    label: 'Cosmética e Higiene',
    shortLabel: 'Cosmética',
    description: 'Cuidados de pele, cabelos e tranças, perfumaria e higiene diária.',
    subcategories: [
      'Cuidados com a Pele',
      'Cabelos e Tranças',
      'Perfumaria e Fragrâncias',
      'Higiene Pessoal e Banho',
      'Maquilhagem e Beleza',
    ],
  },
  {
    id: 'vestuario_moda',
    index: '05',
    label: 'Vestuário e Moda',
    shortLabel: 'Moda',
    description: 'Moda feminina e masculina, calçado, acessórios e tecidos africanos.',
    subcategories: [
      'Moda Feminina',
      'Moda Masculina',
      'Calçado e Ténis',
      'Bolsas, Mochilas e Acessórios',
      'Moda Africana e Tecidos',
    ],
  },
  {
    id: 'produtos_digitais',
    index: '06',
    label: 'Produtos Digitais',
    shortLabel: 'Digitais',
    description: 'Vídeos, e-books, cursos, aplicativos e softwares com entrega automática.',
    subcategories: [
      'Vídeos',
      'E-books',
      'Cursos',
      'Aplicativos',
      'Softwares',
    ],
  },
];

export interface ProductUnitOption {
  id: string;
  label: string;
  plural: string;
  allowDecimals?: boolean;
}

export const PRODUCT_UNITS_BY_CATEGORY: Record<
  Exclude<ProductCategory, 'produtos_digitais'>,
  ProductUnitOption[]
> = {
  tecnologia: [
    { id: 'unidade', label: 'Unidade', plural: 'unidades' },
    { id: 'kit', label: 'Kit / Conjunto', plural: 'kits' },
    { id: 'caixa', label: 'Caixa', plural: 'caixas' },
    { id: 'par', label: 'Par', plural: 'pares' },
    { id: 'metro', label: 'Metro (m)', plural: 'metros', allowDecimals: true },
    { id: 'embalagem', label: 'Embalagem', plural: 'embalagens' },
  ],
  agropecuaria: [
    { id: 'kg', label: 'Quilograma (kg)', plural: 'kg', allowDecimals: true },
    { id: 'saco', label: 'Saco', plural: 'sacos' },
    { id: 'caixa', label: 'Caixa', plural: 'caixas' },
    { id: 'cesta', label: 'Cesta / Cabaz', plural: 'cestas' },
    { id: 'molho', label: 'Molho / Feixe', plural: 'molhos' },
    { id: 'dúzia', label: 'Dúzia', plural: 'dúzias' },
    { id: 'litro', label: 'Litro (L)', plural: 'litros', allowDecimals: true },
    { id: 'frasco', label: 'Frasco / Pote', plural: 'frascos' },
    { id: 'g', label: 'Grama (g)', plural: 'g', allowDecimals: true },
    { id: 'tonelada', label: 'Tonelada (t)', plural: 'toneladas', allowDecimals: true },
    { id: 'unidade', label: 'Unidade', plural: 'unidades' },
  ],
  comercio_geral: [
    { id: 'unidade', label: 'Unidade', plural: 'unidades' },
    { id: 'caixa', label: 'Caixa', plural: 'caixas' },
    { id: 'embalagem', label: 'Embalagem / Pacote', plural: 'embalagens' },
    { id: 'kg', label: 'Quilograma (kg)', plural: 'kg', allowDecimals: true },
    { id: 'litro', label: 'Litro (L)', plural: 'litros', allowDecimals: true },
    { id: 'saco', label: 'Saco', plural: 'sacos' },
    { id: 'fardo', label: 'Fardo / Grade', plural: 'fardos' },
    { id: 'conjunto', label: 'Conjunto', plural: 'conjuntos' },
    { id: 'par', label: 'Par', plural: 'pares' },
    { id: 'metro', label: 'Metro (m)', plural: 'metros', allowDecimals: true },
    { id: 'dúzia', label: 'Dúzia', plural: 'dúzias' },
  ],
  cosmetica_higiene: [
    { id: 'frasco', label: 'Frasco / Tubo', plural: 'frascos' },
    { id: 'unidade', label: 'Unidade', plural: 'unidades' },
    { id: 'ml', label: 'Mililitro (ml)', plural: 'ml', allowDecimals: true },
    { id: 'litro', label: 'Litro (L)', plural: 'litros', allowDecimals: true },
    { id: 'embalagem', label: 'Embalagem / Pacote', plural: 'embalagens' },
    { id: 'kit', label: 'Kit / Conjunto', plural: 'kits' },
    { id: 'caixa', label: 'Caixa', plural: 'caixas' },
    { id: 'g', label: 'Grama (g)', plural: 'g', allowDecimals: true },
  ],
  vestuario_moda: [
    { id: 'peça', label: 'Peça', plural: 'peças' },
    { id: 'par', label: 'Par (Calçado / Meias)', plural: 'pares' },
    { id: 'conjunto', label: 'Conjunto', plural: 'conjuntos' },
    { id: 'metro', label: 'Metro (Tecido / Pano)', plural: 'metros', allowDecimals: true },
    { id: 'unidade', label: 'Unidade', plural: 'unidades' },
    { id: 'caixa', label: 'Caixa', plural: 'caixas' },
  ],
};

export function getUnitsForCategory(category: ProductCategory): ProductUnitOption[] {
  if (category === 'produtos_digitais') return [];
  return PRODUCT_UNITS_BY_CATEGORY[category] || PRODUCT_UNITS_BY_CATEGORY.comercio_geral;
}

export function getSuggestedUnitForProduct(
  category: ProductCategory,
  subcategory?: string
): string {
  if (category === 'produtos_digitais') return 'digital';
  const sub = (subcategory || '').toLowerCase();

  if (category === 'agropecuaria') {
    if (sub.includes('sementes') || sub.includes('insumos')) return 'saco';
    return 'kg';
  }
  if (category === 'cosmetica_higiene') {
    if (sub.includes('cabelos')) return 'embalagem';
    if (sub.includes('maquilhagem')) return 'unidade';
    return 'frasco';
  }
  if (category === 'vestuario_moda') {
    if (sub.includes('calçado') || sub.includes('ténis')) return 'par';
    if (sub.includes('tecidos')) return 'metro';
    if (sub.includes('bolsas') || sub.includes('mochilas')) return 'unidade';
    return 'peça';
  }
  if (category === 'comercio_geral') {
    if (sub.includes('mercearia') || sub.includes('alimentação')) return 'kg';
    if (sub.includes('papelaria')) return 'caixa';
    return 'unidade';
  }
  return 'unidade';
}

const INVARIANT_UNITS = new Set(['kg', 'g', 'mg', 'ml', 'l', 'm', 'cm', 'mm', 'digital']);
const IRREGULAR_PLURALS: Record<string, string> = {
  unidade: 'unidades',
  saco: 'sacos',
  caixa: 'caixas',
  cesta: 'cestas',
  molho: 'molhos',
  dúzia: 'dúzias',
  duzia: 'dúzias',
  litro: 'litros',
  frasco: 'frascos',
  tonelada: 'toneladas',
  kit: 'kits',
  par: 'pares',
  metro: 'metros',
  embalagem: 'embalagens',
  fardo: 'fardos',
  conjunto: 'conjuntos',
  peça: 'peças',
  peca: 'peças',
  resma: 'resmas',
  pano: 'panos',
  bandeja: 'bandejas',
  jogo: 'jogos',
};

export function isFractionalUnit(unit?: string): boolean {
  const normalized = (unit || '').trim().toLowerCase();
  return (
    normalized === 'kg' ||
    normalized === 'g' ||
    normalized === 'litro' ||
    normalized === 'ml' ||
    normalized === 'metro' ||
    normalized === 'tonelada'
  );
}

export function formatUnitLabel(unit: string | undefined, quantity: number): string {
  const clean = (unit || 'unidade').trim();
  const lower = clean.toLowerCase();
  if (INVARIANT_UNITS.has(lower)) {
    return clean;
  }
  if (quantity === 1) {
    return clean;
  }
  if (IRREGULAR_PLURALS[lower]) {
    return IRREGULAR_PLURALS[lower];
  }
  if (lower.endsWith('s')) {
    return clean;
  }
  if (lower.endsWith('m')) {
    return `${clean.slice(0, -1)}ns`;
  }
  return `${clean}s`;
}

export function formatStockWithUnit(
  stock: number,
  unit?: string,
  category?: ProductCategory
): string {
  if (category === 'produtos_digitais') {
    return 'Entrega automática';
  }
  const qty = Number(stock) || 0;
  const resolvedUnit =
    unit && unit.trim() && unit.trim().toLowerCase() !== 'digital'
      ? unit.trim()
      : category
      ? getSuggestedUnitForProduct(category)
      : 'unidade';
  const formattedQty = Number.isInteger(qty)
    ? String(qty)
    : qty.toLocaleString('pt-PT', { maximumFractionDigits: 2 });
  return `${formattedQty} ${formatUnitLabel(resolvedUnit, qty)}`;
}

export const ANGOLA_PROVINCES: string[] = [
  'Luanda',
  'Benguela',
  'Huambo',
  'Huíla',
  'Cabinda',
  'Cuanza Sul',
  'Cuanza Norte',
  'Malanje',
  'Uíge',
  'Zaire',
  'Bengo',
  'Bié',
  'Cunene',
  'Cuando Cubango',
  'Lunda Norte',
  'Lunda Sul',
  'Moxico',
  'Namibe',
];

export const ANGOLA_MUNICIPALITIES: Record<string, string[]> = {
  Luanda: [
    'Luanda',
    'Talatona',
    'Kilamba Kiaxi',
    'Belas',
    'Viana',
    'Cacuaco',
    'Cazenga',
    'Ícolo e Bengo',
    'Quiçama',
  ],
  Benguela: [
    'Benguela',
    'Lobito',
    'Catumbela',
    'Baía Farta',
    'Cubal',
    'Ganda',
    'Balombo',
    'Bocoio',
    'Caimbambo',
    'Chongorói',
  ],
  Huambo: [
    'Huambo',
    'Caála',
    'Bailundo',
    'Catchiungo',
    'Ecunha',
    'Londuimbali',
    'Longonjo',
    'Mungo',
    'Ucuma',
    'Chicala-Choloanga',
    'Chinjenje',
  ],
  Huíla: [
    'Lubango',
    'Humpata',
    'Chibia',
    'Matala',
    'Caconda',
    'Caluquembe',
    'Quipungo',
    'Quilengues',
    'Chicomba',
    'Jamba',
    'Cacula',
    'Chiange',
    'Chipindo',
    'Cuvango',
  ],
  Cabinda: ['Cabinda', 'Cacongo', 'Buco-Zau', 'Belize'],
  'Cuanza Sul': [
    'Sumbe',
    'Porto Amboim',
    'Gabela (Amboim)',
    'Waku Kungo (Cela)',
    'Quibala',
    'Libolo',
    'Seles',
    'Conda',
    'Ebo',
    'Mussende',
    'Quilenda',
    'Cassongue',
  ],
  'Cuanza Norte': [
    'Cazengo (Ndalatando)',
    'Cambambe (Dondo)',
    'Ambaca',
    'Banga',
    'Bolongongo',
    'Bula Atumba',
    'Golungo Alto',
    'Gonguembo',
    'Lucala',
    'Quiculungo',
    'Samba Cajú',
  ],
  Malanje: [
    'Malanje',
    'Cacuso',
    'Calandula',
    'Cangandala',
    'Cambundi-Catembo',
    'Caombo',
    'Cuaba Nzoji',
    'Cunda-Dia-Baze',
    'Luquembo',
    'Marimba',
    'Massango',
    'Mucari',
    'Quela',
    'Quirima',
  ],
  Uíge: [
    'Uíge',
    'Negage',
    'Maquela do Zombo',
    'Sanza Pombo',
    'Damba',
    'Bembe',
    'Puri',
    'Quitexe',
    'Songo',
    'Bungo',
    'Ambuíla',
    'Alto Cauale',
    'Mucaba',
    'Quimbele',
    'Milunga',
    'Buengas',
  ],
  Zaire: ['Mbanza Kongo', 'Soyo', 'Nzeto', 'Tomboco', 'Cuimba', 'Nóqui'],
  Bengo: ['Dande (Caxito)', 'Ambriz', 'Bula Atumba', 'Dembos', 'Nambuangongo', 'Pango Aluquém'],
  Bié: [
    'Cuíto',
    'Andulo',
    'Camacupa',
    'Catabola',
    'Chinguar',
    'Chitembo',
    'Cuemba',
    'Cunhinga',
    'Nharea',
  ],
  Cunene: ['Cuanhama (Ondjiva)', 'Cahama', 'Curoca', 'Cuvelai', 'Namacunde', 'Ombadja'],
  'Cuando Cubango': [
    'Menongue',
    'Cuito Cuanavale',
    'Calai',
    'Cuangar',
    'Cuchi',
    'Dirico',
    'Mavinga',
    'Nancova',
    'Rivungo',
  ],
  'Lunda Norte': [
    'Chitato (Dundo)',
    'Cambulo',
    'Capenda-Camulemba',
    'Caungula',
    'Cuango',
    'Cuílo',
    'Lóvua',
    'Lubalo',
    'Lucapa',
    'Xá-Muteba',
  ],
  'Lunda Sul': ['Saurimo', 'Cacolo', 'Dala', 'Muconda'],
  Moxico: [
    'Moxico (Luena)',
    'Alto Zambeze',
    'Bundas',
    'Camanongue',
    'Cameia',
    'Léua',
    'Luacano',
    'Luau',
    'Luchazes',
  ],
  Namibe: ['Moçâmedes', 'Tômbwa', 'Bibala', 'Camucuio', 'Virei'],
};

export function getMunicipalitiesByProvince(province: string): string[] {
  return ANGOLA_MUNICIPALITIES[province] || [];
}

export const DIGITAL_LOCATION_LABEL = 'Nacional (Entrega Digital)';

export function getCategoryById(id: ProductCategory): CategoryDefinition {
  return (
    MARKETPLACE_CATEGORIES.find((cat) => cat.id === id) || MARKETPLACE_CATEGORIES[0]
  );
}

export const formatCurrency = (value: number) => {
  const formatted = new Intl.NumberFormat('pt-AO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  return `${formatted} Kz`;
};

export const formatFileSize = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export function triggerDigitalDownload(product: Product) {
  if (product.digitalFile?.url) {
    const link = document.createElement('a');
    link.href = product.digitalFile.url;
    link.download = product.digitalFile.name || `${product.title}.bin`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  if (product.digitalFile?.externalUrl) {
    const link = document.createElement('a');
    link.href = product.digitalFile.externalUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  const receipt = [
    `KWANZA MARKET — ENTREGA DIGITAL AUTOMÁTICA`,
    `==========================================`,
    `Produto: ${product.title}`,
    `Subcategoria: ${product.subcategory}`,
    `Criador / Vendedor: ${product.vendor}`,
    `Link de acesso: ${product.videoUrl || 'Disponível na sua Área de Compras'}`,
    `Estado: Pagamento Confirmado & Acesso Libertado`,
  ].join('\n');

  const blob = new Blob([receipt], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${product.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-acesso.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ADMIN_EMAIL = 'bernardoariano@gmail.com';
export const REGISTRATIONS_STORAGE_KEY = 'kwanza_market_registrations_v1';

export function normalizeAngolaDigits(raw?: string | null): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00244')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && digits.startsWith('9')) {
    digits = `244${digits}`;
  }
  return digits;
}

export function formatTelHref(rawPhone?: string | null): string | null {
  const digits = normalizeAngolaDigits(rawPhone);
  if (!digits) return null;
  return `tel:+${digits}`;
}

export function formatWhatsAppHref(
  rawWhatsapp?: string | null,
  message?: string
): string | null {
  const digits = normalizeAngolaDigits(rawWhatsapp);
  if (!digits) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function buildVendorShareUrl(vendorName: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://kwanzamarket.ao';
  return `${origin}/?loja=${encodeURIComponent(vendorName.trim())}`;
}

export const LUANDA_CENTER = { lat: -8.8383, lng: 13.2344 };
export const ANGOLA_CENTER = { lat: -11.2027, lng: 17.8739 };

export const ANGOLA_PROVINCE_COORDS: Record<string, { lat: number; lng: number }> = {
  Luanda: { lat: -8.8383, lng: 13.2344 },
  Benguela: { lat: -12.5763, lng: 13.4055 },
  Huambo: { lat: -12.7761, lng: 15.7392 },
  Huíla: { lat: -14.9172, lng: 13.4925 },
  Cabinda: { lat: -5.55, lng: 12.2 },
  'Cuanza Sul': { lat: -11.2056, lng: 13.8417 },
  'Cuanza Norte': { lat: -9.3, lng: 14.9167 },
  Malanje: { lat: -9.5402, lng: 16.341 },
  Uíge: { lat: -7.6087, lng: 15.0613 },
  Zaire: { lat: -6.2697, lng: 14.2401 },
  Bengo: { lat: -8.5785, lng: 13.6643 },
  Bié: { lat: -12.3833, lng: 16.9333 },
  Cunene: { lat: -17.0667, lng: 15.7333 },
  'Cuando Cubango': { lat: -14.6585, lng: 17.691 },
  'Lunda Norte': { lat: -7.3733, lng: 20.8347 },
  'Lunda Sul': { lat: -9.65, lng: 20.3917 },
  Moxico: { lat: -11.7833, lng: 19.9167 },
  Namibe: { lat: -15.1961, lng: 12.1522 },
};

export function calculateDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    2 *
    Math.atan2(
      Math.sqrt(
        sinDLat * sinDLat +
          Math.cos((a.lat * Math.PI) / 180) *
            Math.cos((b.lat * Math.PI) / 180) *
            sinDLng *
            sinDLng
      ),
      Math.sqrt(
        1 -
          (sinDLat * sinDLat +
            Math.cos((a.lat * Math.PI) / 180) *
              Math.cos((b.lat * Math.PI) / 180) *
              sinDLng *
              sinDLng)
      )
    );
  return R * c;
}

export const INITIAL_REGISTRATIONS: UserRegistration[] = [
  {
    id: 'reg-admin-01',
    name: 'Bernardo Ariano',
    email: ADMIN_EMAIL,
    phone: '+244 923 000 001',
    whatsapp: '+244 923 000 001',
    role: 'admin',
    status: 'approved',
    location: {
      lat: -8.8147,
      lng: 13.2302,
      address: 'Ingombota, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Ingombota',
    },
    createdAt: '2026-01-10T09:00:00.000Z',
    reviewedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'reg-vend-01',
    name: 'Mateus Domingos',
    email: 'vendas@techbanda.ao',
    phone: '+244 924 110 220',
    whatsapp: '+244 924 110 220',
    role: 'vendedor',
    vendorName: 'TechBanda Angola',
    categoryFocus: 'tecnologia',
    status: 'approved',
    location: {
      lat: -8.9186,
      lng: 13.1844,
      address: 'Talatona, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Talatona',
    },
    createdAt: '2026-02-02T10:30:00.000Z',
    reviewedAt: '2026-02-02T12:00:00.000Z',
  },
  {
    id: 'reg-vend-02',
    name: 'Helena Tchiyuka',
    email: 'campo@fazendaplanalto.ao',
    phone: '+244 931 205 440',
    whatsapp: '+244 931 205 440',
    role: 'vendedor',
    vendorName: 'Fazenda Planalto',
    categoryFocus: 'agropecuaria',
    status: 'approved',
    location: {
      lat: -12.7761,
      lng: 15.7392,
      address: 'Centro da Cidade, Huambo, Angola',
      province: 'Huambo',
      municipality: 'Huambo Centro',
    },
    createdAt: '2026-02-08T08:15:00.000Z',
    reviewedAt: '2026-02-08T11:20:00.000Z',
  },
  {
    id: 'reg-vend-03',
    name: 'Carlos Benguela',
    email: 'contacto@atelieratlantico.ao',
    phone: '+244 921 440 812',
    whatsapp: '+244 921 440 812',
    role: 'vendedor',
    vendorName: 'Atelier Atlântico',
    categoryFocus: 'vestuario_moda',
    status: 'approved',
    location: {
      lat: -12.3644,
      lng: 13.536,
      address: 'Lobito, Benguela, Angola',
      province: 'Benguela',
      municipality: 'Lobito',
    },
    createdAt: '2026-02-14T14:10:00.000Z',
    reviewedAt: '2026-02-14T16:45:00.000Z',
  },
  {
    id: 'reg-vend-04',
    name: 'Neusa Gaspar',
    email: 'ola@essenciatropical.ao',
    phone: '+244 926 551 903',
    whatsapp: '+244 926 551 903',
    role: 'vendedor',
    vendorName: 'Essência Tropical AO',
    categoryFocus: 'cosmetica_higiene',
    status: 'approved',
    location: {
      lat: -8.8368,
      lng: 13.2225,
      address: 'Maianga, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Maianga',
    },
    createdAt: '2026-02-18T11:00:00.000Z',
    reviewedAt: '2026-02-18T13:15:00.000Z',
  },
  {
    id: 'reg-vend-05',
    name: 'António Lubango',
    email: 'loja@casahuila.ao',
    phone: '+244 929 773 108',
    whatsapp: '+244 929 773 108',
    role: 'vendedor',
    vendorName: 'Casa Huíla',
    categoryFocus: 'comercio_geral',
    status: 'approved',
    location: {
      lat: -14.9172,
      lng: 13.4925,
      address: 'Lubango, Huíla, Angola',
      province: 'Huíla',
      municipality: 'Lubango',
    },
    createdAt: '2026-02-21T09:40:00.000Z',
    reviewedAt: '2026-02-21T15:00:00.000Z',
  },
  {
    id: 'reg-vend-06',
    name: 'Paulo Kwanza',
    email: 'suporte@academiakwanza.ao',
    phone: '+244 922 880 310',
    whatsapp: '+244 922 880 310',
    role: 'vendedor',
    vendorName: 'Academia Kwanza',
    categoryFocus: 'produtos_digitais',
    status: 'approved',
    location: {
      lat: -8.8495,
      lng: 13.2618,
      address: 'Kilamba Kiaxi, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Kilamba Kiaxi',
    },
    createdAt: '2026-02-25T16:20:00.000Z',
    reviewedAt: '2026-02-25T17:00:00.000Z',
  },
  {
    id: 'reg-comp-01',
    name: 'Ana Paula Manuel',
    email: 'anapaula.manuel@cliente.ao',
    phone: '+244 923 412 889',
    whatsapp: '+244 923 412 889',
    role: 'aluno',
    status: 'approved',
    location: {
      lat: -8.867,
      lng: 13.255,
      address: 'Benfica, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Benfica',
    },
    createdAt: '2026-03-01T10:15:00.000Z',
    reviewedAt: '2026-03-01T11:30:00.000Z',
  },
  {
    id: 'reg-comp-02',
    name: 'Francisco Chissonde',
    email: 'francisco.c@cliente.ao',
    phone: '+244 934 612 004',
    whatsapp: '+244 934 612 004',
    role: 'aluno',
    status: 'approved',
    location: {
      lat: -12.5763,
      lng: 13.4055,
      address: 'Praia Morena, Benguela, Angola',
      province: 'Benguela',
      municipality: 'Benguela',
    },
    createdAt: '2026-03-04T15:40:00.000Z',
    reviewedAt: '2026-03-04T17:10:00.000Z',
  },
  {
    id: 'reg-pend-01',
    name: 'Domingos Kiala',
    email: 'domingos@kwanzaagrosul.ao',
    phone: '+244 927 334 510',
    whatsapp: '+244 927 334 510',
    role: 'vendedor',
    vendorName: 'Kwanza Agro Sul',
    categoryFocus: 'agropecuaria',
    status: 'pending',
    location: {
      lat: -14.935,
      lng: 13.512,
      address: 'Bairro Comercial, Lubango, Huíla',
      province: 'Huíla',
      municipality: 'Lubango',
    },
    createdAt: '2026-11-26T09:15:00.000Z',
  },
  {
    id: 'reg-pend-02',
    name: 'Beatriz Ndongala',
    email: 'beatriz@modakizomba.ao',
    phone: '+244 938 119 742',
    whatsapp: '+244 938 119 742',
    role: 'vendedor',
    vendorName: 'Moda Kizomba Studio',
    categoryFocus: 'vestuario_moda',
    status: 'pending',
    location: {
      lat: -8.9035,
      lng: 13.3742,
      address: 'Viana, Luanda, Angola',
      province: 'Luanda',
      municipality: 'Viana',
    },
    createdAt: '2026-11-26T14:50:00.000Z',
  },
  {
    id: 'reg-pend-03',
    name: 'João Baptista Silva',
    email: 'joao.baptista@comprador.ao',
    phone: '+244 925 890 123',
    whatsapp: '+244 925 890 123',
    role: 'aluno',
    status: 'pending',
    location: {
      lat: -12.351,
      lng: 13.548,
      address: 'Restinga, Lobito, Benguela',
      province: 'Benguela',
      municipality: 'Lobito',
    },
    createdAt: '2026-11-27T08:05:00.000Z',
  },
  {
    id: 'reg-pend-04',
    name: 'Carla Mendes',
    email: 'carla.mendes@afiliados.ao',
    phone: '+244 941 220 980',
    whatsapp: '+244 941 220 980',
    role: 'afiliado',
    socialUrl: 'https://instagram.com/carlamendes.ao',
    status: 'pending',
    location: {
      lat: -12.785,
      lng: 15.729,
      address: 'Académico, Huambo, Angola',
      province: 'Huambo',
      municipality: 'Huambo',
    },
    createdAt: '2026-11-27T10:10:00.000Z',
  },
];

