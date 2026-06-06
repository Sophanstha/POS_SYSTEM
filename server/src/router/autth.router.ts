import { Router } from "express";
import { changeRole, deleteUser, getAllUser, getProfile, loginUser, register } from "../controller/auth.controlller.ts";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { roleGrade } from "../middleware/roleGuard.ts";

const AuthRouter = Router();
AuthRouter.route('/register').post(register)
AuthRouter.route('/login').post(loginUser)
AuthRouter.route('/getProfile').get(authMiddleware,getProfile)
AuthRouter.route("/getAllUser").get(authMiddleware,roleGrade('superadmin'),getAllUser);
// AuthRouter.route("/deleteUser/:1d").delete(authMiddleware,roleGrade('superadmin'),deleteUser);
AuthRouter.route("/deleteUser/:id")
  .delete(authMiddleware, roleGrade("superadmin"), deleteUser);
AuthRouter.route("/changeRole/:id").patch(authMiddleware,roleGrade('superadmin'),changeRole);


export default AuthRouter;