export type SizeType = 'letter' | 'number';

export interface ProductColor {
  name: string;
  hex: string;
  image?: string;
}

export interface ProductSpecs {
  technology?: string;
  material?: string;
  fit?: string;
  features?: string;
  care?: string;
  origin?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  price: number;
  images: string[];
  colors: ProductColor[];
  sizeType: SizeType;
  sizes: string[];
  stock: number;
  soldCount: number;
  rating: number;
  reviewCount: number;
  isNew: boolean;
  isFeatured: boolean;
  active: boolean;
  description: string;
  specs: ProductSpecs;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInfo {
  slug: string;
  name: string;
  group: string;
  banner: string;
  subtitle: string;
  sortOrder?: number;
  productCount?: number;
}

export interface CategoryPayload {
  slug?: string;
  name: string;
  group: string;
  banner: string;
  subtitle: string;
  sortOrder?: number;
}

export interface CategoryStat {
  slug: string;
  name: string;
  count: number;
  stock: number;
}

export interface AdminStats {
  total: number;
  active: number;
  hidden: number;
  lowStock: number;
  dbEngine?: string;
  mediaCount?: number;
  categories?: CategoryStat[];
}
