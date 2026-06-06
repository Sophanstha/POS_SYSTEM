import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";
import { createTable, deleteTable, getAllTable, getTableStatus, updateTableStatus } from "../controller/cafeTable.controller.ts";
import { outletGuard } from "../middleware/outletgrude.ts";

const cafeRouter = Router();
cafeRouter.use(authMiddleware); // ✅ runs first — verifies token, sets req.user
cafeRouter.use(outletGuard);   // ✅ runs second — reads req.user.outlet_id, sets req.outlet_id

// now req.outlet_id is available in every controller below
cafeRouter.route('/').post(roleGrade('admin', 'superadmin'), createTable);
cafeRouter.route('/getAll').get(getAllTable);
cafeRouter.route('/status/:table_num').put(updateTableStatus);
cafeRouter.route('/:table_num').delete(deleteTable);
cafeRouter.route('/tablestatus/:table_num').get(getTableStatus);
export default cafeRouter