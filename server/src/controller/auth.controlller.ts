import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import { UserSchema } from "../schema/auth.schema.ts";
import pool from "../config/connectdb.ts";
import bcrypt from "bcryptjs";
import { LoginSchema } from "../schema/LoginSchema.ts";
dotenv.config();

export const register = async (req: Request, res: Response) => {
  try {
    console.log(req.body);

    const result = UserSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        errors: result.error.flatten(),
      });
    }
    console.log(req.body);

    const { name, email, password, role, mobileNumber, outlet_id } =
      result.data;

    const existingUser = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email],
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await pool.query(
      `INSERT INTO users (name, email, password, role, mobile_number, outlet_id)
   VALUES ($1, $2, $3, $4, $5, $6)
   RETURNING id, name, email, role, mobile_number, outlet_id`,
      [name, email, hashedPassword, role, mobileNumber, outlet_id],
    );

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: newUser.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const loginUser = async (req: Request, res: Response) => {
  try {
    //  console.log(req.body)
    // Validate request body
    const validated = LoginSchema.safeParse(req.body);

    if (!validated.success) {
      return res.status(400).json({
        success: false,
        errors: validated.error.flatten(),
      });
    }

    const { email, password } = validated.data;

    // Find user by email
    const userResult = await pool.query(
      `
      SELECT id, name, email, password, role,outlet_id
      FROM users
      WHERE email = $1
      `,
      [email],
    );

    // User not found
    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const user = userResult.rows[0];

    // Compare password
    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        // restaurantName: user.restaurant_name,
        outlet_id: user.outlet_id,
      },
      process.env.JWT_SECRET as string,
      {
        expiresIn: "7d",
      },
    );


    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        
      },
    });
  } catch (error) {
    console.log("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }
    const userResult = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = $1`,
      [userId],
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    const user = userResult.rows[0];
    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getAllUser = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, created_at FROM users where role = 'admin' OR role = 'cashier' ORDER BY id DESC `,
    );
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No users found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: result.rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const num_id = Number(id);
    if (isNaN(num_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }
    const result = await pool.query(
      `DELETE FROM users WHERE id = $1 RETURNING id`,
      [num_id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const changeRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!role || (role !== "admin" && role !== "cashier")) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Role must be 'admin' or 'cashier'.",
      });
    }
    const num_id = Number(id);
    if (isNaN(num_id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }
    const result = await pool.query(
      `UPDATE users SET role = $1 WHERE id = $2 RETURNING id`,
      [role, num_id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "User role updated successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
