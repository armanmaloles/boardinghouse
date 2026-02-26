import React from "react";
import Tenants from "../components/tenants";
import { SignedIn, UserButton } from '@clerk/clerk-react';  

const Dashboard = () => {
  return (
    <>
      <SignedIn>
        <UserButton />
      </SignedIn>
      <Tenants />
    </>
  );
};

export default Dashboard;
