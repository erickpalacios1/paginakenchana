"use server";

import { updateShop } from "./shop-db";
import { money, normalizeCustomerName, whatsappLink, type Order } from "./shop";

export async function prepareOrder(firstName: string, lastName: string, productIds: number[], requestId: string) {
  if (typeof firstName !== "string" || typeof lastName !== "string" || firstName.length > 80 || lastName.length > 80) {
    return { error: "Escribe tu nombre y apellido." };
  }
  const customerFirstName = normalizeCustomerName(firstName);
  const customerLastName = normalizeCustomerName(lastName);
  if (!customerFirstName || !customerLastName) return { error: "Escribe tu nombre y apellido." };

  if (
    !Array.isArray(productIds) || productIds.length === 0 || productIds.length > 40 ||
    !productIds.every(Number.isSafeInteger) ||
    typeof requestId !== "string" || !/^[0-9a-f]{32}$/.test(requestId)
  ) return { error: "Verifica los productos del carrito (hasta 40 unidades)." };

  const quantities = new Map<number, number>();
  for (const id of productIds) quantities.set(id, (quantities.get(id) ?? 0) + 1);

  return updateShop((shop) => {
    const id = `KC-${requestId.toUpperCase()}`;
    if (shop.deletedOrderIds.includes(id)) {
      return { error: "Este pedido fue eliminado. Actualiza la página para preparar un pedido nuevo." };
    }
    let order = shop.orders.find((entry) => entry.id === id);
    if (order?.customer === null) {
      return { error: "Los datos de este cliente se eliminaron. Actualiza la página para preparar un pedido nuevo." };
    }

    if (!order) {
      const lines: Order["lines"] = [];
      for (const [productId, quantity] of quantities) {
        const product = shop.products.find((entry) => entry.id === productId);
        if (!product || product.stock < quantity) {
          return { error: product ? `Solo quedan ${product.stock} de ${product.name}.` : "Hay un producto que ya no está disponible. Actualiza tu carrito." };
        }
        lines.push({ productId, name: product.name, quantity, amount: product.amount });
      }

      order = {
        id,
        customer: `${customerFirstName} ${customerLastName}`,
        customerFirstName,
        customerLastName,
        lines,
        total: lines.reduce((total, line) => total + line.quantity * line.amount, 0),
        createdAt: new Date().toISOString(),
        status: "Pendiente de pago",
      };
      shop.orders.unshift(order);
    }

    const items = order.lines.map((line) => `• ${line.quantity} × ${line.name} — ${money(line.amount * line.quantity)}`);
    const message = [
      `Hola Kenchana, soy ${order.customer}. Quiero pedir:`,
      ...items,
      `Total: ${money(order.total)}`,
    ].join("\n");

    return { url: whatsappLink(shop.whatsapp, message), id: order.id, total: order.total, hasNumber: Boolean(shop.whatsapp) };
  });
}
