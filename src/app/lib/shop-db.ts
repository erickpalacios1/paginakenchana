import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { photos, presales, products } from "../data/kenchana";
import { PRODUCT_IMAGE_PATH, type Order, type ShopEvent, type ShopPresale, type ShopProduct } from "./shop";

interface ShopData {
  products: ShopProduct[];
  presales: ShopPresale[];
  events: ShopEvent[];
  orders: Order[];
  deletedOrderIds: string[];
  whatsapp: string;
}

const initialData: ShopData = {
  products: products.map((product, index) => ({
    ...product,
    id: index + 1,
    amount: Number(product.price.replace(/\D/g, "")),
  })),
  presales: presales.map(({ name, image, slots, deadline }, index) => {
    const [taken, capacity] = slots.match(/\d+/g)!.map(Number);
    return { id: index + 1, name, image, taken, slots: capacity, deadline };
  }),
  events: [
    { id: 1, day: "24", month: "AGO", title: "K-Fest Sucre", place: "Centro Cultural Orígenes", published: true },
    { id: 2, day: "07", month: "SEP", title: "Anime Weekend", place: "Plaza 25 de Mayo", published: false },
    { id: 3, day: "21", month: "SEP", title: "Kenchana Trade Day", place: "Café Magnolia", published: true },
  ],
  orders: [],
  deletedOrderIds: [],
  whatsapp: "",
};

let db: DatabaseSync | undefined;
const legacyImages = new Set(Object.values(photos));

function database() {
  if (db) return db;

  const directory = process.env.KENCHANA_DATA_DIR || join(process.cwd(), ".kenchana");
  mkdirSync(directory, { recursive: true });
  const connection = new DatabaseSync(join(directory, "shop.sqlite"));
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS shop (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS site_ratings (
      id TEXT PRIMARY KEY,
      stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      data BLOB NOT NULL
    );
  `);
  connection.prepare("INSERT OR IGNORE INTO shop VALUES (1, ?)").run(JSON.stringify(initialData));
  db = connection;
  return connection;
}

export function readShop(): ShopData {
  const row = database().prepare("SELECT data FROM shop WHERE id = 1").get();
  const data = JSON.parse(String(row?.data)) as ShopData;
  data.deletedOrderIds ??= [];
  for (const product of data.products) {
    const initial = initialData.products[product.id - 1];
    if (initial && legacyImages.has(product.image)) product.image = initial.image;
  }
  for (const presale of data.presales) {
    const initial = initialData.presales[presale.id - 1];
    if (initial && legacyImages.has(presale.image)) presale.image = initial.image;
  }
  return data;
}

export function saveProductImage(data: Uint8Array) {
  const id = randomUUID();
  database().prepare("INSERT INTO product_images (id, data) VALUES (?, ?)").run(id, data);
  return PRODUCT_IMAGE_PATH + id;
}

export function deleteProductImage(path: string) {
  if (!path.startsWith(PRODUCT_IMAGE_PATH)) return;
  database().prepare("DELETE FROM product_images WHERE id = ?").run(path.slice(PRODUCT_IMAGE_PATH.length));
}

export function readProductImage(id: string) {
  const row = database().prepare("SELECT data FROM product_images WHERE id = ?").get(id);
  return row?.data instanceof Uint8Array ? row.data : undefined;
}

export function saveSiteRating(id: string, stars: number) {
  database()
    .prepare("INSERT INTO site_ratings (id, stars, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO NOTHING")
    .run(id, stars, new Date().toISOString());
}

export function readSiteRatings() {
  const connection = database();
  const totals = connection.prepare(
    "SELECT stars, COUNT(*) AS count FROM site_ratings GROUP BY stars ORDER BY stars DESC",
  ).all();
  const counts = new Map(totals.map((row) => [Number(row.stars), Number(row.count)]));
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: counts.get(stars) ?? 0 }));
  const total = distribution.reduce((sum, group) => sum + group.count, 0);
  const points = distribution.reduce((sum, group) => sum + group.stars * group.count, 0);
  return { total, average: total ? points / total : 0, distribution };
}

export function updateShop<Result>(update: (data: ShopData) => Result): Result {
  const connection = database();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const data = readShop();
    const result = update(data);
    connection.prepare("UPDATE shop SET data = ? WHERE id = 1").run(JSON.stringify(data));
    connection.exec("COMMIT");
    return result;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}
