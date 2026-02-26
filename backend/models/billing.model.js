import mongoose from "mongoose";

const billingSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    month: {
      type: String, // Example: "2026-01"
      required: true,
    },
    rentAmount: {
      type: Number,
      required: true,
    },
    utilities: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Paid", "Pending", "Overdue"],
      default: "Pending",
    },
    dueDate: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate billing per tenant per month
billingSchema.index({ tenantId: 1, month: 1 }, { unique: true });

const Billing = mongoose.model("Billing", billingSchema);

export default Billing;
