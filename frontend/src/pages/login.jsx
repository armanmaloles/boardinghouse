import { useEffect } from "react";
import { useNavigate } from "react-router";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
  useAuth,
} from "@clerk/clerk-react";
import "./landing.css";

function Login() {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSignedIn) {
      navigate("/dashboard");
    }
  }, [isSignedIn, navigate]);

  return (
    <div className="landing-container">
      <nav className="navbar">
        <h2 className="logo">🏠 Boarding House Management System</h2>

        <div>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="btn-outline">Sign In</button>
            </SignInButton>

            <SignUpButton mode="modal">
              <button className="btn-primary">Sign Up</button>
            </SignUpButton>
          </SignedOut>

          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <h1>Manage Your Boarding House Easily</h1>
          <p>
            Track tenants, generate monthly bills, monitor payments,
            and manage rooms — all in one system.
          </p>

          <SignedOut>
            <SignUpButton mode="modal">
              <button className="btn-hero">Get Started</button>
            </SignUpButton>
          </SignedOut>

          <SignedIn>
            <button
              className="btn-hero"
              onClick={() => navigate("/dashboard")}
            >
              Go to Dashboard
            </button>
          </SignedIn>
        </div>
      </section>

      <section className="features">
        <div className="feature-card">
          <h3>📋 Tenant Management</h3>
          <p>Keep records of active and inactive tenants.</p>
        </div>

        <div className="feature-card">
          <h3>💵 Billing System</h3>
          <p>Generate and track monthly payments easily.</p>
        </div>

        <div className="feature-card">
          <h3>📊 Reports</h3>
          <p>View yearly income and payment summaries.</p>
        </div>
      </section>

      <footer className="footer">
        © {new Date().getFullYear()} Boarding House Production. All rights reserved.
      </footer>
    </div>
  );
}

export default Login;