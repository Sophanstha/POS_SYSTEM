import { Router } from "express";
import {
  createMenuItem,
  deleteMenuItem,
  getAllMenuItems,
  updateMenuItem,
  getMenuItemById,
  updateMenuAbility
} from "../controller/menuItem.controller.ts";
import { validate } from "../middleware/validate.ts";
// import type{ createMenuItemSchema } from "../schema/menu.schema.ts";
import {
  createMenuItemSchema,
  updateMenuItemSchema,
} from "../schema/menu.schema.ts";
import { uploadSingle } from "../middleware/multer.ts";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";
const MenuRouter = Router();

MenuRouter.route("/getMenu").get(getAllMenuItems);
MenuRouter.route("/addMenuItem").post(
  authMiddleware,
  roleGrade("admin",'superadmin'),
  uploadSingle("image"),
  validate(createMenuItemSchema),
  createMenuItem
);
MenuRouter.route("/:id").delete(authMiddleware,roleGrade('admin','superadmin'),deleteMenuItem);
MenuRouter.route("/:id").patch(
  authMiddleware,
  roleGrade('admin','superadmin'),
  uploadSingle("image"),
  validate(updateMenuItemSchema),
  updateMenuItem,
);
MenuRouter.route("/:id").get(getMenuItemById);
MenuRouter.route("/updateAvailability/:id").patch(
  authMiddleware,
  roleGrade('admin','superadmin'),
  updateMenuAbility,
);
export default MenuRouter;
