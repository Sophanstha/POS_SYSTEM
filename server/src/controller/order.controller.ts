// controllers/order.controller.ts

import type { Request, Response } from "express";
import { createOrderSchema } from "../schema/order.schema.ts";
import pool from "../config/connectdb.ts";
// import pool from "../config/db";
// import { createOrderSchema } from "../validations/order.validation";

export const createOrder = async (req: Request, res: Response) => {
  // Validate before acquiring a connection
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  const { table_id, type, items } = parsed.data;
  const userId = req.user?.id || 1;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Combine table + menu checks into parallel queries
    const [tableCheck, menuCheck] = await Promise.all([
      table_id
        ? client.query(`SELECT id FROM cafe_tables WHERE id = $1`, [table_id])
        : Promise.resolve(null),
      client.query(`SELECT id, price FROM menu_items WHERE id = ANY($1)`, [
        items.map((i) => i.menu_item_id),
      ]),
    ]);

    if (table_id && tableCheck?.rows.length === 0) {
      throw new Error("Table does not exist");
    }

    if (menuCheck.rows.length !== items.length) {
      throw new Error("One or more menu items do not exist");
    }

    // Build price map and compute totals before any write
    const menuMap = new Map<number, number>(
      menuCheck.rows.map((m) => [m.id, Number(m.price)])
    );

    let subtotal = 0;
    for (const item of items) {
      subtotal += menuMap.get(item.menu_item_id)! * item.quantity;
    }
    const vatAmount = subtotal * 0.13;
    const total = subtotal + vatAmount;

    // Single INSERT with all totals — no UPDATE needed
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, table_id, type, status, subtotal, vat_amount, total)
       VALUES ($1, $2, $3, 'pending', $4, $5, $6)
       RETURNING *`,
      [userId, table_id ?? null, type, subtotal, vatAmount, total]
    );

    const order = orderResult.rows[0];

    // Batch insert all order items in a single query
    const itemValues: unknown[] = [];
    const itemPlaceholders = items.map((item, i) => {
      const base = i * 5;
      itemValues.push(
        order.id,
        item.menu_item_id,
        item.quantity,
        menuMap.get(item.menu_item_id)!,
        item.note || null
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`;
    });

    await client.query(
      `INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, note)
       VALUES ${itemPlaceholders.join(", ")}`,
      itemValues
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order,
    });
  } catch (error: any) {
    await client.query("ROLLBACK");
    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  } finally {
    client.release();
  }
};

export const getAllOrdersTillWeek = async (req: Request, res: Response) => {
  const page   = Math.max(1, parseInt(req.query.page as string)  || 1);
  const limit  = Math.min(100, parseInt(req.query.limit as string) || 20);
  const offset = (page - 1) * limit;
  const status = req.query.status as string | undefined;

  const VALID_STATUSES = new Set(["pending", "preparing", "served", "cancelled"]);
  if (status && !VALID_STATUSES.has(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Must be one of: ${[...VALID_STATUSES].join(", ")}`,
    });
  }

  const client = await pool.connect();

  try {
    const conditions: string[] = [`o.created_at >= NOW() - INTERVAL '7 days'`];
    const params: unknown[]    = [];

    if (status) {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }

    const where = conditions.join(" AND ");

    const [countResult, ordersResult] = await Promise.all([
      client.query(
        `SELECT COUNT(*) AS total
         FROM orders o
         WHERE ${where}`,
        params
      ),


      client.query(
        `SELECT
           o.id,
           o.type,
           o.status,
           o.subtotal,
           o.vat_amount,
           o.total,
           o.created_at,

           -- Table info (nullable for takeaway orders)
           o.table_id,
           t.table_number,

           -- Cashier / waiter who placed the order
           o.user_id,
           u.name AS user_name,

           -- All items aggregated into a JSON array in one pass
           COALESCE(
             json_agg(
               json_build_object(
                 'id',           oi.id,
                 'menu_item_id', oi.menu_item_id,
                 'name',         mi.name,
                 'quantity',     oi.quantity,
                 'unit_price',   oi.unit_price,
                 'subtotal',     oi.quantity * oi.unit_price,
                 'note',         oi.note
               )
               ORDER BY oi.id
             ) FILTER (WHERE oi.id IS NOT NULL),
             '[]'
           ) AS items

         FROM orders o
         LEFT JOIN cafe_tables t  ON t.id  = o.table_id
         LEFT JOIN users u        ON u.id  = o.user_id
         LEFT JOIN order_items oi ON oi.order_id  = o.id
         LEFT JOIN menu_items  mi ON mi.id = oi.menu_item_id

         WHERE ${where}

         GROUP BY o.id, t.table_number, u.name

         ORDER BY o.created_at DESC

         LIMIT  $${params.length + 1}
         OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
    ]);

    const total      = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      success: true,
      data: ordersResult.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  } finally {
    client.release();
  }
};

