import { Inngest } from "inngest";
import { connectDB } from "./db.js";
import { User } from "../models/user.model.js"; 

export const inngest = new Inngest({ id: "bording-house" });

const syncUser = inngest.createFunction(
  { id: "sync-user", triggers: { event: "clerk/user.created" } },
  async ({ event }) => {
    await connectDB();

    const { id, email_addresses, first_name, last_name } = event.data;

    const newUser = {
      clerkId: id,
      email: email_addresses[0]?.email_address,
      name: `${first_name || ""} ${last_name || ""}`,
    };

    await User.create(newUser);
  },
);

const updateUserInDB = inngest.createFunction(
  { id: "update-user-in-db", triggers: { event: "clerk/user.updated" } },
  async ({ event }) => {
    await connectDB();  

    const { id, email_addresses, first_name, last_name } = event.data;

    const updatedData = {
      email: email_addresses[0]?.email_address,
      name: `${first_name || ""} ${last_name || ""}`.trim(),
    };

    await User.findOneAndUpdate(
      { clerkId: id },
      { $set: updatedData },
      { returnDocument: "after", runValidators: true }
    );
  },
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db", triggers: { event: "clerk/user.deleted" } },
  async ({ event }) => {
    await connectDB();
    const { id } = event.data;
    await User.deleteOne({ clerkId: id });
  },
);

export const functions = [syncUser, updateUserInDB, deleteUserFromDB];
