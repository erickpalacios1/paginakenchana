"use client";

import Image from "next/image";
import { categories } from "../data/kenchana";
import Icon from "./icons";
import { useStore } from "./store-provider";

export default function Categories() {
  const { selectCategory } = useStore();

  return (
    <section id="categorias" className="section alt">
      <div className="container">
        <div className="center">
          <p className="eyebrow">Encuentra tu estilo</p>
          <h2 className="title serif">Elige tu mundo</h2>
        </div>
        <div className="cat-grid">
          {categories.map((collection, index) => (
            <a
              href="#productos"
              className="cat"
              key={collection.name}
              onClick={() => selectCategory(collection.name)}
            >
              <Image
                src={collection.image}
                alt={collection.name}
                width={600}
                height={800}
                sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw"
              />
              <div className="cat-info">
                <div>
                  <small>
                    0{index + 1} · {collection.number}
                  </small>
                  <h3 className="serif">{collection.name}</h3>
                </div>
                <span className="cat-go">
                  <Icon name="arrow" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
