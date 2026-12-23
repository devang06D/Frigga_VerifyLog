import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Establish database connection
    await connectDB();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`VerifyLog server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api/health`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();