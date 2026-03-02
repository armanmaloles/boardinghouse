import mongoose from "mongoose";

const billingSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    month: { type: String, required: true }, // e.g., "March 2026"
    amount: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Overdue"],
      default: "Pending",
    },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// Prevent duplicate billing per tenant per month
billingSchema.index({ tenantId: 1, month: 1 }, { unique: true });

const Billing = mongoose.model("Billing", billingSchema);
export default Billing;