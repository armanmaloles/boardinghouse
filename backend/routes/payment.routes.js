import express from "express";
import { requireAuth } from "@clerk/express";
import {
  createPayment,
  getPayments,
  getPaymentsByTenant,
  updatePayment,
  deletePayment,
} from "../controllers/payment.controller.js";

const router = express.Router();

router.use(requireAuth());

router.post("/", createPayment);
router.get("/", getPayments);
router.get("/tenant/:tenantId", getPaymentsByTenant);
router.put("/:id", updatePayment);
router.delete("/:id", deletePayment);

export default router;
