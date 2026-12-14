"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { CATEGORY_FILTERS, FANDOM_FILTERS } from "../data/kenchana";
import { closeAdminSession, isAdmin, openAdminSession } from "../lib/admin-auth";
import { deleteProductImage, saveProductImage, updateShop } from "../lib/shop-db";
import { customerKey, money, MONTHS, ORDER_STATUSES } from "../lib/shop";

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function login(form: FormData) {
  const username = field(form, "username");
  const password = form.get("password");
  if (typeof password !== "string" || !(await openAdminSession(username, password))) {
    redirect("/admin?error=credenciales");
  }
  redirect("/admin");
}

export async function logout() {
  await closeAdminSession();
  redirect("/admin");
}

const errorMessages = {
  datos: "Revisa los datos ingresados.",
  imagen: "Selecciona una imagen JPG, PNG o WebP válida de hasta 4 MB.",
  cupos: "El total de cupos debe cubrir las reservas ya registradas.",
  stock: "El pedido supera el stock actual o contiene productos eliminados.",
  whatsapp: "Ingresa de 8 a 15 dígitos con el código de país.",
};

async function prepareCatalogImage(file: File) {
  if (file.size > 4 * 1024 * 1024) return undefined;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 26_000_000 });
    const { format } = await image.metadata();
    if (format !== "jpeg" && format !== "png" && format !== "webp") return undefined;
    return await image.rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch {
    return undefined;
  }
}

function resolveCatalogImage(current?: string, upload?: Uint8Array) {
  if (!upload) return current ?? "/assets/logo.jpeg";
  const path = saveProductImage(upload);
  if (current) deleteProductImage(current);
  return path;
}

