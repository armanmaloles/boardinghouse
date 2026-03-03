import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      set: (v) => v.replace(/\s+/g, " ").trim(), // clean multiple spaces
    },

    contactNumber: {
      type: String,
      required: true,
      trim: true,
      unique: true, // ✅ globally unique
      set: (value) => {
        if (!value) return value;
        value = value.replace(/[\s-]/g, ""); // Remove spaces & dashes
        if (value.startsWith("+63")) return "0" + value.slice(3); // +63 -> 09
        return value;
      },
      match: [
        /^09\d{9}$/,
        "Contact number must be a valid PH mobile number (09XXXXXXXXX)",
      ],
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email must be a valid email address"],
    },

    roomNumber: {
      type: String,
      required: true,
      trim: true,
    },

    monthlyRent: {
      type: Number,
      required: true,
      min: [0, "Monthly rent cannot be negative"],
    },

    moveInDate: {
      type: Date,
      required: true,
    },

    // The last month the tenant is considered paid (format: "YYYY-MM").
    // Populated when a tenant is marked Moved Out so analytics can use it.
    lastPaidMonth: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["Active", "Moved Out", "Pending"],
      default: "Active",
    },

    ownerId: {
      type: String, 
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

tenantSchema.index({ email: 1, ownerId: 1 }, { unique: true });
tenantSchema.index({ contactNumber: 1, ownerId: 1 }, { unique: true });

tenantSchema.pre("save", function () {
  this.isActive = this.status === "Active";
});

export const Tenant = mongoose.model("Tenant", tenantSchema);

 