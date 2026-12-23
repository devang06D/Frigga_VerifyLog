import mongoose from "mongoose";
import dns from "node:dns";

function applyOptionalDnsServers() {
  const raw = process.env.CUSTOM_DNS_SERVERS?.trim();
  if (!raw) return;

  const servers = raw
    .split(",")
    .map(entry => entry.trim())
    .filter(Boolean);

  if (servers.length > 0) {
    dns.setServers(servers);
  }
}

export async function connectDB() {
  try {
    applyOptionalDnsServers();

    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing");
    }

    const connection = await mongoose.connect(
      process.env.MONGODB_URI,
      {
        serverSelectionTimeoutMS: 15000
      }
    );

    console.log("MongoDB connected successfully");
    console.log(`Database: ${connection.connection.name}`);

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    if (error.message?.includes("querySrv")) {
      console.error(
        "Tip: Your local DNS refused the SRV lookup. Set CUSTOM_DNS_SERVERS=8.8.8.8,8.8.4.4 in server/.env (or use a standard mongodb:// URI from Atlas)."
      );
    }
    throw error;
  }
}
