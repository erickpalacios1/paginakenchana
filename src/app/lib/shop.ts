import type { Presale, Product } from "../types/landing";

export const PRODUCT_IMAGE_PATH = "/product-images/";
export const REWARD_MIN_PAID_ORDERS = 2;

export interface ShopProduct extends Product {
  id: number;
  amount: number;
}

export interface ShopPresale extends Omit<Presale, "slots" | "progress"> {
  id: number;
  taken: number;
  slots: number;
}

export interface ShopEvent {
  id: number;
  date?: string;
  day: string;
  month: string;
  title: string;
  place: string;
  published: boolean;
}

export const MONTHS = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

export const ORDER_STATUSES = ["Pendiente de pago", "Pagado", "En preparación", "Enviado"] as const;

export interface OrderLine {
  productId: number;
  name: string;
  quantity: number;
  amount: number;
  gift?: true;
}

export type CustomerReward = {
  code: string;
  customerKey: string;
  orderId?: string;
  redeemedAt?: string;
} & (
  { kind: "discount"; percent: number } |
  { kind: "gift"; productId: number; productName: string }
);

export interface Order {
  id: string;
  customer: string | null;
  customerFirstName?: string;
  customerLastName?: string;
  createdAt: string;
  paidAt?: string;
  status: (typeof ORDER_STATUSES)[number];
  lines: OrderLine[];
  total: number;
  reward?: { label: string; discount: number };
}

export function rewardLabel(reward: CustomerReward) {
  return reward.kind === "discount" ? `${reward.percent}% de descuento` : `Regalo · ${reward.productName}`;
}

export function normalizeCustomerName(name: string) {
  return name.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function customerKey(name: string) {
  return normalizeCustomerName(name).toLocaleLowerCase("es");
}

export function orderCustomerName(order: Order) {
  return order.customer ?? "Cliente eliminado";
}

export function money(amount: number) {
  return "$" + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
