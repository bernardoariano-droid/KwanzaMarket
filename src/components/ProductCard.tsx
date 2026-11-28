import React, { useState } from 'react';
import { ShoppingCart, Star, MapPin } from 'lucide-react';
import { Product } from '../types';
import { formatCurrency, formatStockWithUnit } from '../data';
import { getDefaultCoverByCategory } from '../assets/media';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart, onSelectProduct }: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const coverSrc =
    !imgFailed && product.imageUrl
      ? product.imageUrl
      : getDefaultCoverByCategory(product.category);

  const isDigital = product.category === 'produtos_digitais';
  const isOutOfStock = !isDigital && product.stock <= 0;
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  return (
    <article className="group bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#15803D] hover:shadow-md">
      {/* Eye-catching Product Image Frame */}
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100 text-left focus:outline-none"
      >
        <img
          src={coverSrc}
          alt={product.title}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
          referrerPolicy="no-referrer"
        />
        {discountPct && (
          <span className="absolute top-2.5 right-2.5 bg-[#15803D] text-white text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums shadow-xs">
            -{discountPct}%
          </span>
        )}
      </button>

      {/* Product Info */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 truncate">
            {product.subcategory} · {product.vendor}
          </p>
          {product.reviews > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-800 shrink-0 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {(Number(product.rating) || 0).toFixed(1)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display text-base font-bold text-gray-900 line-clamp-2 leading-snug group-hover:text-[#15803D] transition-colors">
            {product.title}
          </h3>
        </button>

        <p className="mt-1 text-xs sm:text-sm text-gray-600 line-clamp-2 leading-relaxed">
          {product.description}
        </p>

        {/* Location & Stock */}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
            <span className="truncate">
              {product.municipality ? `${product.municipality}, ${product.province}` : product.province}
            </span>
          </span>
          <span
            className={`shrink-0 font-semibold tabular-nums ${
              isOutOfStock
                ? 'text-red-600'
                : isDigital
                ? 'text-indigo-600'
                : 'text-[#15803D]'
            }`}
          >
            {isDigital
              ? 'Entrega automática'
              : isOutOfStock
              ? 'Esgotado'
              : `Stock: ${formatStockWithUnit(product.stock, product.stockUnit, product.category)}`}
          </span>
        </div>

        <div className="mt-auto pt-3.5 flex items-center justify-between gap-3 border-t border-gray-100">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-[#15803D] tabular-nums leading-tight">
              {formatCurrency(product.price)}
            </p>
            {product.originalPrice && product.originalPrice > product.price && (
              <p className="text-xs text-gray-400 line-through tabular-nums">
                {formatCurrency(product.originalPrice)}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors shrink-0"
            aria-label={`Adicionar ${product.title} ao carrinho`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {isOutOfStock ? 'Esgotado' : 'Comprar'}
          </button>
        </div>
      </div>
    </article>
  );
}
