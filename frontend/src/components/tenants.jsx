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
  const [width, setWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1200,
  );

  const [newTenant, setNewTenant] = useState({
    fullName: "",
    contactNumber: "",
    email: "",
    roomNumber: "",
    monthlyRent: "",
    moveInDate: "",
    status: "Pending",
  });
  const [movedOutWarning, setMovedOutWarning] = useState(false);
  const [lockedMovedOut, setLockedMovedOut] = useState(false);
  const [prevStatus, setPrevStatus] = useState(null);
  const [pendingWarning, setPendingWarning] = useState(false);
  const [lockedPending, setLockedPending] = useState(false);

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
    setPrevStatus(null);
    setPendingWarning(false);
    setLockedPending(false);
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
        if (lockedMovedOut && newTenant.status !== "Moved Out") {
          toast.error(
            "Cannot change status of a moved-out tenant back to Active or Pending.",
          );
          setSubmitting(false);
          return;
        }
        // prevent reverting a tenant that was changed Active->Pending
        const stored = typeof window !== "undefined" ? JSON.parse(localStorage.getItem("lockedPending") || "[]") : [];
        if (stored.includes(editingId) && newTenant.status !== "Pending") {
          toast.error("Cannot change status of a tenant that was set to Pending back to Active.");
          setSubmitting(false);
          return;
        }
        await api.put(`/tenants/${editingId}`, {
          ...newTenant,
          monthlyRent: Number(newTenant.monthlyRent),
        });
        // if we changed Active -> Pending, persist lock so it cannot be reverted later
        if (prevStatus === "Active" && newTenant.status === "Pending") {
          try {
            const arr = JSON.parse(localStorage.getItem("lockedPending") || "[]");
            if (!arr.includes(editingId)) {
              arr.push(editingId);
              localStorage.setItem("lockedPending", JSON.stringify(arr));
            }
          } catch (err) {
            console.log(err);
          }
        }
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
          (editMode ? "Failed to update tenant" : "Failed to add tenant"),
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
      moveInDate: tenant.moveInDate ? tenant.moveInDate.split("T")[0] : "",
      status: tenant.status || "Pending",
    });

    setEditingId(tenant._id);
    setEditMode(true);
    setShowModal(true);
    // lock status if tenant already moved out
    const isMovedOut = tenant.status === "Moved Out";
    setLockedMovedOut(isMovedOut);
    setMovedOutWarning(false);
    setPrevStatus(tenant.status);
    setPendingWarning(false);
    // check localStorage to see if this tenant was previously locked after an update
    try {
      const arr = JSON.parse(localStorage.getItem("lockedPending") || "[]");
      setLockedPending(arr.includes(tenant._id));
    } catch (err) {
      console.log(err);
      setLockedPending(false);
    }
  };

  const handleDelete = async (tenantId) => {
    const ok = window.confirm("Are you sure you want to delete this tenant?");
    if (!ok) return;

    try {
      setSubmitting(true);
      const api = await getApi();
      await api.delete(`/tenants/${tenantId}`);

      toast.success("Tenant deleted");
      await fetchTenants();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete tenant");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (loading) return <div style={styles.center}>Loading tenants...</div>;

  if (error) return <div style={styles.error}>{error}</div>;

  return (
    <div style={styles.container}>
      <div style={styles.headerTop}>
        <h2 style={styles.title}>Tenant List</h2>
        <button style={styles.addBtn} onClick={() => setShowModal(true)}>
          + Add Tenant
        </button>
      </div>

      {tenants.length === 0 ? (
        <p>No tenants found.</p>
      ) : (
        <div
          style={{
            ...styles.grid,
            gridTemplateColumns:
              width < 480
                ? "1fr"
                : width < 900
                  ? "repeat(auto-fill, minmax(240px, 1fr))"
                  : "repeat(auto-fill, minmax(320px, 1fr))",
          }}
        >
          {tenants.map((tenant) => (
            <div key={tenant._id} style={styles.card}>
              <div style={styles.cardHeader}>
                <h3 style={styles.name}>{tenant.fullName}</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      ...styles.status,
                      backgroundColor: getStatusColor(tenant.status),
                    }}
                  >
                    {tenant.status}
                  </span>
                  <div style={styles.actions}>
                    <button
                      onClick={() => handleEdit(tenant)}
                      aria-label="Edit tenant"
                      title="Edit"
                      style={styles.iconBtn}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#111827"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(tenant._id)}
                      aria-label="Delete tenant"
                      title="Delete"
                      style={styles.iconBtnDanger}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <div style={styles.info}>
                <p style={styles.infoRow}>
                  <strong>Room:</strong>{" "}
                  <span style={styles.infoVal}>{tenant.roomNumber}</span>
                </p>
                <p style={styles.infoRow}>
                  <strong>Contact:</strong>{" "}
                  <span style={styles.infoVal}>{tenant.contactNumber}</span>
                </p>
                <p style={styles.infoRow}>
                  <strong>Email:</strong>{" "}
                  <span style={styles.infoVal}>{tenant.email || "N/A"}</span>
                </p>
                <p style={styles.infoRow}>
                  <strong>Rent:</strong>{" "}
                  <span style={styles.infoVal}>₱{tenant.monthlyRent}</span>
                </p>
                <p style={styles.infoRow}>
                  <strong>Move In:</strong>{" "}
                  <span style={styles.infoVal}>
                    {new Date(tenant.moveInDate).toLocaleDateString()}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div style={styles.modalOverlay}>
          <div
            style={{
              ...styles.modalCard,
              padding: width < 480 ? 12 : styles.modalCard.padding,
            }}
          >
            <h3>{editMode ? "Edit Tenant" : "Add Tenant"}</h3>

            <form onSubmit={handleAddTenant}>
              {["fullName", "roomNumber", "contactNumber", "email"].map(
                (field) => (
                  <div
                    key={field}
                    style={{
                      ...styles.formRow,
                      flexDirection:
                        width < 480
                          ? "column"
                          : styles.formRow.display === "flex"
                            ? "row"
                            : styles.formRow.flexDirection,
                      alignItems:
                        width < 480 ? "stretch" : styles.formRow.alignItems,
                    }}
                  >
                    <label
                      style={{
                        ...styles.label,
                        width: width < 480 ? "100%" : styles.label.width,
                      }}
                    >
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
                ),
              )}

              <div
                style={{
                  ...styles.formRow,
                  flexDirection:
                    width < 480
                      ? "column"
                      : styles.formRow.display === "flex"
                        ? "row"
                        : styles.formRow.flexDirection,
                  alignItems:
                    width < 480 ? "stretch" : styles.formRow.alignItems,
                }}
              >
                <label
                  style={{
                    ...styles.label,
                    width: width < 480 ? "100%" : styles.label.width,
                  }}
                >
                  Monthly Rent
                </label>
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
                  disabled={editMode || lockedMovedOut}
                />
              </div>
              {!editMode && (
                <div
                  style={{
                    fontSize: 13,
                    color: "#b91c1c",
                    marginTop: 6,
                    marginLeft: width < 480 ? 0 : styles.label.width,
                  }}
                >
                  Note: Monthly Rent cannot be changed after the tenant is
                  added.
                </div>
              )}

              <div
                style={{
                  ...styles.formRow,
                  flexDirection:
                    width < 480
                      ? "column"
                      : styles.formRow.display === "flex"
                        ? "row"
                        : styles.formRow.flexDirection,
                  alignItems:
                    width < 480 ? "stretch" : styles.formRow.alignItems,
                }}
              >
                <label
                  style={{
                    ...styles.label,
                    width: width < 480 ? "100%" : styles.label.width,
                  }}
                >
                  Move In
                </label>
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
                  disabled={editMode || lockedMovedOut}
                />
              </div>
              {!editMode && (
                <div
                  style={{
                    fontSize: 13,
                    color: "#b91c1c",
                    marginTop: 6,
                    marginLeft: width < 480 ? 0 : styles.label.width,
                  }}
                >
                  Note: Move In date cannot be changed after the tenant is
                  added.
                </div>
              )}

              <div
                style={{
                  ...styles.formRow,
                  flexDirection:
                    width < 480
                      ? "column"
                      : styles.formRow.display === "flex"
                        ? "row"
                        : styles.formRow.flexDirection,
                  alignItems:
                    width < 480 ? "stretch" : styles.formRow.alignItems,
                }}
              >
                <label
                  style={{
                    ...styles.label,
                    width: width < 480 ? "100%" : styles.label.width,
                  }}
                >
                  Status
                </label>
                <select
                  style={{ ...styles.input, marginBottom: 0 }}
                  value={newTenant.status}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewTenant({ ...newTenant, status: val });
                    setMovedOutWarning(val === "Moved Out");
                    // show warning only when editing and changing Active -> Pending
                    if (editMode && prevStatus === "Active" && val === "Pending") {
                      setPendingWarning(true);
                    } else {
                      setPendingWarning(false);
                    }
                  }}
                  disabled={lockedMovedOut || lockedPending}
                >
                  <option value="Pending">Pending</option>
                  <option value="Active">Active</option>
                  <option value="Moved Out">Moved Out</option>
                </select>
              </div>

              {movedOutWarning && (
                <div style={{ color: "#b91c1c", marginTop: 6, fontSize: 13 }}>
                  Warning: marking a tenant as "Moved Out" is permanent — they
                  cannot be changed back to "Active" or "Pending".
                </div>
              )}

              {pendingWarning && (
                <div style={{ color: "#b91c1c", marginTop: 6, fontSize: 13 }}>
                  Warning: changing status from "Active" to "Pending" is permanent — once you update, it cannot be changed back to "Active".
                </div>
              )}

              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10, // optional spacing between buttons
                }}
              >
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
  container: { padding: "12px 5px", background: "#f4f6f9" },
  headerTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  title: { margin: 0 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: 12,
  },
  card: {
    background: "#fff",
    padding: 12,
    borderRadius: 10,
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  status: {
    padding: "3px 8px",
    borderRadius: 16,
    color: "#fff",
    fontSize: 11,
  },
  actions: { display: "flex", gap: 6, marginTop: 0 },
  iconBtn: {
    width: 30,
    height: 30,
    display: "inline-grid",
    placeItems: "center",
    borderRadius: 6,
    background: "#f3f4f6",
    border: "none",
    cursor: "pointer",
    padding: 4,
  },
  iconBtnDanger: {
    width: 30,
    height: 30,
    display: "inline-grid",
    placeItems: "center",
    borderRadius: 6,
    background: "#ef4444",
    border: "none",
    cursor: "pointer",
    padding: 4,
  },
  info: { marginTop: 8 },
  infoRow: {
    margin: "6px 0",
    fontSize: 13,
    display: "flex",
    gap: 8,
    alignItems: "center",
  },
  infoVal: { color: "#111827", fontWeight: 500 },
  addBtn: {
    background: "#2563eb",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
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
    width: "90%",
    maxWidth: 520,
    boxShadow: "0 8px 24px rgba(16,24,40,0.1)",
  },
  formRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 10 },
  label: { width: 120, color: "#111827", fontSize: 14, fontWeight: 600 },
  input: {
    flex: 1,
    padding: 8,
    marginBottom: 8,
    borderRadius: 6,
    border: "1px solid #e5e7eb",
  },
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
