import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    contactNumber: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    roomNumber: {
      type: String,
      required: true,
    },
    monthlyRent: {
      type: Number,
      required: true,
    },
    moveInDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["Active", "Moved Out", "Pending"],
      default: "Active",
    },
  },
  { timestamps: true },
);

const Tenant = mongoose.model("Tenant", tenantSchema);

export default Tenant;
