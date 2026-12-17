// Order model shared by the storefront, the API routes and the email / WhatsApp templates (no server-only imports here).
export const STATUSES = ["pending", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<OrderStatus, string> = { pending: "Order placed", packed: "Packed", shipped: "Shipped", out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled" };
// the four steps shown on the tracking page and in emails
export const PROGRESS: OrderStatus[] = ["pending", "packed", "shipped", "delivered"];
export const progressIndex = (s: OrderStatus) => (s === "out_for_delivery" ? 2 : Math.max(0, PROGRESS.indexOf(s)));

export type OrderLine = { slug: string; name: string; variantId: string; variant: string; qty: number; price: number };
export type Address = { first: string; last: string; line1: string; city: string; state: string; pin: string; country: string };
export type Order = {
  number: string; status: OrderStatus; email: string; phone: string; whatsappOptIn: boolean;
  payment: "upi" | "card" | "cod"; address: Address; lines: OrderLine[];
  subtotal: number; prepaidOff: number; shipping: number; total: number;
  courier?: string; awb?: string; trackingUrl?: string; createdAt: string;
};
