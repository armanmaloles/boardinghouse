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
  const [view, setView] = useState("tenants"); 

  useEffect(() => {
    if (!isSignedIn) navigate("/");
  }, [isSignedIn, navigate]);

  return (
  <div className="dh-root">
    <div className="dh-header">
      <div className="dh-tabs">
        <button
          className={view === "tenants" ? "dh-action active" : "dh-action"}
          onClick={() => setView("tenants")}
        >
          Tenants
        </button>

        <button
          className={view === "payments" ? "dh-action active" : "dh-action"}
          onClick={() => setView("payments")}
        >
          Payments
        </button>
        <button
          className={view === "analytics" ? "dh-action active" : "dh-action"}
          onClick={() => setView("analytics")}
        >
          Analytics
        </button>
      </div>

      <div className="dh-user-bar">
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
