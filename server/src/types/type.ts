// ------------------
//  Database Models
// ------------------

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: "admin" | "cashier" | "superadmin";
  created_at: Date;
}

export interface Category {
  id: number;
  name: string;
  created_at: Date;
}

export interface MenuItem {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  image:string
  is_available: boolean;
  created_at: Date;
}

// MenuItem joined with category name (used in GET /api/menu)
export interface MenuItemWithCategory extends MenuItem {
  category_name: string;
}

export interface CafeTable {
  id: number;
  table_number: number;
  capacity: number;
  status: "free" | "occupied";
  created_at: Date;
}

export interface ApiResponse<T = null> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
}

export interface AuthPayload {
  id: number;
  email: string;
  role: "admin" | "cashier" | "superadmin";
  outlet_id : null | number
}

// Extends Express Request to carry the logged-in user
// export interface AuthRequest extends Request {
//   user?: AuthPayload;
// }



export type OrderType   = "dine-in" | "takeaway";
export type OrderStatus = "pending" | "ready" | "paid" | "cancelled";
export type PaymentMethod = "cash" | "card" | "esewa" | "khalti";
 
export interface Order {
  id: number;
  user_id: number;
  table_id: number | null;       // null for takeaway
  type: OrderType;
  status: OrderStatus;
  subtotal: string;              // NUMERIC comes back as string from pg
  vat_amount: string;
  total: string;
  payment_method: PaymentMethod | null;  // null until paid
  paid_at: Date | null;                  // null until paid
  created_at: Date;
}
 
export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  unit_price: string;            // NUMERIC comes back as string from pg
  note: string | null;
  created_at: Date;
}
 
// Order with items nested (used in GET /api/orders responses)
export interface OrderWithItems extends Order {
  items: OrderItem[] | null;     // null when order has no items (LEFT JOIN)
}
 
// ------------------
//  Request Body Types
// ------------------
 
export interface CreateOrderItemInput {
  menu_item_id: number;
  quantity: number;
  note?: string | null;
}
 
export interface CreateOrderInput {
  table_id?: number | null;
  type: OrderType;
  items: CreateOrderItemInput[];
}
 
export interface UpdateOrderStatusInput {
  status: Exclude<OrderStatus, "pending">;  // can't manually set back to pending
  payment_method?: PaymentMethod;
}
 
// ------------------
//  Query Param Types
// ------------------
 
export interface GetOrdersQuery {
  page: number;
  limit: number;
  status?: OrderStatus;
  type?: OrderType;
  date?: string;              // YYYY-MM-DD
}
 
// ------------------
//  Internal / DB Row Types
// ------------------
 
// Raw row from menu_items used during order creation
export interface MenuItemRow {
  id: number;
  name: string;
  price: string;              // NUMERIC comes back as string from pg
  is_available: boolean;
}


// Order item after price is resolved from DB
export interface EnrichedOrderItem extends CreateOrderItemInput {
  unit_price: number;
}
 
// Pagination meta included in list responses
export interface PaginationMeta {
  total_count: number;
  page: number;
  limit: number;
  total_pages: number;
}
 
// ------------------
//  API Response Types
// ------------------
 
export interface ApiResponse<T = null> {
  success: boolean;
  message?: string;
  data?: T;
  count?: number;
}
 
export interface PaginatedApiResponse<T> {
  success: boolean;
  meta: PaginationMeta;
  data: T[];
}
 
// ------------------
//  Auth Types
// ------------------
 
export interface AuthPayload {
  id: number;
  email: string;
  role: "admin" | "cashier";
}
 
// Extends Express Request to carry the logged-in user
export interface AuthRequest extends Request {
  user: AuthPayload;            // non-optional after auth middleware runs
}
 
// ------------------
//  State Machine
// ------------------
 
export const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending:   ["ready", "cancelled"],
  ready:     ["paid",  "cancelled"],
  paid:      [],
  cancelled: [],
};
 
export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
 