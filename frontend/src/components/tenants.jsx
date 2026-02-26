import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

const Tenants = () => {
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


  const closeModal = () => {
    setShowModal(false);
    setNewTenant({
      fullName: "",
      roomNumber: "",
      contactNumber: "",
      email: "",
      monthlyRent: "",
      moveInDate: "",
      status: "Pending",
    });
    submitting && setSubmitting(false);
    setEditMode(false);
    setEditingId(null);
  };

  const handleAddTenant = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editMode && editingId) {
        await axios.put(`http://localhost:5000/api/tenants/${editingId}`, {
          fullName: newTenant.fullName,
          contactNumber: newTenant.contactNumber,
          email: newTenant.email,
          roomNumber: newTenant.roomNumber,
          monthlyRent: Number(newTenant.monthlyRent),
          moveInDate: newTenant.moveInDate,
          status: newTenant.status,
        });

        toast.success("Tenant updated successfully");
      } else {
        await axios.post("http://localhost:5000/api/tenants", {
          fullName: newTenant.fullName,
          contactNumber: newTenant.contactNumber,
          email: newTenant.email,
          roomNumber: newTenant.roomNumber,
          monthlyRent: Number(newTenant.monthlyRent),
          moveInDate: newTenant.moveInDate,
          status: newTenant.status,
        });

        toast.success("Tenant added successfully");
      }

      await fetchTenants();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || (editMode ? "Failed to update tenant" : "Failed to add tenant"));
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
      moveInDate: tenant.moveInDate ? tenant.moveInDate.split("T")[0] : "",
      status: tenant.status || "Pending",
    });
    setEditingId(tenant._id);
    setEditMode(true);
    setShowModal(true);
  };

  const handleDelete = async (tenantId) => {
    const ok = window.confirm("Are you sure you want to delete this tenant?");
    if (!ok) return;
    try {
      setSubmitting(true);
      await axios.delete(`http://localhost:5000/api/tenants/${tenantId}`);
      toast.success("Tenant deleted");
      await fetchTenants();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete tenant");
    } finally {
      setSubmitting(false);
    }
  };

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const res = await axios.get("http://localhost:5000/api/tenants");
      setTenants(res.data.data || res.data);
    } catch (error) {
      console.error(error.response?.data || error.message);
      setError("Failed to load tenants");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  if (loading) return <div style={styles.center}>Loading tenants...</div>;
  if (error) return <div style={styles.error}>{error}</div>;

  return (
    <div style={styles.container}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <h2 style={styles.title}>Tenant List</h2>
        <button style={styles.addBtn} onClick={() => setShowModal(true)}>
          + Add Tenant
        </button>
      </div>

      {tenants.length === 0 ? (
        <p>No tenants found.</p>
      ) : (
        <div style={styles.grid}>
          {tenants.map((tenant) => (
            <div key={tenant._id} style={styles.card}>
              <div style={styles.header}>
                <h3>{tenant.fullName}</h3>
                <div style={styles.headerRight}>
                  <span
                    style={{
                      ...styles.status,
                      backgroundColor: getStatusColor(tenant.status),
                      marginRight: 10,
                    }}
                  >
                    {tenant.status}
                  </span>
                  <div style={styles.actions}>
                    <button
                      style={styles.actionBtn}
                      onClick={() => handleEdit(tenant)}
                    >
                      Edit
                    </button>
                    <button
                      style={styles.deleteBtn}
                      onClick={() => handleDelete(tenant._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>

              <div style={styles.info}>
                <p>
                  <strong>Room:</strong> {tenant.roomNumber}
                </p>
                <p>
                  <strong>Contact number:</strong> {tenant.contactNumber}
                </p>
                <p>
                  <strong>Email:</strong> {tenant.email || "N/A"}
                </p>
                <p>
                  <strong>Monthly Rent:</strong> ₱{tenant.monthlyRent}
                </p>
                <p>
                  <strong>Move In:</strong>{" "}
                  {new Date(tenant.moveInDate).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div style={styles.modalOverlay} onMouseDown={closeModal}>
          <div
            style={styles.modalCard}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div style={styles.modalHeader}>
              <h3 style={{ margin: 0 }}>{editMode ? "Edit Tenant" : "Add Tenant"}</h3>
              <button style={styles.closeBtn} onClick={closeModal}>
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTenant}>
              <div style={styles.formRow}>
                <label style={styles.label}>Full name</label>
                <input
                  style={styles.input}
                  value={newTenant.fullName}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, fullName: e.target.value })
                  }
                  required
                />
              </div>
              <div style={styles.formRow}>
                <label style={styles.label}>Room number</label>
                <input
                  style={styles.input}
                  value={newTenant.roomNumber}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, roomNumber: e.target.value })
                  }
                  required
                />
              </div>
              <div style={styles.formRow}>
                <label style={styles.label}>Contact number</label>
                <input
                  style={styles.input}
                  value={newTenant.contactNumber}
                  onChange={(e) =>
                    setNewTenant({
                      ...newTenant,
                      contactNumber: e.target.value,
                    })
                  }
                />
              </div>
              <div style={styles.formRow}>
                <label style={styles.label}>Email</label>
                <input
                  style={styles.input}
                  type="email"
                  value={newTenant.email}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, email: e.target.value })
                  }
                />
              </div>

              <div style={styles.formRow}>
                <label style={styles.label}>Monthly Rent</label>
                <input
                  type="number"
                  style={styles.input}
                  value={newTenant.monthlyRent}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, monthlyRent: e.target.value })
                  }
                  required
                />
              </div>

              <div style={styles.formRow}>
                <label style={styles.label}>Move In Date</label>
                <input
                  type="date"
                  style={styles.input}
                  value={newTenant.moveInDate}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, moveInDate: e.target.value })
                  }
                  required
                />
              </div>

              <div style={styles.formRow}>
                <label style={styles.label}>Status</label>
                <select
                  style={styles.input}
                  value={newTenant.status}
                  onChange={(e) =>
                    setNewTenant({ ...newTenant, status: e.target.value })
                  }
                >
                  <option value="Pending">Pending</option>
                  <option value="Active">Active</option>
                  <option value="Moved Out">Moved Out</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="submit" style={styles.btnPrimary}>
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
  switch (status) {
    case "Active":
      return "#22c55e";
    case "Moved Out":
      return "#ef4444";
    case "Pending":
      return "#f59e0b";
    default:
      return "#6b7280";
  }
};

