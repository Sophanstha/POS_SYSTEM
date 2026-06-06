import type { Request, Response } from "express";
import pool from "../config/connectdb.ts";
import { cafeTableSchema } from "../schema/cafetableSchema.ts";
export const createTable = async (req: Request, res: Response) => {
  try {
    let outlet_id = req.outlet_id;
    // console.log('out',outlet_id)
    const parsed = cafeTableSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    if(outlet_id == null){
      outlet_id = parsed.data.outlet_id
    }


    const { table_number, capacity, status, } = parsed.data;
    // console.log(parsed.data);

    const { rows: existing } = await pool.query(
      `SELECT id FROM cafe_tables
       WHERE table_number = $1 AND outlet_id = $2`,
      [table_number, outlet_id],
    );

    if (existing.length > 0) {
      res.status(409).json({
        success: false,
        message: `Table number ${table_number} already exists.`,
      });
      return;
    }
    const { rows } = await pool.query(
      `INSERT INTO cafe_tables (table_number, capacity, status, outlet_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [table_number, capacity, status, outlet_id],
    );

    res.status(201).json({
      success: true,
      message: "Table created successfully.",
      data: rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
export const updateTableStatus = async (req: Request, res: Response) => {
  try {
    const { table_num } = req.params;
    const { status } = req.body;
    let outlet_id = req.outlet_id;
    const tablenumber = Number(table_num);
    console.log("body",req.body.outlet_id)

    if (isNaN(tablenumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table number.",
      });
    }
    if(outlet_id === null){
      outlet_id = req.body.outlet_id
    }
    console.log("outlet",outlet_id)

    const validStatuses = ["free", "pack"];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table status.",
      });
    }

    const { rows } = await pool.query(
      `UPDATE cafe_tables
       SET status = $1
       WHERE table_number = $2 AND outlet_id =$3
       RETURNING *`,
      [status, tablenumber, outlet_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Table status updated successfully.",
      data: rows[0],
    });
  } catch (error) {
    console.error("updateTableStatus error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

export const deleteTable = async (req: Request, res: Response) => {
  try {
    const { table_num } = req.params;
    const tablenumber = Number(table_num);
    const outlet_id = req.outlet_id;

    // Validate that table_num is a valid number
    if (isNaN(tablenumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table number format.",
      });
    }

    // Check if table exists and delete it in one go using RETURNING
    const { rows } = await pool.query(
      `DELETE FROM cafe_tables 
       WHERE table_number = $1 AND outlet_id = $2 
       RETURNING *`,
      [tablenumber, outlet_id],
    );

    // If no rows were returned, the table didn't exist
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Table deleted successfully.",
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

export const getTableStatus = async (req: Request, res: Response) => {
  try {
    const { table_num } = req.params;
    const tablenumber = Number(table_num);
    const outlet_id = req.outlet_id;
    if (isNaN(tablenumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid table number format.",
      });
    }

    const { rows } = await pool.query(
      `SELECT table_number, status 
       FROM cafe_tables 
       WHERE table_number = $1 AND outlet_id = $2`,
      [tablenumber,outlet_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Table status retrieved successfully.",
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

export const getAllTable = async (req: Request, res: Response) => {
  try {
    const outlet_id = req.outlet_id;
  
    const { rows } = await pool.query(
      `SELECT table_number, status, capacity, outlet_id
       FROM cafe_tables
       WHERE outlet_id = $1
       ORDER BY table_number ASC`,
      [outlet_id]
    );

    return res.status(200).json({
      success: true,
      message: "All table data retrieved successfully",
      data: rows,
    });
    
  } catch (error) {
    console.error("getAllTable error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
