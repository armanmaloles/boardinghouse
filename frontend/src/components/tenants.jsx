import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useAuth } from "@clerk/clerk-react";

const Tenants = () => {
  const { getToken } = useAuth();

  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [newTenant, setNewTenant] = useState({
    fullName: "",
    contactNumber: "",
    email: "",
    roomNumber: "",
    monthlyRent: "",
    moveInDate: "",
    status: "Pending",
  });

  const getApi = async () => {
    const token = await getToken();
    return axios.create({
      baseURL: "http://localhost:5000/api",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setNewTenant({
      fullName: "",
      contactNumber: "",
      email: "",
      roomNumber: "",
      monthlyRent: "",
      moveInDate: "",
      status: "Pending",
    });
    setEditMode(false);
    setEditingId(null);
    submitting && setSubmitting(false);
  };

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const api = await getApi();
      const res = await api.get("/tenants");
      setTenants(res.data.data);
    } catch (error) {
      if (error.response?.status === 401) {
        setError("Unauthorized. Please login.");
      } else {
        setError("Failed to load tenants");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddTenant = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const api = await getApi();

      if (editMode && editingId) {
        await api.put(`/tenants/${editingId}`, {
          ...newTenant,
          monthlyRent: Number(newTenant.monthlyRent),
        });
        toast.success("Tenant updated successfully");
      } else {
        await api.post("/tenants", {
          ...newTenant,
          monthlyRent: Number(newTenant.monthlyRent),
        });
        toast.success("Tenant added successfully");
      }

      await fetchTenants();
      closeModal();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          (editMode
            ? "Failed to update tenant"
            : "Failed to add tenant")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (tenant) => {
    setNewTenant({
      fullName: tenant.fullName || "",
      contactNumber: tenant.contactNumber || "",
      email: tenant.email || "",
      roomNumber: tenant.roomNumber || "",
      monthlyRent: tenant.monthlyRent || "",
      moveInDate: tenant.moveInDate
        ? tenant.moveInDate.split("T")[0]
        : "",
      status: tenant.status || "Pending",
    });

    setEditingId(tenant._id);
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (tenantId) => {
    const ok = window.confirm(
      "Are you sure you want to delete this tenant?"
    );
    if (!ok) return;

    try {
      setSubmitting(true);
      const api = await getApi();
      await api.delete(`/tenants/${tenantId}`);

      toast.success("Tenant deleted");
      await fetchTenants();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to delete tenant"
      );
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  if (loading)
    return <div style={styles.center}>Loading tenants...</div>;

  if (error)
    return <div style={styles.error}>{error}</div>;

  return (
    <div style={styles.container}>
      <div style={styles.headerTop}>
        <h2 style={styles.title}>Tenant List</h2>
        <button
          style={styles.addBtn}
          onClick={() => setShowModal(true)}
        >
          + Add Tenant
        </button>
      </div>

      {tenants.length === 0 ? (
        <p>No tenants found.</p>
      ) : (
        <div style={styles.grid}>
          {tenants.map((tenant) => (
            <div key={tenant._id} style={styles.card}>
              <div style={styles.cardHeader}>
                <h3>{tenant.fullName}</h3>
                <div>
                  <span
                    style={{
                      ...styles.status,
                      backgroundColor: getStatusColor(
                        tenant.status
                      ),
                    }}
                  >
                    {tenant.status}
                  </span>
                  <div style={styles.actions}>
                    <button
                      style={styles.actionBtn}
                      onClick={() =>
                        handleEdit(tenant)
                      }
                    >
                      Edit
                    </button>
                    <button
                      style={styles.deleteBtn}
                      onClick={() =>
                        handleDelete(tenant._id)
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              <div style={styles.info}>
                <p><strong>Room:</strong> {tenant.roomNumber}</p>
                <p><strong>Contact:</strong> {tenant.contactNumber}</p>
                <p><strong>Email:</strong> {tenant.email || "N/A"}</p>
                <p><strong>Rent:</strong> ₱{tenant.monthlyRent}</p>
                <p>
                  <strong>Move In:</strong>{" "}
                  {new Date(
                    tenant.moveInDate
                  ).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <h3>
              {editMode ? "Edit Tenant" : "Add Tenant"}
            </h3>

            <form onSubmit={handleAddTenant}>
              {[
                "fullName",
                "roomNumber",
                "contactNumber",
                "email",
              ].map((field) => (
                <div key={field} style={styles.formRow}>
                  <label style={styles.label}>
                    {formatLabel(field)}
                  </label>
                  <input
                    style={{ ...styles.input, marginBottom: 0 }}
                    value={newTenant[field]}
                    onChange={(e) =>
                      setNewTenant({
                        ...newTenant,
                        [field]: e.target.value,
                      })
                    }
                    required={field !== "contactNumber" && field !== "email"}
                  />
                </div>
              ))}

              <div style={styles.formRow}>
                <label style={styles.label}>Monthly Rent</label>
                <input
                  type="number"
                  style={{ ...styles.input, marginBottom: 0 }}
                  value={newTenant.monthlyRent}
                  onChange={(e) =>
                    setNewTenant({
                      ...newTenant,
                      monthlyRent: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div style={styles.formRow}>
                <label style={styles.label}>Move In</label>
                <input
                  type="date"
                  style={{ ...styles.input, marginBottom: 0 }}
                  value={newTenant.moveInDate}
                  onChange={(e) =>
                    setNewTenant({
                      ...newTenant,
                      moveInDate: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div style={styles.formRow}>
                <label style={styles.label}>Status</label>
                <select
                  style={{ ...styles.input, marginBottom: 0 }}
                  value={newTenant.status}
                  onChange={(e) =>
                    setNewTenant({
                      ...newTenant,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Active">Active</option>
                  <option value="Moved Out">Moved Out</option>
                </select>
              </div>

              <div style={{ marginTop: 10 }}>
                <button
                  type="submit"
                  style={styles.btnPrimary}
                >
                  {editMode ? "Update" : "Add"}
                </button>
                <button
                  type="button"
                  style={styles.btnSecondary}
                  onClick={closeModal}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const getStatusColor = (status) => {
  if (status === "Active") return "#22c55e";
  if (status === "Moved Out") return "#ef4444";
  return "#f59e0b";
};

const formatLabel = (field) => {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/Full Name/, "Full Name");
};

const styles = {
  container: { padding: 40, background: "#f4f6f9" },
  headerTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  title: { margin: 0 },
  grid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fill, minmax(320px, 1fr))",
    gap: 20,
  },
  card: {
    background: "#fff",
    padding: 20,
    borderRadius: 14,
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
  },
  status: {
    padding: "4px 10px",
    borderRadius: 20,
    color: "#fff",
    fontSize: 12,
  },
  actions: { display: "flex", gap: 6, marginTop: 8 },
  actionBtn: { padding: 6 },
  deleteBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    padding: 6,
  },
  info: { marginTop: 10 },
  addBtn: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "8px 12px",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.3)",
    display: "grid",
    placeItems: "center",
  },
  modalCard: {
    background: "#fff",
    padding: 20,
    borderRadius: 12,
    width: 520,
    boxShadow: "0 8px 24px rgba(16,24,40,0.1)",
  },
  formRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 10 },
  label: { width: 120, color: "#111827", fontSize: 14, fontWeight: 600 },
  input: { flex: 1, padding: 8, marginBottom: 8, borderRadius: 6, border: "1px solid #e5e7eb" },
  btnPrimary: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: 8,
    marginRight: 8,
  },
  btnSecondary: {
    padding: 8,
  },
  center: { textAlign: "center", padding: 50 },
  error: { color: "red", textAlign: "center", padding: 50 },
};

export default Tenants;