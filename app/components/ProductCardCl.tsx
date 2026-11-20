'use client';

import Image from 'next/image';
import { MessageCircle, Package } from 'lucide-react';
import { Product } from '@/firebase/products';
import Swal from 'sweetalert2';

interface ProductCardClienteProps {
  producto: Product;
}

export default function ProductCardCl({ producto }: ProductCardClienteProps) {
  const hasImage = Boolean(producto.images?.[0]);
  const isLowStock = producto.stock <= 5 && producto.stock > 0;
  const isOutOfStock = producto.stock === 0;

  const handleAvailability = () => {
    if (isOutOfStock) return;

    Swal.fire({
      title: 'Consultar disponibilidad',
      text: `Pregunta al equipo por "${producto.title}".`,
      icon: 'info',
      background: '#ffffff',
      color: '#252720',
      iconColor: '#44483f',
      confirmButtonColor: '#252720',
      confirmButtonText: 'Entendido',
    });


  };

  return (
    <article className="catalog-product group">
      {/* Imagen */}
      <div className="catalog-product-image relative shrink-0 overflow-hidden">
        {hasImage ? (
          <Image
            src={producto.images[0]}
            alt={producto.title}
            fill
            sizes="(max-width: 760px) 48vw, (max-width: 1100px) 31vw, 24vw"
            className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[103%]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-black/15" />
          </div>
        )}

        {isLowStock && (
          <div className="absolute top-3 left-3">
            <span className="bg-[#e7edbd] text-[#252720] text-xs font-bold px-2 py-1 rounded-lg">
              ¡Pocas unidades!
            </span>
          </div>
        )}

        {isOutOfStock && (
          <div className="absolute top-3 left-3">
            <span className="bg-[#f2d4d0] text-[#6e211b] text-xs font-bold px-2 py-1 rounded-lg">
              Agotado
            </span>
          </div>
        )}
      </div>

      {/* Cuerpo */}
      <div className="catalog-product-body flex flex-col gap-2 px-3 pt-4 pb-3 flex-1">
        {/* Categoría */}
        <span className="catalog-product-category text-[11px] font-bold uppercase">
          {producto.category}
        </span>

        {/* Título completo sin truncar */}
        <h3 className="font-bold text-base leading-snug">
          {producto.title}
        </h3>

        {/* Footer: precio + botón carrito en la misma fila */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t">
          <span className="catalog-product-price font-extrabold text-lg">
            ${producto.price.toLocaleString()}
          </span>

          <button
            onClick={handleAvailability}
            disabled={isOutOfStock}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
              isOutOfStock
                ? 'bg-[#eceee8] text-[#96998f] cursor-not-allowed'
                : 'bg-[#252720] text-white hover:bg-[#3a3d34] hover:scale-[1.02] active:scale-[.98]'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            Consultar
          </button>
        </div>
      </div>
    </article>
  );
}