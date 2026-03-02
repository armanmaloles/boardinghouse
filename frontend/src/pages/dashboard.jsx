import React from "react";
import Tenants from "../components/tenants";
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

const Dashboard = () => {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isSignedIn) {
      navigate("/");
    }
  }, [isSignedIn, navigate]);

  return (
    <>
      <UserButton />
      <Tenants />
    </>
  );
};

export default Dashboard;
