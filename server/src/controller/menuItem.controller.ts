import type { Response, Request } from "express";
// import { number } from "zod";
import pool from "../config/connectdb.ts";
import type { ApiResponse, MenuItem, MenuItemWithCategory } from "../types/type.ts";
import type{ CreateMenuItemInput, UpdateMenuItemInput } from "../schema/menu.schema.ts";
import cloudinary from "../config/cloudinary.ts";
import type{ UploadApiResponse } from "cloudinary";

// Extracts "menu-items/filename" from full Cloudinary URL
const extractCloudinaryPublicId = (url: string): string | null => {
  try {
    const parts = url.split('/');
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) return null;

    // Skip the version segment (v1234567) if present
    const afterUpload = parts.slice(uploadIndex + 1);
    const withoutVersion = afterUpload[0].startsWith('v')
      ? afterUpload.slice(1)
      : afterUpload;

    // Remove file extension
    const withExtension = withoutVersion.join('/');
    return withExtension.replace(/\.[^/.]+$/, '');
  } catch {
    return null;
  }
};
export const createMenuItem = async (req: Request, res: Response) => {
  try {
    const { name, category_id, price, description, is_available } =
      req.body as CreateMenuItemInput;

    // check category
    const cat = await pool.query(
      `SELECT id FROM categories WHERE id = $1`,
      [category_id]
    );

    if (cat.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    // file check
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image is required",
      });
    }

    // upload cloudinary
    const cloudUpload = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "menu-items" },
          (err, result) => {
            if (err) return reject(err);
            if (!result)
              return reject(new Error("Cloudinary upload failed"));
            resolve(result);
          }
        );

      req.file && stream.end(req.file.buffer) 
      }
    );

    const image_url = cloudUpload.secure_url;

    // insert DB
    const result = await pool.query(
      `INSERT INTO menu_items
        (name, category_id, price, description, image_url, is_available)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [
        name,
        category_id,
        price,
        description ?? null,
        image_url,
        is_available,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error ? error.message : "Something went wrong",
    });
  }
};

// getAll MenuItem
export const getAllMenuItems = async (req: Request, res: Response) => {
  try {
    const { category_id } = req.query;
    console.log(category_id);

    let query = `
      SELECT
        m.id,
        m.name,
        m.description,
        m.price,
        m.is_available,
        m.image_url,
        m.created_at,
        c.id   AS category_id,
        c.name AS category_name
      FROM menu_items m
      JOIN categories c ON m.category_id = c.id
    `;

    const values: any[] = [];

    if (category_id) {
      query += ` WHERE m.category_id = $1`;
      values.push(Number(category_id));
    }

    query += ` ORDER BY c.name, m.name`;

    const result = await pool.query<MenuItemWithCategory>(query, values);

    const response: ApiResponse<MenuItemWithCategory[]> = {
      success: true,
      count: result.rows.length,
      data: result.rows,
    };

    res.status(200).json(response);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};


// delete menu
export const deleteMenuItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
 
    const result = await pool.query<Pick<MenuItem, 'id' | 'name'>>(
      `DELETE FROM menu_items WHERE id = $1 RETURNING id, name`,
      [id]
    );
 
    if (result.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Menu item not found.' });
      return;
    }
 
    const response: ApiResponse = {
      success: true,
      message: `"${result.rows[0].name}" deleted successfully.`,
    };
 
    res.status(200).json(response);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateMenuItem = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const fields: UpdateMenuItemInput = req.body;

    // Check item exists
    const existing = await pool.query<MenuItem>(
      `SELECT * FROM menu_items WHERE id = $1`,
      [id]
    );
    if (existing.rowCount === 0) {
      res.status(404).json({ success: false, message: 'Menu item not found.' });
      return;
    }

    // If a new image is uploaded — upload to Cloudinary and delete old one
    if (req.file) {
      const cloudUpload = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: 'menu-items' }, (err, result) => {
            if (err || !result) reject(err ?? new Error('Cloudinary upload failed.'));
            else resolve(result);
          })
          .end(req.file!.buffer);
      });
      // Delete old image from Cloudinary if it exists
      const oldImageUrl = existing.rows[0]?.image_url;
      if (oldImageUrl) {
        const publicId = extractCloudinaryPublicId(oldImageUrl);
        if (publicId) await cloudinary.uploader.destroy(publicId);
      }

      // Add new image_url to fields so it gets included in SET clause
      fields.image_url = cloudUpload.secure_url;
    }

    const keys = Object.keys(fields) as (keyof UpdateMenuItemInput)[];
    if (keys.length === 0) {
      res.status(400).json({ success: false, message: 'No fields provided to update.' });
      return;
    }

    const setClauses = keys.map((key, i) => `${key} = $${i + 1}`).join(', ');
    const values: any[] = keys.map((key) => fields[key]);
    values.push(id);

    const result = await pool.query<MenuItem>(
      `UPDATE menu_items SET ${setClauses} WHERE id = $${values.length} RETURNING *`,
      values
    );

    const response: ApiResponse<MenuItem> = {
      success: true,
      message: 'Menu item updated.',
      data: result.rows[0],
    };

    res.status(200).json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Something went wrong.';
    res.status(500).json({ success: false, message });
  }
};

export const getMenuItemById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    // const itemid =Number(id)

    const query = `
      SELECT
        m.id,
        m.name,
        m.description,
        m.price,
        m.is_available,
        m.image_url,
        m.created_at,
        c.id AS category_id,
        c.name AS category_name
      FROM menu_items m
      JOIN categories c ON m.category_id = c.id
      WHERE m.id = $1
    `;

    const result = await pool.query<MenuItemWithCategory>(query, [
      Number(id),
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    const response: ApiResponse<MenuItemWithCategory> = {
      message :"menu item data",
      success: true,
      data: result.rows[0],
    };

    return res.status(200).json(response);
  } catch (error) {
    if (error instanceof Error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateMenuAbility = async(req:Request , res:Response)=>{
  try {
    const {id} = req.params;
    const {is_available} = req.body as {is_available:boolean};
     console.log(is_available,id);
    const result = await pool.query<MenuItem>(
      `UPDATE menu_items SET is_available = $1 WHERE id = $2 RETURNING *`,
      [is_available,Number(id)]
    );
    if(result.rowCount === 0){
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }
    const response: ApiResponse<MenuItem> = {
      success: true,
      message: "Menu item availability updated",
      data: result.rows[0],
    };
    return res.status(200).json(response);   
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error updating menu availability:", error);
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
 