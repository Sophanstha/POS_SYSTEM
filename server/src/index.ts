import express from "express";
import dotenv from "dotenv";
import pool from "./config/connectdb.ts";
import { error } from "node:console";
import helmet from "helmet";
import cors from "cors";
import { requestLogger } from "./middleware/RequestTrigger.ts";
import MenuRouter from "./router/menuitem.Router.ts";
import AuthRouter from "./router/autth.router.ts";
import cafeRouter from "./router/cafetable.router.ts";
import categoryRoter from "./router/category.router.ts";
import orderRouetr from "./router/order.router.ts";
import router from "./router/outlet.ts";
dotenv.config();

const app = express();
// app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);
app.get("/", (req, res) => {
  res.send("Server Running...");
});

const PORT = process.env.PORT || 5000;

pool
  .query("SELECT 1")
  .then(() => console.log("Database connected"))
  .catch((err) => {
    if (err instanceof Error) {
      console.log("error : ", err.message);
    }
  });
// menu item route
app.use("/api/v1/menu", MenuRouter);
// Auth route
app.use("/api/v1/auth", AuthRouter);
// table route
app.use("/api/v1/cafetable", cafeRouter);
// category route
app.use('/api/v1/category',categoryRoter)
//order router
app.use("/api/v1/order",orderRouetr) 
// outlets router
app.use("/api/v1/outlet",router)
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
