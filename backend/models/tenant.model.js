import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      set: (v) => v.replace(/\s+/g, " ").trim(), // clean multiple spaces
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

// removed email/contactNumber indexes — fields deleted from schema

tenantSchema.pre("save", function () {
  this.isActive = this.status === "Active";
});

export const Tenant = mongoose.model("Tenant", tenantSchema);

 