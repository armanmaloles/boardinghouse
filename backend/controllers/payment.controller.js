import { Payment } from "../models/payment.model.js";
import { Tenant } from "../models/tenant.model.js";

export const createPayment = async (req, res) => {
  try {
    const { tenantId, month, paid } = req.body;
    const { userId } = req.auth();

    if (!tenantId || !month) {
      return res.status(400).json({ success: false, message: "tenantId and month are required" });
    }

    const tenant = await Tenant.findOne({ _id: tenantId, ownerId: userId });
    if (!tenant) return res.status(404).json({ success: false, message: "Tenant not found" });

    const payment = await Payment.findOneAndUpdate(
      { tenant: tenantId, month },
      { tenant: tenantId, month, paid: !!paid },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    res.status(201).json({ success: true, data: payment });
  } catch (error) {
    console.error("Create payment error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Payment already exists" });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getPayments = async (req, res) => {
  try {
    const { userId } = req.auth();

    const tenants = await Tenant.find({ ownerId: userId }).select("_id");
    const tenantIds = tenants.map((t) => t._id);

    const payments = await Payment.find({ tenant: { $in: tenantIds } }).populate("tenant");

    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    console.error("Get payments error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getPaymentsByTenant = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { tenantId } = req.params;

    const tenant = await Tenant.findOne({ _id: tenantId, ownerId: userId });
    if (!tenant) return res.status(404).json({ success: false, message: "Tenant not found" });

    const payments = await Payment.find({ tenant: tenantId }).populate("tenant");
    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (error) {
    console.error("Get payments by tenant error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const updatePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { paid } = req.body;
    const { userId } = req.auth();

    const payment = await Payment.findById(id).populate("tenant");
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });

    if (!payment.tenant || String(payment.tenant.ownerId) !== String(userId)) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    payment.paid = !!paid;
    await payment.save();

    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    console.error("Update payment error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.auth();

    const payment = await Payment.findById(id).populate("tenant");
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found" });

    if (!payment.tenant || String(payment.tenant.ownerId) !== String(userId)) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    await payment.remove();
    res.status(200).json({ success: true, message: "Payment deleted" });
  } catch (error) {
    console.error("Delete payment error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
