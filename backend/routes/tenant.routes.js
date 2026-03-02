import express from "express";
import { requireAuth } from "@clerk/express";
import {
  createTenant,
  getTenants,
  getTenantById,
  updateTenant,
  deleteTenant,
} from "../controllers/tenant.controller.js";

const router = express.Router();

// 🔐 All routes require login
router.use(requireAuth());

router.post("/", createTenant);
router.get("/", getTenants);
router.get("/:id", getTenantById);
router.put("/:id", updateTenant);
router.delete("/:id", deleteTenant);

export default router;