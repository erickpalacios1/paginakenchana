"use server";

import { updateShop } from "./shop-db";
import { customerKey, money, normalizeCustomerName, rewardLabel, whatsappLink, type Order } from "./shop";

export async function prepareOrder(firstName: string, lastName: string, productIds: number[], requestId: string, rewardCode = "") {
  if (typeof firstName !== "string" || typeof lastName !== "string" || firstName.length > 80 || lastName.length > 80) {
    return { error: "Escribe tu nombre y apellido." };
  }
  const customerFirstName = normalizeCustomerName(firstName);
  const customerLastName = normalizeCustomerName(lastName);
  if (!customerFirstName || !customerLastName) return { error: "Escribe tu nombre y apellido." };
  const customer = `${customerFirstName} ${customerLastName}`;
  if (typeof rewardCode !== "string" || rewardCode.length > 32) return { error: "Revisa el código de recompensa." };
  const code = rewardCode.trim().toUpperCase();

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

      const subtotal = lines.reduce((total, line) => total + line.quantity * line.amount, 0);
      const reward = code ? shop.rewards.find((entry) =>
        entry.code === code && entry.customerKey === customerKey(customer) && !entry.orderId && !entry.redeemedAt
      ) : undefined;
      if (code && !reward) return { error: "El código no está disponible para este nombre y apellido." };

      const discount = reward?.kind === "discount" ? Math.round(subtotal * reward.percent / 100) : 0;
      if (reward?.kind === "gift") {
        const gift = shop.products.find((product) => product.id === reward.productId);
        if (!gift || gift.stock <= (quantities.get(reward.productId) ?? 0)) {
          return { error: "El regalo no tiene stock para este pedido. Contacta a Kenchana o continúa sin el código." };
        }
        lines.push({ productId: gift.id, name: gift.name, quantity: 1, amount: 0, gift: true });
      }

      order = {
        id,
        customer,
        customerFirstName,
        customerLastName,
        lines,
        total: subtotal - discount,
        ...(reward && { reward: { label: rewardLabel(reward), discount } }),
        createdAt: new Date().toISOString(),
        status: "Pendiente de pago",
      };
      if (reward) reward.orderId = id;
      shop.orders.unshift(order);
    }

    const items = order.lines.map((line) => `• ${line.quantity} × ${line.name} — ${line.gift ? "Regalo" : money(line.amount * line.quantity)}`);
    const message = [
      `Hola Kenchana, soy ${order.customer}. Quiero pedir:`,
      ...items,
      ...(order.reward?.discount ? [`${order.reward.label}: −${money(order.reward.discount)}`] : []),
      `Total: ${money(order.total)}`,
    ].join("\n");

    return { url: whatsappLink(shop.whatsapp, message), id: order.id, total: order.total, reward: order.reward?.label, hasNumber: Boolean(shop.whatsapp) };
  });
}
