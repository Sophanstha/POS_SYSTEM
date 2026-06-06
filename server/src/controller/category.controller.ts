// import type { Request, Response } from "express";
// import { z } from "zod";
// import pool from "../config/connectdb.ts";
// import { createCategorySchema } from "../schema/category.schema.ts";
// import cloudinary from "../config/cloudinary.ts";
// import type{ UploadApiResponse } from "cloudinary";

// const extractCloudinaryPublicId = (url: string): string | null => {
//   try {
//     const parts = url.split('/');
//     const uploadIndex = parts.indexOf('upload');
//     if (uploadIndex === -1) return null;

//     // Skip the version segment (v1234567) if present
//     const afterUpload = parts.slice(uploadIndex + 1);
//     const withoutVersion = afterUpload[0].startsWith('v')
//       ? afterUpload.slice(1)
//       : afterUpload;

//     // Remove file extension
//     const withExtension = withoutVersion.join('/');
//     return withExtension.replace(/\.[^/.]+$/, '');
//   } catch {
//     return null;
//   }
// };

// // GET /categories
// export const getAllCategories = async (req: Request, res: Response) => {
//   try {
//     const result = await pool.query(
//       `SELECT
//           c.id,
//           c.name,
//           c.image_url,
//           COUNT(m.id) AS total_items
//         FROM categories c
//         LEFT JOIN menu_items m ON m.category_id = c.id
//         GROUP BY c.id, c.name, c.image_url
//         ORDER BY c.created_at DESC`,
//     );
//     return res.status(200).json({
//       success: true,
//       message: "Categories fetched successfully",
//       data: result.rows,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch categories",
//       error,
//     });
//   }
// };

// // GET /categories/:id
// export const getCategoryById = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const num_id = Number(id);
//     if (isNaN(num_id))
//       return res.status(400).json({ success: false, message: "Invalid ID" });

//     const result = await pool.query("SELECT * FROM categories WHERE id = $1", [
//       num_id,
//     ]);

//     if (result.rowCount === 0) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Category not found" });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Category fetched successfully",
//       data: result.rows[0],
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch category",
//       error,
//     });
//   }
// };

// // POST /categories
// export const createCategory = async (req: Request, res: Response) => {
//   try {
//     console.log(req.body)
//     const parsed = createCategorySchema.safeParse(req.body);
//     if (!parsed.success) {
//       return res.status(400).json({
//         success: false,
//         message: "Validation failed",
//         errors: parsed.error.flatten(),
//       });
//     }

//     if (!req.file) {
//       return res.status(400).json({
//         success: false,
//         message: "Image is required",
//       });
//     }

//     const cloudUpload = await new Promise<UploadApiResponse>(
//       (resolve, reject) => {
//         const stream = cloudinary.uploader.upload_stream(
//           { folder: "categories" },
//           (err, result) => {
//             if (err) return reject(err);
//             if (!result) return reject(new Error("Cloudinary upload failed"));
//             resolve(result);
//           }
//         );
//         stream.end(req.file!.buffer);
//       }
//     );

//     const { name } = parsed.data;
//     const image_url = cloudUpload.secure_url;

//     const result = await pool.query(
//       "INSERT INTO categories (name, image_url) VALUES ($1, $2) RETURNING *",
//       [name, image_url], // ← fixed: pass both values
//     );

//     return res.status(201).json({
//       success: true,
//       message: "Category created successfully",
//       data: result.rows[0],
//     });
//   } catch (error: any) {
//     if (error.code === "23505") {
//       return res
//         .status(409)
//         .json({ success: false, message: "Category name already exists" });
//     }
//     return res.status(500).json({
//       success: false,
//       message: "Failed to create category",
//       error,
//     });
//   }
// };

// // PUT /categories/:id
// export const updateCategory = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const num_id = Number(id);
//     if (isNaN(num_id))
//       return res.status(400).json({ success: false, message: "Invalid ID" });

//     const parsed = createCategorySchema.safeParse(req.body);
//     if (!parsed.success) {
//       return res.status(400).json({
//         success: false,
//         message: "Validation failed",
//         errors: parsed.error.flatten(),
//       });
//     }

//     const { name } = parsed.data;
//     const result = await pool.query(
//       "UPDATE categories SET name = $1 WHERE id = $2 RETURNING *",
//       [name, num_id],
//     );

//     if (result.rowCount === 0) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Category not found" });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Category updated successfully",
//       data: result.rows[0],
//     });
//   } catch (error: any) {
//     if (error.code === "23505") {
//       return res
//         .status(409)
//         .json({ success: false, message: "Category name already exists" });
//     }
//     return res.status(500).json({
//       success: false,
//       message: "Failed to update category",
//       error,
//     });
//   }
// };

// // DELETE /categories/:id
// export const deleteCategory = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const num_id = Number(id);
//     if (isNaN(num_id))
//       return res.status(400).json({ success: false, message: "Invalid ID" });

//     const category = await pool.query(
//       "SELECT * FROM categories WHERE id = $1",
//       [num_id],
//     );
//     if (category.rowCount === 0) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Category not found" });
//     }