const styles = {
  container: {
    padding: "40px",
    minHeight: "100vh",
    background: "#f4f6f9",
  },
  title: {
    marginBottom: "30px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
    gap: "20px",
  },
  card: {
    background: "#ffffff",
    padding: "20px",
    borderRadius: "14px",
    boxShadow: "0 6px 20px rgba(0,0,0,0.05)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "15px",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
  },
  actions: {
    display: "flex",
    gap: 8,
  },
  actionBtn: {
    background: "transparent",
    border: "1px solid #60a5fa",
    color: "#2563eb",
    padding: "6px 10px",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
  },
  deleteBtn: {
    background: "#ef4444",
    border: "none",
    color: "#fff",
    padding: "6px 10px",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 13,
  },
  status: {
    padding: "6px 12px",
    borderRadius: "20px",
    color: "#fff",
    fontSize: "12px",
    fontWeight: "bold",
  },
  info: {
    fontSize: "14px",
    lineHeight: "1.6",
  },
  center: {
    textAlign: "center",
    padding: "50px",
  },
  error: {
    textAlign: "center",
    padding: "50px",
    color: "red",
  },
  addBtn: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(2,6,23,0.4)",
    display: "grid",
    placeItems: "center",
    zIndex: 60,
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 560,
    background: "#fff",
    borderRadius: 12,
    padding: 20,
    boxShadow: "0 8px 30px rgba(2,6,23,0.12)",
  },
  modalHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  closeBtn: {
    background: "transparent",
    border: "none",
    fontSize: 18,
    cursor: "pointer",
  },
  formRow: { marginBottom: 10 },
  label: { display: "block", marginBottom: 6, fontSize: 13, color: "#334155" },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #e6edf6",
  },
  btnPrimary: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
    fontWeight: 600,
  },
  btnSecondary: {
    background: "transparent",
    border: "1px solid #cbd5e1",
    padding: "10px 14px",
    borderRadius: 8,
    cursor: "pointer",
  },
};

export default Tenants;
