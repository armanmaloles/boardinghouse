import express from "express";
import { connectDB } from "./config/db.js";
import tenantRoutes from "./routes/tenant.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import dotenv from "dotenv";
dotenv.config();
import cors from "cors";  
import { clerkMiddleware } from '@clerk/express'
import { serve } from "inngest/express";
import { inngest, functions } from "./config/inngest.js";

const app = express();
app.use(cors());
app.use(clerkMiddleware())

const PORT = process.env.PORT || 5000;

app.use(express.json()); 
app.get("/", (_req, res) => {
  res.send("Backend is up and running");
});

app.use("/api/tenants", tenantRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/inngest", serve({ client: inngest, functions }));

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log("Server started on PORT:", PORT);
  });
});