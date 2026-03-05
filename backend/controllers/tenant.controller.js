import mongoose from "mongoose";
import { Tenant } from "../models/tenant.model.js";
import { Payment } from "../models/payment.model.js";

export const createTenant = async (req, res) => {
  try {
    const { userId } = req.auth(); 

    const tenant = await Tenant.create({
      ...req.body,
      ownerId: userId,
      isActive: req.body.status === "Active", 
    });

    return res.status(201).json({
      success: true,
      message: "Tenant created successfully",
      data: tenant,
    });
  } catch (error) {

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      let message = "Duplicate value already exists";
      if (field === "email") message = "Email already exists";
      if (field === "contactNumber") message = "Contact Number already exists";
      return res.status(400).json({ success: false, message });
    }

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }

    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getTenants = async (req, res) => {
  try {
    const { userId } = req.auth();

    // Return only active tenants sorted oldest -> newest by creation time
    const tenants = await Tenant.find({ ownerId: userId, isActive: true }).sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: tenants.length,
      data: tenants,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch tenants" });
  }
};

export const getTenantById = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid tenant ID" });
    }

    const tenant = await Tenant.findOne({ _id: id, ownerId: userId });

    if (!tenant) {
      return res.status(404).json({ success: false, message: "Tenant not found" });
    }

    res.status(200).json({ success: true, data: tenant });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updateTenant = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid tenant ID" });
    }

    if (req.body.status) {
      req.body.isActive = req.body.status === "Active";
    }

    // fetch existing tenant to detect status transitions
    const existingTenant = await Tenant.findOne({ _id: id, ownerId: userId }).lean();
    if (!existingTenant) {
      return res.status(404).json({ success: false, message: "Tenant not found" });
    }

    const tenant = await Tenant.findOneAndUpdate(
      { _id: id, ownerId: userId },
      req.body,
      { runValidators: true, returnDocument: "after" }
    );

    if (!tenant) {
      return res.status(404).json({ success: false, message: "Tenant not found" });
    }

    // If tenant was marked as moved out, or was Active and is now set to Pending,
    // compute and save lastPaidMonth for analytics.
    const wasActiveToPending = existingTenant.status === "Active" && req.body.status === "Pending";
    if (req.body.status === "Moved Out" || wasActiveToPending) {
      try {
        // Find latest paid payment for this tenant (month format YYYY-MM sorts lexicographically)
        const latestPaid = await Payment.findOne({ tenant: tenant._id, paid: true }).sort({ month: -1 }).lean();

        if (latestPaid && latestPaid.month) {
          tenant.lastPaidMonth = latestPaid.month;
        } else if (tenant.moveInDate) {
          const d = new Date(tenant.moveInDate);
          const moveInKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          tenant.lastPaidMonth = moveInKey;
        }

        // Save the tenant document with the new lastPaidMonth
        await tenant.save();
      } catch (err) {
        console.error('Error setting lastPaidMonth for moved out tenant', err);
      }
    }

    res.status(200).json({
      success: true,
      message: "Tenant updated successfully",
      data: tenant,
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      let message = "Duplicate value already exists";
      if (field === "email") message = "Email already exists";
      if (field === "contactNumber") message = "Contact Number already exists";
      return res.status(400).json({ success: false, message });
    }
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }

    res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteTenant = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid tenant ID" });
    }

    const tenant = await Tenant.findOneAndDelete({ _id: id, ownerId: userId });

    if (!tenant) {
      return res.status(404).json({ success: false, message: "Tenant not found" });
    }

    res.status(200).json({ success: true, message: "Tenant deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};