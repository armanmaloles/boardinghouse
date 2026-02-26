import Billing from "../models/billing.model.js";

// CREATE BILL
export const createBilling = async (req, res) => {
  try {
    const { tenantId, month, rentAmount, utilities, dueDate } = req.body;

    const totalAmount = rentAmount + (utilities || 0);

    // Check if a billing already exists for this tenant for the given month
    const existingBilling = await Billing.findOne({ tenantId, month });
    if (existingBilling) {
      return res
        .status(400)
        .json({ message: "Billing for this tenant and month already exists." });
    }

    const billing = await Billing.create({
      tenantId,
      month,
      rentAmount,
      utilities,
      totalAmount,
      dueDate,
    });

    res.status(201).json(billing);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET ALL BILLINGS
export const getBillings = async (req, res) => {
  try {
    const billings = await Billing.find().populate("tenantId");
    res.json(billings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET SINGLE BILLING
export const getBillingById = async (req, res) => {
  try {
    const billing = await Billing.findById(req.params.id).populate("tenantId");

    if (!billing) {
      return res.status(404).json({ message: "Billing not found" });
    }

    res.json(billing);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE STATUS (Mark as Paid)
export const updateBillingStatus = async (req, res) => {
  try {
    const billing = await Billing.findById(req.params.id);

    if (!billing) {
      return res.status(404).json({ message: "Billing not found" });
    }

    billing.status = req.body.status || billing.status;
    await billing.save();

    res.json(billing);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE BILLING
export const deleteBilling = async (req, res) => {
  try {
    await Billing.findByIdAndDelete(req.params.id);
    res.json({ message: "Billing deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
