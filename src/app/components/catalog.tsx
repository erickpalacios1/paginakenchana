"use client";

import Image from "next/image";
import {
  CATEGORY_FILTERS,
  FANDOM_FILTERS,
} from "../data/kenchana";
import { PRODUCT_IMAGE_PATH, type ShopProduct } from "../lib/shop";
import Icon from "./icons";
import { useStore } from "./store-provider";

export default function Catalog({ products }: { products: ShopProduct[] }) {
  const {
    category,
    fandom,
    favorites,
    setCategory,
    setFandom,
    resetFilters,
    toggleFavorite,
    addToCart,
  } = useStore();

  const list = products.filter(
    (product) =>
      (category === "Todos" || product.category === category) &&
      (fandom === "Todos" || product.fandom === fandom),
  );

  const filtersActive = category !== "Todos" || fandom !== "Todos";

  return (
    <section id="productos" className="container section">
      <div className="head">
        <div>
          <p className="eyebrow">Todo para coleccionar</p>
          <h2 className="title serif">Nuestro catálogo</h2>
        </div>
        <p className="muted">
          Photocards, llaveros, acrylic stands, stickers y ropa para cada
          fandom.
        </p>
      </div>

      <div className="filters">
        <div className="frow">
          <span className="flabel">Categoría</span>
          <div className="chips">
            {CATEGORY_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={`chip ${category === value ? "active" : ""}`}
                onClick={() => setCategory(value)}
                aria-pressed={category === value}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div className="frow">
          <span className="flabel">Fandom</span>
          <div className="chips">
            {FANDOM_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={`chip ${fandom === value ? "active" : ""}`}
                onClick={() => setFandom(value)}
                aria-pressed={fandom === value}
              >
                {value}
              </button>
            ))}
          </div>
          {filtersActive && (
            <button className="clear" type="button" onClick={resetFilters}>
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className="grid">
        {list.map((product) => {
          const favorite = favorites.includes(product.id);
          const badgeClass =
            product.stock === 0 ? "out" : product.stock < 10 ? "low" : "";
          const badgeText =
            product.stock === 0
              ? "Agotado"
              : product.stock < 10
                ? `Solo quedan ${product.stock}`
                : "Nuevo";

          return (
            <article className="product" key={product.id}>
              <div className="card-img" style={{ background: product.color }}>
                <Image
                  src={product.image}
                  className={product.image.startsWith("/") ? "product-photo" : undefined}
                  unoptimized={product.image.startsWith(PRODUCT_IMAGE_PATH)}
                  alt={product.name}
                  width={400}
                  height={500}
                />
                <span className={`stock ${badgeClass}`}>{badgeText}</span>
                <button
                  className={`fav-btn ${favorite ? "on" : ""}`}
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  aria-label={`Guardar ${product.name}`}
                  aria-pressed={favorite}
                >
                  <Icon name="heart" />
                </button>
                <button
                  className="add-btn"
                  type="button"
                  onClick={() => addToCart(product)}
                >
                  {product.stock === 0
                    ? "Avísame cuando vuelva"
                    : "Agregar al carrito"}
                  <Icon name={product.stock === 0 ? "bell" : "plus"} />
                </button>
              </div>
              <div className="info">
                <div>
                  <small>
                    {product.category} · {product.fandom}
                  </small>
                  <h3>{product.name}</h3>
                </div>
                <b>{product.price}</b>
              </div>
            </article>
          );
        })}
      </div>

      {list.length === 0 && (
        <div className="empty">
          <p>
            <b>Aún no hay productos con estos filtros</b>
          </p>
          <button className="clear" type="button" onClick={resetFilters}>
            Ver todo el catálogo
          </button>
        </div>
      )}

      <p className="center">
        <span className="pill">Mostrando {list.length} productos</span>
      </p>
    </section>
  );
}
