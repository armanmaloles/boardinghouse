import express from "express";
import { generateMonthlyBills } from "../controllers/billing.controller.js";

const router = express.Router();

// POST /api/billing/generate
router.post("/generate", generateMonthlyBills);

export default router;