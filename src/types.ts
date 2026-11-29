export type ProductCategory =
  | 'tecnologia'
  | 'agropecuaria'
  | 'comercio_geral'
  | 'cosmetica_higiene'
  | 'vestuario_moda'
  | 'produtos_digitais';

export type UserRole = 'aluno' | 'vendedor' | 'afiliado' | 'admin';

export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface GeoLocation {
  province: string;
  municipality?: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface DigitalFileAsset {
  name: string;
  size: number;
  mimeType: string;
  url: string;
  externalUrl?: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  videoUrl: string;
  fileName?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface ProductIbanEntry {
  bank: string;
  iban: string;
  holder?: string;
}

export interface ProductPaymentInfo {
  ibans: ProductIbanEntry[];
  expressNumber?: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  featured?: boolean;
  category: ProductCategory;
  subcategory: string;
  imageUrl: string;
  images?: string[];
  stock: number;
  stockUnit?: string;
  updatedAt?: string;
  province: string;
  municipality?: string;
  digitalFile?: DigitalFileAsset;
  courseModules?: CourseModule[];
  videoUrl?: string;
  paymentInfo?: ProductPaymentInfo;
  sellerRegId?: string;
  vendor: string;
  rating: number;
  reviews: number;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface UserRegistration {
  id: string;
  name: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  role: UserRole;
  vendorName?: string;
  categoryFocus?: ProductCategory;
  socialUrl?: string;
  status: RegistrationStatus;
  location: GeoLocation;
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  role: UserRole;
  vendorName?: string;
  status: RegistrationStatus;
  location?: GeoLocation;
}

export type PaymentMethod =
  | 'express'
  | 'referencia'
  | 'transferencia'
  | 'paypay'
  | 'visa';

export interface MarketplaceOrder {
  id: string;
  orderCode: string;
  buyerName: string;
  buyerEmail: string;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  deliveryLocation?: GeoLocation | null;
  items: CartItem[];
  status: 'confirmed' | 'delivered' | 'cancelled';
  digitalAuthorized?: boolean;
  digitalAuthorizedAt?: string;
  createdAt: string;
}

