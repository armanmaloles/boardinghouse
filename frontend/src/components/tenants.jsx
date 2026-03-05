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
  const [deleteCandidate, setDeleteCandidate] = useState(null);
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

  const handleDelete = (tenant) => {
    setDeleteCandidate(tenant);
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;
    try {
      setSubmitting(true);
      const api = await getApi();
      await api.delete(`/tenants/${deleteCandidate._id}`);

      toast.success("Tenant deleted");
      setDeleteCandidate(null);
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

  if (loading) return <div style={{ textAlign: "center", padding: 50 }}>Loading tenants...</div>;

  if (error) return <div style={{ color: "red", textAlign: "center", padding: 50 }}>{error}</div>;

  return (
    <div style={{ padding: "12px 5px", background: "var(--surface)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <h2 style={{ margin: 0 }}>Tenant List</h2>
        <button
          style={{ background: "var(--primary)", color: "var(--on-primary)", border: "none", padding: "6px 10px" }}
          onClick={() => setShowModal(true)}
        >
          + Add Tenant
        </button>
      </div>

      {tenants.length === 0 ? (
        <p>No tenants found.</p>
      ) : (
        <div
          style={{
            display: "grid",
            gap: 12,
            gridTemplateColumns:
              width < 480
                ? "1fr"
                : width < 900
                  ? "repeat(auto-fill, minmax(240px, 1fr))"
                  : "repeat(auto-fill, minmax(320px, 1fr))",
          }}
        >
          {tenants.map((tenant) => (
            <div key={tenant._id} style={{ background: "var(--card)", padding: 12, borderRadius: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>{tenant.fullName}</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      padding: "3px 8px",
                      borderRadius: 16,
                      color: "#fff",
                      fontSize: 11,
                      backgroundColor: getStatusColor(tenant.status),
                    }}
                  >
                    {tenant.status}
                  </span>
                  <div style={{ display: "flex", gap: 6, marginTop: 0 }}>
                    <button
                      onClick={() => handleEdit(tenant)}
                      aria-label="Edit tenant"
                      title="Edit"
                      style={{
                        width: 30,
                        height: 30,
                        display: "inline-grid",
                        placeItems: "center",
                        borderRadius: 6,
                        background: "var(--unpaid-bg)",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                      }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        style={{ stroke: 'var(--text)' }}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(tenant)}
                      aria-label="Delete tenant"
                      title="Delete"
                      style={{
                        width: 30,
                        height: 30,
                        display: "inline-grid",
                        placeItems: "center",
                        borderRadius: 6,
                        background: "var(--danger)",
                        border: "none",
                        cursor: "pointer",
                        padding: 4,
                      }}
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

              <div style={{ marginTop: 8 }}>
                <p style={{ margin: "6px 0", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                  <strong>Room:</strong>{" "}
                  <span style={{ color: "var(--text)", fontWeight: 500 }}>{tenant.roomNumber}</span>
                </p>
                <p style={{ margin: "6px 0", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                  <strong>Contact:</strong>{" "}
                  <span style={{ color: "var(--text)", fontWeight: 500 }}>{tenant.contactNumber}</span>
                </p>
                <p style={{ margin: "6px 0", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                  <strong>Email:</strong>{" "}
                  <span style={{ color: "var(--text)", fontWeight: 500 }}>{tenant.email || "N/A"}</span>
                </p>
                <p style={{ margin: "6px 0", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                  <strong>Rent:</strong>{" "}
                  <span style={{ color: "var(--text)", fontWeight: 500 }}>₱{tenant.monthlyRent}</span>
                </p>
                <p style={{ margin: "6px 0", fontSize: 13, display: "flex", gap: 8, alignItems: "center" }}>
                  <strong>Move In:</strong>{" "}
                  <span style={{ color: "var(--text)", fontWeight: 500 }}>
                    {new Date(tenant.moveInDate).toLocaleDateString()}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", display: "grid", placeItems: "center" }}>
          <div
            style={{
              background: "var(--card)",
              padding: width < 480 ? 12 : 20,
              borderRadius: 12,
              width: "90%",
              maxWidth: 520,
              boxShadow: "0 8px 24px rgba(16,24,40,0.1)",
            }}
          >
            <h3>{editMode ? "Edit Tenant" : "Add Tenant"}</h3>

            <form onSubmit={handleAddTenant}>
              {["fullName", "roomNumber", "contactNumber", "email"].map(
                (field) => (
                  <div
                    key={field}
                    style={{
                      display: "flex",
                      gap: 12,
                      marginBottom: 10,
                      flexDirection: width < 480 ? "column" : "row",
                      alignItems: width < 480 ? "stretch" : "center",
                    }}
                  >
                    <label
                      style={{
                        width: width < 480 ? "100%" : 120,
                        color: "var(--text)",
                        fontSize: 14,
                        fontWeight: 600,
                      }}
                    >
                      {formatLabel(field)}
                    </label>
                    <input
                      style={{ flex: 1, padding: 8, marginBottom: 0, borderRadius: 6, border: "1px solid var(--border)", background: "var(--card)" }}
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

              <div style={{ display: "flex", gap: 12, marginBottom: 10, flexDirection: width < 480 ? "column" : "row", alignItems: width < 480 ? "stretch" : "center" }}>
                <label style={{ width: width < 480 ? "100%" : 120, color: "var(--text)", fontSize: 14, fontWeight: 600 }}>Monthly Rent</label>
                <input type="number" style={{ flex: 1, padding: 8, marginBottom: 0, borderRadius: 6, border: "1px solid var(--border)", background: "var(--card)" }} value={newTenant.monthlyRent} onChange={(e) => setNewTenant({ ...newTenant, monthlyRent: e.target.value })} required disabled={editMode || lockedMovedOut} />
              </div>
              {!editMode && (
                <div style={{ fontSize: 13, color: "#b91c1c", marginTop: 6, marginLeft: width < 480 ? 0 : 120 }}>
                  Note: Monthly Rent cannot be changed after the tenant is
                  added.
                </div>
              )}

              <div style={{ display: "flex", gap: 12, marginBottom: 10, flexDirection: width < 480 ? "column" : "row", alignItems: width < 480 ? "stretch" : "center" }}>
                <label style={{ width: width < 480 ? "100%" : 120, color: "var(--text)", fontSize: 14, fontWeight: 600 }}>Move In</label>
                <input type="date" style={{ flex: 1, padding: 8, marginBottom: 0, borderRadius: 6, border: "1px solid var(--border)", background: "var(--card)" }} value={newTenant.moveInDate} onChange={(e) => setNewTenant({ ...newTenant, moveInDate: e.target.value })} required disabled={editMode || lockedMovedOut} />
              </div>
              {!editMode && (
                <div style={{ fontSize: 13, color: "#b91c1c", marginTop: 6, marginLeft: width < 480 ? 0 : 120 }}>
                  Note: Move In date cannot be changed after the tenant is
                  added.
                </div>
              )}

              <div style={{ display: "flex", gap: 12, marginBottom: 10, flexDirection: width < 480 ? "column" : "row", alignItems: width < 480 ? "stretch" : "center" }}>
                <label style={{ width: width < 480 ? "100%" : 120, color: "var(--text)", fontSize: 14, fontWeight: 600 }}>Status</label>
                <select style={{ flex: 1, padding: 8, marginBottom: 0, borderRadius: 6, border: "1px solid var(--border)", background: "var(--card)" }}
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
                <div style={{ color: "var(--danger)", marginTop: 6, fontSize: 13 }}>
                  Warning: marking a tenant as "Moved Out" is permanent — they
                  cannot be changed back to "Active" or "Pending".
                </div>
              )}

              {pendingWarning && (
                <div style={{ color: "var(--danger)", marginTop: 6, fontSize: 13 }}>
                  Warning: changing status from "Active" to "Pending" is permanent — once you update, it cannot be changed back to "Active".
                </div>
              )}

                <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="submit" style={{ background: "var(--primary)", color: "var(--on-primary)", border: "none", padding: 8, marginRight: 8 }}>
                  {editMode ? "Update" : "Add"}
                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  style={{
                    padding: 8,
                    background: "transparent",
                    border: "1px solid var(--border)",
                    color: "var(--text)",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteCandidate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", display: "grid", placeItems: "center" }}>
          <div style={{ background: "var(--card)", padding: 20, borderRadius: 12, width: "90%", maxWidth: 520, boxShadow: "0 8px 24px rgba(16,24,40,0.1)" }}>
            <h3>Confirm Delete</h3>
            <p style={{ marginTop: 8 }}>
              Deleting tenant "{deleteCandidate.fullName}" will permanently remove their tenant record. This action cannot be undone. Are you sure you want to continue?
            </p>

            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                disabled={submitting}
                style={{
                  padding: 8,
                  background: "transparent",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                style={{ background: "var(--danger)", color: "#fff", border: "none", padding: 8 }}
                disabled={submitting}
              >
                {submitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const getStatusColor = (status) => {
  if (status === "Active") return "var(--success)";
  if (status === "Moved Out") return "var(--danger)";
  return "var(--muted)";
};

const formatLabel = (field) => {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/Full Name/, "Full Name");
};

  

export default Tenants;