//     const linkedItems = await pool.query(
//       "SELECT COUNT(*) FROM menu_items WHERE category_id = $1",
//       [num_id],
//     );

//     const itemCount = parseInt(linkedItems.rows[0].count);
//     if (itemCount > 0) {
//       return res.status(409).json({
//         success: false,
//         message: `Cannot delete category. It has ${itemCount} item(s) linked to it.`,
//       });
//     }

//     const result = await pool.query(
//       "DELETE FROM categories WHERE id = $1 RETURNING *",
//       [num_id],
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Category deleted successfully",
//       data: result.rows[0],
//     });
//   } catch (error) {
//     return res.status(500).json({
//       success: false,
//       message: "Failed to delete category",
//       error,
//     });
//   }
// };


import type { Request, Response } from "express";
import pool from "../config/connectdb.ts";
import cloudinary from "../config/cloudinary.ts";
import type { UploadApiResponse } from "cloudinary";
import { createCategorySchema, updateCategorySchema } from "../schema/category.schema.ts";

// ─── helpers ────────────────────────────────────────────────────────────────

const parseNumericId = (raw: string): number | null => {
  const id = Number(raw);
  return isNaN(id) || id <= 0 ? null : id;
};

const uploadToCloudinary = (buffer: Buffer): Promise<UploadApiResponse> =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "categories" },
      (err, result) => {
        if (err) return reject(err);
        if (!result) return reject(new Error("Cloudinary upload failed"));
        resolve(result);
      }
    );
    stream.end(buffer);
  });

const deleteFromCloudinary = async (imageUrl: string): Promise<void> => {
  try {
    const parts = imageUrl.split("/");
    const uploadIndex = parts.indexOf("upload");
    if (uploadIndex === -1) return;

    const afterUpload = parts.slice(uploadIndex + 1);
    // strip version segment (v1234567) if present
    const withoutVersion = afterUpload[0].startsWith("v")
      ? afterUpload.slice(1)
      : afterUpload;

    const publicId = withoutVersion.join("/").replace(/\.[^/.]+$/, "");
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // non-fatal — log but don't crash the request
    console.error("Cloudinary delete failed for:", imageUrl);
  }
};

// ─── GET /categories ─────────────────────────────────────────────────────────

export const getAllCategories = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.image_url,
        COUNT(m.id)::int AS total_items
      FROM categories c
      LEFT JOIN menu_items m ON m.category_id = c.id
      GROUP BY c.id, c.name, c.image_url
      ORDER BY c.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      message: "Categories fetched successfully",
      data: result.rows,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
      error,
    });
  }
};

// ─── GET /categories/:id ──────────────────────────────────────────────────────

export const getCategoryById = async (req: Request, res: Response) => {
  const id = parseNumericId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid ID" });

  try {
    const result = await pool.query(
      "SELECT * FROM categories WHERE id = $1",
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Category fetched successfully",
      data: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch category",
      error,
    });
  }
};

// ─── POST /categories ─────────────────────────────────────────────────────────

export const createCategory = async (req: Request, res: Response) => {
  const parsed = createCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: "Image is required" });
  }

  try {
    const upload = await uploadToCloudinary(req.file.buffer);

    const result = await pool.query(
      "INSERT INTO categories (name, image_url) VALUES ($1, $2) RETURNING *",
      [parsed.data.name, upload.secure_url]
    );

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "Category name already exists" });
    }
    return res.status(500).json({ success: false, message: "Failed to create category", error });
  }
};

// ─── PUT /categories/:id ──────────────────────────────────────────────────────

export const updateCategory = async (req: Request, res: Response) => {
  const id = parseNumericId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid ID" });

  const parsed = updateCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten(),
    });
  }

  try {
    // fetch existing record first
    const existing = await pool.query(
      "SELECT * FROM categories WHERE id = $1",
      [id]
    );
    if (existing.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    let image_url: string = existing.rows[0].image_url;

    // only replace image if a new file was uploaded
    if (req.file) {
      await deleteFromCloudinary(image_url);
      const upload = await uploadToCloudinary(req.file.buffer);
      image_url = upload.secure_url;
    }

    const result = await pool.query(
      "UPDATE categories SET name = $1, image_url = $2 WHERE id = $3 RETURNING *",
      [parsed.data.name, image_url, id]
    );

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "Category name already exists" });
    }
    return res.status(500).json({ success: false, message: "Failed to update category", error });
  }
};

// ─── DELETE /categories/:id ───────────────────────────────────────────────────

export const deleteCategory = async (req: Request, res: Response) => {
  const id = parseNumericId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid ID" });

  try {
    const existing = await pool.query(
      "SELECT * FROM categories WHERE id = $1",
      [id]
    );
    if (existing.rowCount === 0) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    const linkedItems = await pool.query(
      "SELECT COUNT(*)::int AS count FROM menu_items WHERE category_id = $1",
      [id]
    );
    if (linkedItems.rows[0].count > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete — ${linkedItems.rows[0].count} menu item(s) are linked to this category`,
      });
    }

    await deleteFromCloudinary(existing.rows[0].image_url);

    const result = await pool.query(
      "DELETE FROM categories WHERE id = $1 RETURNING *",
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
      data: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete category", error });
  }
};