export async function save(section: string, operation: string, form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const id = Number(field(form, "id"));
  const file = operation === "product" || operation === "presale" ? form.get("image") : null;
  let image: Uint8Array | undefined;
  if (file instanceof File && (file.name || file.size > 0)) {
    image = await prepareCatalogImage(file);
    if (!image) {
      const query = new URLSearchParams({ section, message: errorMessages.imagen });
      if (id) query.set("edit", String(id));
      redirect(`/admin?${query}`);
    }
  }

  const error = updateShop((shop): keyof typeof errorMessages | undefined => {
    switch (operation) {
      case "product": {
        const name = field(form, "name");
        const category = field(form, "category");
        const fandom = field(form, "fandom");
        const amountText = field(form, "amount");
        const stockText = field(form, "stock");
        const amount = Number(amountText);
        const stock = Number(stockText);
        if (!name || name.length > 100 || !CATEGORY_FILTERS.slice(1).includes(category) ||
          !FANDOM_FILTERS.slice(1).includes(fandom) || !/^\d{1,9}$/.test(amountText) || !/^\d{1,6}$/.test(stockText)) {
          return "datos";
        }
        const values = { name, category, fandom, amount, price: money(amount), stock };
        const product = shop.products.find((entry) => entry.id === id);
        if (id && !product) return "datos";
        const imagePath = resolveCatalogImage(product?.image, image);
        if (product) {
          Object.assign(product, values, { image: imagePath });
        } else {
          shop.products.push({ ...values, id: randomInt(2 ** 47), image: imagePath, color: "#f4b9d1" });
        }
        break;
      }
      case "stock": {
        const product = shop.products.find((entry) => entry.id === id);
        const delta = field(form, "delta");
        if (!product || !["1", "-1"].includes(delta)) return "datos";
        product.stock = Math.min(999999, Math.max(0, product.stock + Number(delta)));
        break;
      }
      case "delete-product": {
        const product = shop.products.find((entry) => entry.id === id);
        if (product) deleteProductImage(product.image);
        shop.products = shop.products.filter((entry) => entry.id !== id);
        break;
      }
      case "advance": {
        const order = shop.orders.find((entry) => entry.id === field(form, "id"));
        if (!order || order.status !== field(form, "status")) return "datos";
        const next = ORDER_STATUSES[ORDER_STATUSES.indexOf(order.status) + 1];
        if (!next) return "datos";
        if (next === "Pagado") {
          const inventory = new Map(shop.products.map((product) => [product.id, product]));
          for (const line of order.lines) {
            const product = inventory.get(line.productId);
            if (!product || product.stock < line.quantity) return "stock";
          }
          for (const line of order.lines) inventory.get(line.productId)!.stock -= line.quantity;
          order.paidAt = new Date().toISOString();
        }
        order.status = next;
        break;
      }
      case "delete-order": {
        const order = shop.orders.find((entry) => entry.id === field(form, "id"));
        if (!order || order.status !== field(form, "status")) return "datos";
        shop.orders = shop.orders.filter((entry) => entry !== order);
        shop.deletedOrderIds.push(order.id);
        break;
      }
      case "delete-customer": {
        const selected = shop.orders.find((order) => order.id === field(form, "id"));
        if (!selected?.customer) return "datos";

        const key = customerKey(selected.customer);
        for (const order of shop.orders) {
          if (order.customer && customerKey(order.customer) === key) {
            order.customer = null;
            delete order.customerFirstName;
            delete order.customerLastName;
          }
        }
        break;
      }
      case "slot": {
        const presale = shop.presales.find((entry) => entry.id === id);
        const delta = field(form, "delta");
        if (!presale || !["1", "-1"].includes(delta)) return "datos";
        presale.taken = Math.max(0, Math.min(presale.slots, presale.taken + Number(delta)));
        break;
      }
      case "presale": {
        const name = field(form, "name");
        const deadline = field(form, "deadline");
        const slotsText = field(form, "slots");
        if (!name || name.length > 100 || !deadline || deadline.length > 100 ||
          !/^[1-9]\d{0,5}$/.test(slotsText)) return "datos";

        const presale = shop.presales.find((entry) => entry.id === id);
        if (id && !presale) return "datos";
        const slots = Number(slotsText);
        if (presale && slots < presale.taken) return "cupos";

        const values = { name, deadline, slots, image: resolveCatalogImage(presale?.image, image) };
        if (presale) Object.assign(presale, values);
        else shop.presales.push({ ...values, id: randomInt(2 ** 47), taken: 0 });
        break;
      }
      case "delete-presale": {
        const presale = shop.presales.find((entry) => entry.id === id);
        if (!presale) return "datos";
        deleteProductImage(presale.image);
        shop.presales = shop.presales.filter((entry) => entry.id !== id);
        break;
      }
      case "event": {
        const day = field(form, "day");
        const month = field(form, "month");
        const title = field(form, "title");
        const place = field(form, "place");
        if (!/^\d{1,2}$/.test(day) || Number(day) < 1 || Number(day) > 31 || !MONTHS.includes(month) ||
          !title || !place || title.length > 100 || place.length > 100) return "datos";
        shop.events.push({ id: randomInt(2 ** 47), day: day.padStart(2, "0"), month, title, place, published: false });
        break;
      }
      case "publish": {
        const event = shop.events.find((entry) => entry.id === id);
        if (!event) return "datos";
        event.published = field(form, "published") === "true";
        break;
      }
      case "delete-event":
        shop.events = shop.events.filter((entry) => entry.id !== id);
        break;
      case "whatsapp": {
        const number = field(form, "number").replace(/[\s()+-]/g, "");
        if (!/^[1-9]\d{7,14}$/.test(number)) return "whatsapp";
        shop.whatsapp = number;
        break;
      }
      default:
        return "datos";
    }
  });
  revalidatePath("/");
  revalidatePath("/admin");
  const query = new URLSearchParams({ section });
  if (error) query.set("message", errorMessages[error]);
  if (error && id && (operation === "product" || operation === "presale")) query.set("edit", String(id));
  if (!error && operation === "whatsapp") query.set("message", "Número de WhatsApp guardado.");
  if (!error && operation === "delete-order") query.set("message", "Pedido eliminado.");
  if (!error && operation === "delete-customer") query.set("message", "Cliente eliminado. Sus pedidos se conservaron sin su nombre.");
  if (!error && operation === "presale") query.set("message", id ? "Preventa actualizada." : "Preventa agregada.");
  if (!error && operation === "delete-presale") query.set("message", "Preventa eliminada.");
  redirect(`/admin?${query}`);
}
