import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";
import { createCategory, deleteCategory, getAllCategories, getCategoryById, updateCategory } from "../controller/category.controller.ts";
import { uploadSingle } from "../middleware/multer.ts";

const categoryRoter = Router();
categoryRoter.route("/add").post(authMiddleware,roleGrade('admin','superAdmin'),uploadSingle('image'),createCategory)
categoryRoter.route("/getAll").get(authMiddleware,getAllCategories)
categoryRoter.route("/get/:id").get(authMiddleware, getCategoryById);
categoryRoter.route("/update/:id").put(authMiddleware, roleGrade("admin",'superadmin'),uploadSingle("image"), updateCategory);
categoryRoter.route("/delete/:id").delete(authMiddleware, roleGrade("admin",'superadmin'), deleteCategory);
export default categoryRoter