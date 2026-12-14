import type { Presale, Product } from "../types/landing";

export const PRODUCT_IMAGE_PATH = "/product-images/";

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
}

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
