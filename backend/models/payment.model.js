import mongoose from "mongoose";
import { Tenant } from "./tenant.model.js";

const paymentSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },

    month: {
      type: String, // Example: "2026-01"
      required: true,
    },

    paid: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Prevent duplicate payment for same tenant + month
paymentSchema.index({ tenant: 1, month: 1 }, { unique: true });

export const Payment = mongoose.model("Payment", paymentSchema);