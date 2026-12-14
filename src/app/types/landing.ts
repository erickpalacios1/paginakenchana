export interface Product {
  name: string;
  category: string;
  price: string;
  stock: number;
  fandom: string;
  image: string;
  color: string;
}

export interface CollectionCategory {
  name: string;
  number: string;
  image: string;
}

export interface Presale {
  name: string;
  slots: string;
  progress: number;
  deadline: string;
  image: string;
}
