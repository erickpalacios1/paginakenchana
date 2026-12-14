"use server";

import { randomBytes, randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { CATEGORY_FILTERS, FANDOM_FILTERS } from "../data/kenchana";
import { closeAdminSession, isAdmin, openAdminSession } from "../lib/admin-auth";
import { parseCalendarDate, todayInLaPaz } from "../lib/calendar";
import { updateShop } from "../lib/shop-db";
import { customerKey, money, MONTHS, ORDER_STATUSES, REWARD_MIN_PAID_ORDERS, type CustomerReward } from "../lib/shop";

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
  fecha: "Elige una fecha válida desde hoy o escríbela en formato DD/MM/AAAA.",
  imagen: "Selecciona una imagen JPG, PNG o WebP válida de hasta 4 MB.",
  cupos: "El total de cupos debe cubrir las reservas ya registradas.",
  stock: "El pedido supera el stock actual o contiene productos eliminados.",
  whatsapp: "Ingresa de 8 a 15 dígitos con el código de país.",
  recompensa: "El cliente ya tiene una recompensa disponible o vinculada a un pedido pendiente.",
  compras: `Se requieren ${REWARD_MIN_PAID_ORDERS} compras pagadas para asignar una recompensa.`,
  regalo: "Selecciona un producto de regalo con stock disponible.",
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

  const error = await updateShop((shop, images): keyof typeof errorMessages | undefined => {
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
        const imagePath = images.resolve(product?.image, image);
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
        if (product) images.remove(product.image);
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
          const quantities = new Map<number, number>();
          for (const line of order.lines) {
            quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + line.quantity);
          }
          for (const [productId, quantity] of quantities) {
            const product = inventory.get(productId);
            if (!product || product.stock < quantity) return "stock";
          }
          for (const [productId, quantity] of quantities) inventory.get(productId)!.stock -= quantity;
          order.paidAt = new Date().toISOString();
          const reward = shop.rewards.find((entry) => entry.orderId === order.id);
          if (reward) reward.redeemedAt = order.paidAt;
        }
        order.status = next;
        break;
      }
      case "delete-order": {
        const order = shop.orders.find((entry) => entry.id === field(form, "id"));
        if (!order || order.status !== field(form, "status")) return "datos";
        shop.orders = shop.orders.filter((entry) => entry !== order);
        shop.deletedOrderIds.push(order.id);
        const reward = shop.rewards.find((entry) => entry.orderId === order.id && !entry.redeemedAt);
        if (reward) delete reward.orderId;
        break;
      }
      case "delete-customer": {
        const selected = shop.orders.find((order) => order.id === field(form, "id"));
        if (!selected?.customer) return "datos";

        const key = customerKey(selected.customer);
        shop.rewards = shop.rewards.filter((reward) => reward.customerKey !== key);
        for (const order of shop.orders) {
          if (order.customer && customerKey(order.customer) === key) {
            order.customer = null;
            delete order.customerFirstName;
            delete order.customerLastName;
          }
        }
        break;
      }
      case "grant-reward": {
        const selected = shop.orders.find((order) => order.id === field(form, "id"));
        if (!selected?.customer) return "datos";
        const key = customerKey(selected.customer);
        const paid = shop.orders.filter((order) => order.paidAt && order.customer && customerKey(order.customer) === key).length;
        if (paid < REWARD_MIN_PAID_ORDERS) return "compras";
        if (shop.rewards.some((entry) => entry.customerKey === key && !entry.redeemedAt)) return "recompensa";

        const kind = field(form, "kind");
        const code = randomBytes(8).toString("hex").toUpperCase();
        let reward: CustomerReward;
        if (kind === "discount") {
          const percent = Number(field(form, "percent"));
          if (!Number.isInteger(percent) || percent < 1 || percent > 100) return "datos";
          reward = { kind, percent, code, customerKey: key };
        } else if (kind === "gift") {
          const product = shop.products.find((entry) => entry.id === Number(field(form, "productId")));
          if (!product || product.stock === 0) return "regalo";
          reward = { kind, productId: product.id, productName: product.name, code, customerKey: key };
        } else {
          return "datos";
        }
        shop.rewards.unshift(reward);
        break;
      }
      case "revoke-reward": {
        const reward = shop.rewards.find((entry) => entry.code === field(form, "code"));
        if (!reward || reward.orderId || reward.redeemedAt) return "datos";
        shop.rewards = shop.rewards.filter((entry) => entry !== reward);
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
        const slotsText = field(form, "slots");
        if (!name || name.length > 100 || !/^[1-9]\d{0,5}$/.test(slotsText)) return "datos";

        const presale = shop.presales.find((entry) => entry.id === id);
        if (id && !presale) return "datos";
        const slots = Number(slotsText);
        if (presale && slots < presale.taken) return "cupos";

        const input = field(form, "deadline");
        const deadline = input ? parseCalendarDate(input) : presale?.deadline;
        if (!deadline || (input && deadline < todayInLaPaz())) return "fecha";
        const values = { name, deadline, slots, image: images.resolve(presale?.image, image) };
        if (presale) Object.assign(presale, values);
        else shop.presales.push({ ...values, id: randomInt(2 ** 47), taken: 0 });
        break;
      }
      case "delete-presale": {
        const presale = shop.presales.find((entry) => entry.id === id);
        if (!presale) return "datos";
        images.remove(presale.image);
        shop.presales = shop.presales.filter((entry) => entry.id !== id);
        break;
      }
      case "event": {
        const title = field(form, "title");
        const place = field(form, "place");
        if (!title || !place || title.length > 100 || place.length > 100) return "datos";
        const event = shop.events.find((entry) => entry.id === id);
        if (id && !event) return "datos";

        const input = field(form, "date");
        const date = parseCalendarDate(input);
        const scheduled = date ? { date, day: date.slice(8), month: MONTHS[Number(date.slice(5, 7)) - 1] } : undefined;
        if ((input && (!date || date < todayInLaPaz())) || (!event && !scheduled)) return "fecha";
        if (event) Object.assign(event, { title, place, ...scheduled });
        else if (scheduled) shop.events.push({ id: randomInt(2 ** 47), title, place, ...scheduled, published: false });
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
  if (error && id && (operation === "product" || operation === "presale" || operation === "event")) query.set("edit", String(id));
  if (!error && operation === "whatsapp") query.set("message", "Número de WhatsApp guardado.");
  if (!error && operation === "delete-order") query.set("message", "Pedido eliminado.");
  if (!error && operation === "delete-customer") query.set("message", "Cliente eliminado. Sus pedidos se conservaron sin su nombre.");
  if (!error && operation === "grant-reward") query.set("message", "Recompensa guardada. Copia el código desde la ficha del cliente.");
  if (!error && operation === "revoke-reward") query.set("message", "Recompensa retirada.");
  if (!error && operation === "presale") query.set("message", id ? "Preventa actualizada." : "Preventa agregada.");
  if (!error && operation === "delete-presale") query.set("message", "Preventa eliminada.");
  if (!error && operation === "event") query.set("message", id ? "Evento actualizado." : "Borrador guardado.");
  redirect(`/admin?${query}`);
}
