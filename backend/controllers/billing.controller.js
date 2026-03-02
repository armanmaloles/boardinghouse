import Billing from "../models/billing.model.js";
import Tenant from "../models/tenant.model.js";

// Generate bills for all active tenants
export const generateMonthlyBills = async (req, res) => {
  try {
    const { month, dueDate } = req.body;

    // Fetch active tenants
    const activeTenants = await Tenant.find({ isActive: true });

    if (!activeTenants.length) {
      return res.status(404).json({ success: false, message: "No active tenants" });
    }

    // Prevent duplicates
    const existingBills = await Billing.find({ month });
    if (existingBills.length > 0) {
      return res.status(400).json({ success: false, message: "Bills already generated for this month" });
    }

    // Create bills
    const bills = await Promise.all(
      activeTenants.map((tenant) =>
        Billing.create({
          tenantId: tenant._id,
          month,
          amount: tenant.monthlyRent,
          dueDate,
          status: "Pending",
        })
      )
    );

    res.status(201).json({ success: true, bills });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Mark overdue bills (can be called from cron)
export const markOverdueBills = async () => {
  try {
    const today = new Date();

    const result = await Billing.updateMany(
      { status: "Pending", dueDate: { $lt: today } },
      { $set: { status: "Overdue" } }
    );

    console.log(`Overdue bills updated: ${result.modifiedCount}`);
  } catch (error) {
    console.error("Error updating overdue bills:", error);
  }
};