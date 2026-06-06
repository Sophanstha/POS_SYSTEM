// import { AuthPayload } from './index';
import { AuthPayload } from "./type.ts";

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
      outlet_id?: number | null;
    }
  }
}
