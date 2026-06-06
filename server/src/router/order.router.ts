import { Router } from "express";
import { validate } from "../middleware/validate.ts";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";
import { createOrder, deleteOrder, getAllOrdersTillWeek,checkoutOrder } from "../controller/order.controller.ts";

// router.get("/", validate(getOrdersQuerySchema, "query"), getAllOrders);

const orderRouetr = Router()
orderRouetr.route("/").post(authMiddleware,createOrder)
orderRouetr.route("/getweeoOrder").get(authMiddleware,getAllOrdersTillWeek)
orderRouetr.route("/delete/:id").delete(authMiddleware,deleteOrder)
orderRouetr.route("/checkoutorder").post(authMiddleware,checkoutOrder)
export default orderRouetr