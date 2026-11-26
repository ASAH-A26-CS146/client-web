import React, { useMemo, useState } from 'react';
import {
  Flower2,
  MessageSquare,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useCanvasContext } from '../../context/CanvasContext';
import { formatRupiah } from '../../utils/formatters';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Skeleton } from '../ui/skeleton';

export const KatalogView: React.FC = () => {
  const {
    catalogProducts,
    isCatalogLoading,
    catalogError,
    reloadCatalog,
    setActiveRoute,
    setSelectedKatalogProduct,
  } = useCanvasContext();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});

  const handleImageError = (productId: string) => {
    setFailedImageIds((prev) => ({ ...prev, [productId]: true }));
  };

  const filterCategories = useMemo(() => {
    const dynamicCategories = Array.from(
      new Set(
        catalogProducts
          .map((p) => p.category?.trim())
          .filter((cat): cat is string => Boolean(cat))
      )
    );
    return ['Semua', ...dynamicCategories];
  }, [catalogProducts]);

  const filteredProducts = useMemo(() => {
    return catalogProducts.filter((prod) => {
      const matchesCategory =
        selectedCategory === 'Semua' ||
        prod.category.toLowerCase() === selectedCategory.toLowerCase() ||
        prod.tags.some(
          (t) => t.toLowerCase() === selectedCategory.toLowerCase()
        ) ||
        prod.occasion.some(
          (o) => o.toLowerCase() === selectedCategory.toLowerCase()
        );

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.shortDescription.toLowerCase().includes(q) ||
        prod.category.toLowerCase().includes(q) ||
        prod.flowersIncluded.some((f) => f.name.toLowerCase().includes(q))
      );
    });
  }, [catalogProducts, searchQuery, selectedCategory]);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-transparent text-foreground pb-6 select-text">
      {/* Top Filter & Search Sticky Bar (8pt grid px-4 sm:px-6) */}
      <div className="sticky top-0 z-20 bg-transparent backdrop-blur-md border-b border-border/60 px-4 sm:px-6 py-3">
        <div className="max-w-6xl mx-auto space-y-2.5">
          {/* Search Input (14px) + AI ChatBot Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Cari buket bunga..."
                className="h-10 sm:h-11 w-full pl-9 pr-9 rounded-md text-[14px] bg-card shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="w-7 h-7 rounded-md text-muted-foreground hover:text-foreground absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setActiveRoute('chatbot')}
              title="Konsultasi AI ChatBot"
              aria-label="Konsultasi AI ChatBot"
              className="h-10 w-10 p-0 sm:h-11 sm:w-auto sm:px-4 rounded-md bg-card shadow-2xs text-xs sm:text-sm shrink-0"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">AI ChatBot</span>
            </Button>
          </div>

          {/* Dynamic Category Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {filterCategories.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => setSelectedCategory(category)}
                  className="h-8 px-3 rounded-md text-xs whitespace-nowrap shrink-0"
                >
                  {category}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Product Grid Container (8pt padding px-4 py-4 sm:px-6 sm:py-6) */}
      <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 sm:py-6">
        {isCatalogLoading ? (
          <div
            aria-busy="true"
            aria-label="Memuat katalog produk"
            className="grid grid-cols-2 sm:grid-cols-2 tablet-landscape:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="rounded-lg p-2.5 space-y-2.5">
                <Skeleton className="aspect-[4/5] w-full rounded-md" />
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-4 w-1/2 rounded-md" />
              </Card>
            ))}
          </div>
        ) : catalogError ? (
          <Card className="bg-destructive/10 rounded-lg border-destructive/30 p-6 text-center my-6 max-w-md mx-auto">
            <p className="text-sm text-foreground leading-relaxed">
              {catalogError}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={reloadCatalog}
              className="mt-4 rounded-md"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Coba lagi</span>
            </Button>
          </Card>
        ) : filteredProducts.length === 0 ? (
          <Card className="rounded-lg p-10 text-center my-6">
            <ShoppingBag className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <h3 className="text-sm font-medium text-foreground">
              Produk tidak ditemukan
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Coba kata kunci lain atau pilih kategori Semua.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Semua');
              }}
              className="mt-4 rounded-md"
            >
              Tampilkan semua buket
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 tablet-landscape:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const finalPrice = product.discountPrice ?? product.price;
              const hasDiscount =
                product.discountPrice !== null &&
                product.discountPrice < product.price;

              return (
                <Card
                  key={product.id}
                  onClick={() => setSelectedKatalogProduct(product)}
                  className="group rounded-lg border border-border bg-card shadow-xs hover:shadow-sm hover:border-primary/35 p-2 sm:p-2.5 transition-all duration-200 flex flex-col cursor-pointer"
                >
                  <div className="aspect-[4/5] w-full rounded-md bg-muted overflow-hidden">
                    {product.imageUrl && !failedImageIds[product.id] ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        loading="lazy"
                        onError={() => handleImageError(product.id)}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Flower2 className="w-8 h-8" />
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 px-1 pb-1 flex-1 flex flex-col justify-between gap-1.5">
                    <h3 className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
                      {product.name}
                    </h3>

                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {formatRupiah(finalPrice)}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs tabular-nums text-muted-foreground line-through">
                          {formatRupiah(product.price)}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
