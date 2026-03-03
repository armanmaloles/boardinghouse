import React, { useEffect, useState } from "react";
import Tenants from "../components/tenants";
import { useNavigate } from "react-router";
import { UserButton, useAuth } from "@clerk/clerk-react";
import Payments from "../components/payments";

const Dashboard = () => {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState("tenants"); // "tenants" | "payments"

  useEffect(() => {
    if (!isSignedIn) navigate("/");
  }, [isSignedIn, navigate]);

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <UserButton />

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={() => setView("tenants")}
            style={view === "tenants" ? styles.activeBtn : styles.btn}
          >
            Tenants
          </button>
          <button
            onClick={() => setView("payments")}
            style={view === "payments" ? styles.activeBtn : styles.btn}
          >
            Payments
          </button>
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
