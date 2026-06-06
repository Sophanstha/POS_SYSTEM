import { Router } from "express";
import { validate } from "../middleware/validate.ts";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";
import { createOutlet, deleteOutlet, getAllOutlets, getOutletById, getOutletStats, toggleOutletStatus, updateOutlet } from "../controller/outlet.controller.ts";
import { createOutletSchema, updateOutletSchema } from "../schema/outlet.schema.ts";

const router = Router();

// All outlet routes require auth
router.use(authMiddleware);

// superadmin only
router.get("/", roleGrade("superadmin"), getAllOutlets);
router.get("/:id", roleGrade("superadmin", "admin"), getOutletById);
router.post(
  "/",
  roleGrade("superadmin"),
  validate(createOutletSchema),
  createOutlet,
);
router.put(
  "/:id",
  roleGrade("superadmin"),
  validate(updateOutletSchema),
  updateOutlet,
);
router.patch("/:id/toggle", roleGrade("superadmin"), toggleOutletStatus);
router.delete("/:id", roleGrade("superadmin"), deleteOutlet);

// superadmin + admin can see stats
router.get("/:id/stats", roleGrade("superadmin", "admin"), getOutletStats);

export default router;
