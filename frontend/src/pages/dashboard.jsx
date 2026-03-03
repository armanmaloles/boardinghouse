import React, { useEffect, useState } from "react";
import Tenants from "../components/tenants";
import { useNavigate } from "react-router";
import { UserButton, useAuth } from "@clerk/clerk-react";
import Payments from "../components/payments";
import "./dashboard.css";

const Dashboard = () => {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState("tenants"); // "tenants" | "payments"

  useEffect(() => {
    if (!isSignedIn) navigate("/");
  }, [isSignedIn, navigate]);

  return (
  <div className="dh-root" style={{ padding: 20 }}>
    <div
      className="dh-header"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
      }}
    >
      {/* LEFT SIDE */}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          className={view === "tenants" ? "dh-action active" : "dh-action"}
          onClick={() => setView("tenants")}
          style={view === "tenants" ? styles.activeBtn : styles.btn}
        >
          Tenants
        </button>

        <button
          className={view === "payments" ? "dh-action active" : "dh-action"}
          onClick={() => setView("payments")}
          style={view === "payments" ? styles.activeBtn : styles.btn}
        >
          Payments
        </button>
      </div>

      {/* RIGHT SIDE */}
      <div className="dh-user" aria-label="user-menu">
        <UserButton />
      </div>
    </div>

    {view === "tenants" && <Tenants />}
    {view === "payments" && <Payments />}
  </div>
);
};

const styles = {
  btn: {
    padding: "8px 12px",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    background: "#fff",
    cursor: "pointer",
  },
  activeBtn: {
    padding: "8px 12px",
    border: "1px solid #2563eb",
    borderRadius: 8,
    background: "#2563eb",
    color: "#fff",
    cursor: "pointer",
  },
};

export default Dashboard;
