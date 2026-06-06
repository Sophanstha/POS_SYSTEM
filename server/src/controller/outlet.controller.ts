import type{ Request, Response } from "express";
import pool from "../config/connectdb.ts";

export const getAllOutlets = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT * FROM outlets ORDER BY created_at DESC`,
    );

    const response = {
      success: true,
      count: result.rows.length,
      data: result.rows,
    };

    res.status(200).json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  GET /api/outlets/:id
// ============================================================
export const getOutletById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await pool.query(`SELECT * FROM outlets WHERE id = $1`, [
      id,
    ]);

    if (result.rowCount === 0) {
      res.status(404).json({ success: false, message: "Outlet not found." });
      return;
    }

    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  POST /api/outlets
//  superadmin only
// ============================================================
export const createOutlet = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { name, address, phone, is_active } = req.body;

    // check duplicate name
    const existing = await pool.query(
      `SELECT id FROM outlets WHERE LOWER(name) = LOWER($1)`,
      [name],
    );
    if (existing.rowCount! > 0) {
      res.status(409).json({
        success: false,
        message: "An outlet with this name already exists.",
      });
      return;
    }

    const result = await pool.query(
      `INSERT INTO outlets (name, address, phone, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, address ?? null, phone ?? null, is_active ?? true],
    );

    const response = {
      success: true,
      message: "Outlet created successfully.",
      data: result.rows[0],
    };

    res.status(201).json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  PUT /api/outlets/:id
//  superadmin only
// ============================================================
export const updateOutlet = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const fields = req.body;

    const existing = await pool.query(`SELECT * FROM outlets WHERE id = $1`, [
      id,
    ]);
    if (existing.rowCount === 0) {
      res.status(404).json({ success: false, message: "Outlet not found." });
      return;
    }

    const keys = Object.keys(fields);
    if (keys.length === 0) {
      res
        .status(400)
        .json({ success: false, message: "No fields provided to update." });
      return;
    }

    const setClauses = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");
    const values: any[] = keys.map((key) => fields[key]);
    values.push(id);

    const result = await pool.query(
      `UPDATE outlets SET ${setClauses} WHERE id = $${values.length} RETURNING *`,
      values,
    );

    const response = {
      success: true,
      message: "Outlet updated successfully.",
      data: result.rows[0],
    };

    res.status(200).json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  PATCH /api/outlets/:id/toggle
//  superadmin only — activate / deactivate outlet
// ============================================================
export const toggleOutletStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    const existing = await pool.query(`SELECT * FROM outlets WHERE id = $1`, [
      id,
    ]);
    if (existing.rowCount === 0) {
      res.status(404).json({ success: false, message: "Outlet not found." });
      return;
    }

    const current = existing.rows[0].is_active;
    const result = await pool.query(
      `UPDATE outlets SET is_active = $1 WHERE id = $2 RETURNING *`,
      [!current, id],
    );

    res.status(200).json({
      success: true,
      message: `Outlet ${!current ? "activated" : "deactivated"} successfully.`,
      data: result.rows[0],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  DELETE /api/outlets/:id
//  superadmin only
// ============================================================
export const deleteOutlet = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    

    // Check if outlet has any orders before deleting
    const hasOrders = await pool.query(
      `SELECT id FROM orders WHERE outlet_id = $1 LIMIT 1`,
      [Number(id)],
    );
    if (hasOrders.rowCount! > 0) {
      res.status(400).json({
        success: false,
        message:
          "Cannot delete outlet with existing orders. Deactivate it instead.",
      });
      return;
    }

    const result = await pool.query(
      `DELETE FROM outlets WHERE id = $1 RETURNING id, name`,
      [Number(id)],
    );

    if (result.rowCount === 0) {
      res.status(404).json({ success: false, message: "Outlet not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: `"${result.rows[0].name}" deleted successfully.`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};

// ============================================================
//  GET /api/outlets/:id/stats
//  superadmin + admin
// ============================================================
export const getOutletStats = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;

    // Check outlet exists
    const outlet = await pool.query(`SELECT * FROM outlets WHERE id = $1`, [
      id,
    ]);
    if (outlet.rowCount === 0) {
      res.status(404).json({ success: false, message: "Outlet not found." });
      return;
    }

    const stats = await pool.query(
      `SELECT
        o.id                                          AS outlet_id,
        o.name                                        AS outlet_name,
        COUNT(ord.id)                                 AS total_orders,
        COALESCE(SUM(ord.total), 0)                   AS total_revenue,
        COALESCE(SUM(CASE WHEN ord.status = 'paid'
          THEN ord.total ELSE 0 END), 0)              AS total_paid,
        COUNT(CASE WHEN ord.status = 'pending'
          THEN 1 END)                                 AS pending_orders
      FROM outlets o
        LEFT JOIN orders ord ON ord.outlet_id = o.id
      WHERE o.id = $1
      GROUP BY o.id, o.name`,
      [id],
    );

    // Today's revenue breakdown
    const todayStats = await pool.query(
      `SELECT
        COUNT(id)             AS today_orders,
        COALESCE(SUM(total), 0) AS today_revenue
       FROM orders
       WHERE outlet_id = $1
         AND created_at::date = CURRENT_DATE`,
      [id],
    );

    res.status(200).json({
      success: true,
      data: {
        ...stats.rows[0],
        today_orders: todayStats.rows[0].today_orders,
        today_revenue: todayStats.rows[0].today_revenue,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ success: false, message });
  }
};