export const deleteOrder = async (req: Request, res: Response) => {
  const {id} =req.params;
  const orderId = Number(id)

  if (isNaN(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID",
    });
  }

  const client = await pool.connect();

  try {
    // ✅ DELETE ... RETURNING lets us check existence + status in one query
    // No need to SELECT first
    const result = await client.query(
      `DELETE FROM orders
       WHERE id = $1
         AND status NOT IN ('ready', 'paid')
       RETURNING id, status`,
      [orderId]
    );


    if (result.rows.length === 0) {
      const exists = await client.query(
        `SELECT status FROM orders WHERE id = $1`,
        [orderId]
      );

      if (exists.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      return res.status(409).json({
        success: false,
        message: `Cannot delete an order with status "${exists.rows[0].status}"`,
      });
    }


    return res.status(200).json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong",
    });
  } finally {
    client.release();
  }
};


interface IncomingItem {
  menuItemId: number
  quantity: number
  note?: string
}

interface CheckoutPayload {
  userId: number
  tableId: number | null
  type: 'dine-in' | 'takeaway'
  paymentMethod: 'cash' | 'card' | 'esewa' | 'khalti'
  items: IncomingItem[]
}

export async function checkoutOrder(payload: CheckoutPayload) {
  const { userId, tableId, type, paymentMethod, items } = payload
   console.log(
    { userId, tableId, type, paymentMethod, items }
   )

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    // 1. Validate & fetch real prices from DB (never trust client prices)
    const menuIds = items.map((i) => i.menuItemId)

    const { rows: menuItems } = await client.query(
      `SELECT id, name, price, is_available,image_url
       FROM menu_items
       WHERE id = ANY($1::int[])`,
      [menuIds]
    )

    // Check all items exist and are available
    for (const item of items) {
      const found = menuItems.find((m) => m.id === item.menuItemId)
      if (!found) {
        throw new Error(`Menu item ${item.menuItemId} not found`)
      }
      if (!found.is_available) {
        throw new Error(`"${found.name}" is currently unavailable`)
      }
    }

    // 2. Calculate totals using DB prices (not client prices)
    const VAT_RATE = 0.13
    let subtotal = 0

    const resolvedItems = items.map((item) => {
      const menuItem = menuItems.find((m) => m.id === item.menuItemId)!
      const unitPrice = parseFloat(menuItem.price)
      const lineTotal = unitPrice * item.quantity
      subtotal += lineTotal
      return { ...item, unitPrice, lineTotal }
    })

    const vatAmount = parseFloat((subtotal * VAT_RATE).toFixed(2))
    const total     = parseFloat((subtotal + vatAmount).toFixed(2))

    // 3. Insert order header
    const { rows: orderRows } = await client.query(
      `INSERT INTO orders
         (user_id, table_id, type, status, subtotal, vat_amount, total, payment_method)
       VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7)
       RETURNING *`,
      [userId, tableId, type, subtotal, vatAmount, total, paymentMethod]
    )
    const order = orderRows[0]

    // 4. Insert order items with snapshotted unit_price
    for (const item of resolvedItems) {
      await client.query(
        `INSERT INTO order_items
           (order_id, menu_item_id, quantity, unit_price, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.menuItemId, item.quantity, item.unitPrice, item.note ?? null]
      )
    }

    await client.query('COMMIT')
    return order

  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}