import type {
  CollectionCategory,
  Presale,
  Product,
} from "../types/landing";

export const photos = {
  pink: "https://images.unsplash.com/photo-1601641802671-8685910bb126?auto=format&fit=crop&w=1000&q=85",
  purple:
    "https://images.unsplash.com/photo-1765917921209-b89b1f7bc181?auto=format&fit=crop&w=1000&q=85",
  charms:
    "https://images.unsplash.com/photo-1766008500673-5761ef239822?auto=format&fit=crop&w=1000&q=85",
  desk: "https://images.unsplash.com/photo-1765917921201-579794d9a55e?auto=format&fit=crop&w=1000&q=85",
  mint: "https://images.unsplash.com/photo-1764818958942-f104ba6f8358?auto=format&fit=crop&w=1000&q=85",
};

export const products: Product[] = [
  {
    name: "Llavero Heart Club",
    category: "Llaveros",
    price: "$12.990",
    stock: 24,
    fandom: "BTS",
    image: "/assets/llavero-bts.png",
    color: "#f4b9d1",
  },
  {
    name: "Photocard Lucky Set",
    category: "Photocards",
    price: "$8.990",
    stock: 8,
    fandom: "Stray Kids",
    image: "/assets/photocard-straykids.png",
    color: "#d9cff6",
  },
  {
    name: "Charm Mini Star",
    category: "Acrylic Stands",
    price: "$10.990",
    stock: 17,
    fandom: "Genshin Impact",
    image: "/assets/acrylicstand-1.png",
    color: "#dcefdc",
  },
  {
    name: "Collector Kit Lilac",
    category: "Stickers",
    price: "$22.990",
    stock: 5,
    fandom: "BTS",
    image: "/assets/stiker-bts.jpg",
    color: "#ddd6f5",
  },
  {
    name: "Peluchito Minty Bear",
    category: "Ropa",
    price: "$18.990",
    stock: 12,
    fandom: "Anime",
    image: "/assets/peluche-anime.jpeg",
    color: "#dcefdc",
  },
  {
    name: "Photocard Bloom",
    category: "Photocards",
    price: "$7.990",
    stock: 31,
    fandom: "Blackpink",
    image: "/assets/photocard-blackpink.png",
    color: "#f6dce6",
  },
  {
    name: "Llavero Candy Loop",
    category: "Llaveros",
    price: "$11.990",
    stock: 14,
    fandom: "Stray Kids",
    image: "/assets/llavero-straykids.png",
    color: "#e9e0f5",
  },
  {
    name: "Mini Plush Cloud",
    category: "Acrylic Stands",
    price: "$16.990",
    stock: 6,
    fandom: "Genshin Impact",
    image: "/assets/acrylicstand-2.png",
    color: "#d9cff6",
  },
  {
    name: "Deco Set Lavender",
    category: "Stickers",
    price: "$19.990",
    stock: 9,
    fandom: "Anime",
    image: "/assets/stiker-anime.jpeg",
    color: "#ebe3f5",
  },
  {
    name: "Photocard Sunday",
    category: "Photocards",
    price: "$9.990",
    stock: 22,
    fandom: "BTS",
    image: "/assets/photocard-bts.png",
    color: "#dcefdc",
  },
  {
    name: "Charm Cherry Love",
    category: "Llaveros",
    price: "$13.990",
    stock: 18,
    fandom: "Blackpink",
    image: "/assets/llavero-blackpink.png",
    color: "#f4b9d1",
  },
  {
    name: "Peluchito Little Star",
    category: "Ropa",
    price: "$20.990",
    stock: 0,
    fandom: "Stray Kids",
    image: "/assets/peluche-straykids.jpeg",
    color: "#f0e2cf",
  },
];

export const categories: CollectionCategory[] = [
  { name: "Llaveros", number: "28 piezas", image: photos.pink },
  { name: "Photocards", number: "42 piezas", image: photos.purple },
  { name: "Acrylic Stands", number: "16 piezas", image: photos.mint },
];

export const heroImages = {
  main: "/assets/portada1.jpeg",
  small: "/assets/portada2.jpeg",
};

export const presales: Presale[] = [
  {
    name: "SKZ 5-STAR Set",
    slots: "18 de 25 cupos",
    progress: 72,
    deadline: "Cierra en 3 días",
    image: "/assets/photocard-straykids.png",
  },
  {
    name: "BTS Anniversary Box",
    slots: "11 de 20 cupos",
    progress: 55,
    deadline: "Cierra en 9 días",
    image: "/assets/photocard-bts.png",
  },
  {
    name: "Genshin Fontaine",
    slots: "7 de 15 cupos",
    progress: 47,
    deadline: "Cierra en 15 días",
    image: "/assets/acrylicstand-1.png",
  },
];

export const CATEGORY_FILTERS = [
  "Todos",
  "Photocards",
  "Llaveros",
  "Acrylic Stands",
  "Stickers",
  "Ropa",
];

export const FANDOM_FILTERS = [
  "Todos",
  "BTS",
  "Stray Kids",
  "Blackpink",
  "Genshin Impact",
  "Anime",
];
