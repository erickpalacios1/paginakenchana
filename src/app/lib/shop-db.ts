import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createClient, type Client } from "@libsql/client/web";
import { photos, presales, products } from "../data/kenchana";
import { PRODUCT_IMAGE_PATH, type CustomerReward, type Order, type ShopEvent, type ShopPresale, type ShopProduct } from "./shop";

interface ShopData {
  products: ShopProduct[];
  presales: ShopPresale[];
  events: ShopEvent[];
  orders: Order[];
  deletedOrderIds: string[];
  rewards: CustomerReward[];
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
  rewards: [],
  whatsapp: "",
};

let db: DatabaseSync | undefined;
let cloudDb: Promise<Client> | undefined;
const legacyImages = new Set(Object.values(photos));

type Statement = { sql: string; args: (string | number | Uint8Array)[] };
type ImageChanges = { resolve: (current?: string, upload?: Uint8Array) => string; remove: (path: string) => void };
type ShopChange<Result> = (shop: ShopData, images: ImageChanges) => Result;

const schema = [
  `CREATE TABLE IF NOT EXISTS shop (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL
    )`,
  `CREATE TABLE IF NOT EXISTS site_ratings (
      id TEXT PRIMARY KEY,
      stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
      created_at TEXT NOT NULL
    )`,
  `CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      data BLOB NOT NULL
    )`,
  `CREATE TABLE IF NOT EXISTS named_site_ratings (
      voter_key TEXT NOT NULL PRIMARY KEY,
      id TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
      created_at TEXT NOT NULL
    )`,
];
const seed = { sql: "INSERT OR IGNORE INTO shop VALUES (1, ?)", args: [JSON.stringify(initialData)] };
const selectShop = "SELECT data FROM shop WHERE id = 1";

function localDatabase() {
  if (db) return db;

  const directory = process.env.KENCHANA_DATA_DIR || join(process.cwd(), ".kenchana");
  mkdirSync(directory, { recursive: true });
  const connection = new DatabaseSync(join(directory, "shop.sqlite"));
  connection.exec("PRAGMA busy_timeout = 5000");
  for (const sql of schema) connection.exec(sql);
  connection.prepare(seed.sql).run(...seed.args);
  db = connection;
  return connection;
}

function remoteDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url && !authToken && !process.env.VERCEL) return undefined;
  if (!url || !authToken) {
    throw new Error("Configura TURSO_DATABASE_URL y TURSO_AUTH_TOKEN para el almacenamiento persistente.");
  }

  if (!cloudDb) {
    const client = createClient({ url: url.replace(/^libsql:/, "https:"), authToken });
    cloudDb = client.batch([...schema, seed], "write").then(() => client, (error: unknown) => {
      client.close();
      cloudDb = undefined;
      throw error;
    });
  }
  return cloudDb;
}

async function readRows(sql: string, args: (string | number)[] = []) {
  const cloud = remoteDatabase();
  if (cloud) return (await (await cloud).execute({ sql, args })).rows;
  return localDatabase().prepare(sql).all(...args);
}

function parseShop(value: unknown): ShopData {
  const data = JSON.parse(String(value)) as ShopData;
  data.deletedOrderIds ??= [];
  data.rewards ??= [];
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

export async function readShop() {
  const [row] = await readRows(selectShop);
  return parseShop(row?.data);
}

function applyShopChange<Result>(value: unknown, update: ShopChange<Result>) {
  const shop = parseShop(value);
  const statements: Statement[] = [];
  function remove(path: string) {
    if (path.startsWith(PRODUCT_IMAGE_PATH)) {
      statements.push({ sql: "DELETE FROM product_images WHERE id = ?", args: [path.slice(PRODUCT_IMAGE_PATH.length)] });
    }
  }
  const result = update(shop, {
    resolve(current, upload) {
      if (!upload) return current ?? "/assets/logo.jpeg";
      const id = randomUUID();
      statements.push({ sql: "INSERT INTO product_images (id, data) VALUES (?, ?)", args: [id, upload] });
      if (current) remove(current);
      return PRODUCT_IMAGE_PATH + id;
    },
    remove,
  });
  statements.push({ sql: "UPDATE shop SET data = ? WHERE id = 1", args: [JSON.stringify(shop)] });
  return { result, statements };
}

export async function readProductImage(id: string) {
  const [row] = await readRows("SELECT data FROM product_images WHERE id = ?", [id]);
  if (row?.data instanceof ArrayBuffer) return new Uint8Array(row.data);
  return row?.data instanceof Uint8Array ? row.data : undefined;
}

export async function saveSiteRating(id: string, voterKey: string, firstName: string, lastName: string, stars: number) {
  const sql = `INSERT INTO named_site_ratings (voter_key, id, first_name, last_name, stars, created_at)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`;
  const args = [voterKey, id, firstName, lastName, stars, new Date().toISOString()];
  const cloud = remoteDatabase();
  if (cloud) await (await cloud).execute({ sql, args });
  else localDatabase().prepare(sql).run(...args);
  const [row] = await readRows("SELECT id FROM named_site_ratings WHERE voter_key = ?", [voterKey]);
  return row?.id === id;
}

export async function readSiteRatings() {
  const [totals, rows] = await Promise.all([
    readRows(`SELECT stars, COUNT(*) AS count
      FROM (SELECT stars FROM site_ratings UNION ALL SELECT stars FROM named_site_ratings)
      GROUP BY stars ORDER BY stars DESC`),
    readRows("SELECT id, first_name, last_name, stars, created_at FROM named_site_ratings ORDER BY created_at DESC, id DESC LIMIT 50"),
  ]);
  const counts = new Map(totals.map((row) => [Number(row.stars), Number(row.count)]));
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: counts.get(stars) ?? 0 }));
  const total = distribution.reduce((sum, group) => sum + group.count, 0);
  const points = distribution.reduce((sum, group) => sum + group.stars * group.count, 0);
  const recent = rows.map((row) => ({
    id: String(row.id),
    name: `${row.first_name} ${row.last_name}`,
    stars: Number(row.stars),
    createdAt: String(row.created_at),
  }));
  return { total, average: total ? points / total : 0, distribution, recent };
}

export async function updateShop<Result>(update: ShopChange<Result>): Promise<Result> {
  const cloud = remoteDatabase();
  if (cloud) {
    const transaction = await (await cloud).transaction("write");
    try {
      const { rows: [row] } = await transaction.execute(selectShop);
      const { result, statements } = applyShopChange(row?.data, update);
      await transaction.batch(statements);
      await transaction.commit();
      return result;
    } finally {
      transaction.close();
    }
  }

  const connection = localDatabase();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const row = connection.prepare(selectShop).get();
    const { result, statements } = applyShopChange(row?.data, update);
    for (const { sql, args } of statements) connection.prepare(sql).run(...args);
    connection.exec("COMMIT");
    return result;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}
