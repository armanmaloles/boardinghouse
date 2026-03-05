import React, { useEffect, useState, useContext } from "react";
import Tenants from "../components/tenants";
import { useNavigate } from "react-router";
import { UserButton, useAuth } from "@clerk/clerk-react";
import Payments from "../components/payments";
import Analytics from "../components/analytics";
import "./dashboard.css";
import ThemeContext from "../theme";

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
      <div style={{ display: "flex", gap: 4 }}>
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
        <button
          className={view === "analytics" ? "dh-action active" : "dh-action"}
          onClick={() => setView("analytics")}
          style={view === "analytics" ? styles.activeBtn : styles.btn}
        >
          Analytics
        </button>
      </div>

      {/* RIGHT SIDE */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ThemeToggle />
        <div className="dh-user" aria-label="user-menu">
          <UserButton />
        </div>
      </div>
    </div>

    {view === "tenants" && <Tenants />}
    {view === "payments" && <Payments />}
    {view === "analytics" && <Analytics />}
  </div>
);
};

const styles = {
  btn: {
    padding: "8px 12px",
    border: "1px solid var(--border)",
    borderRadius: 8,
    background: "var(--card)",
    cursor: "pointer",
  },
  activeBtn: {
    padding: "8px 12px",
    border: "1px solid var(--primary)",
    borderRadius: 8,
    background: "var(--primary)",
    color: "var(--on-primary)",
    cursor: "pointer",
  },
};

const ThemeToggle = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title={theme === "dark" ? "Switch to light" : "Switch to dark"}
      style={{ padding: 8, borderRadius: 8, border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" }}
    >
      {theme === "dark" ? "🌞" : "🌙"}
    </button>
  );
};

export default Dashboard;
