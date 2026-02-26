import express from "express";
import {
  createBilling,
  getBillings,
  getBillingById,
  updateBillingStatus,
  deleteBilling,
} from "../controllers/billing.controller.js";

const router = express.Router();

router.post("/", createBilling);
router.get("/", getBillings);
router.get("/:id", getBillingById);
router.patch("/:id", updateBillingStatus);
router.delete("/:id", deleteBilling);

export default router;
