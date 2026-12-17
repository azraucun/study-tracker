import mongoose from "mongoose";
import app from "./app.js";
import config from "./config.js";

const startServer = async () => {
  try {
    await mongoose.connect(config.mongodbUri);

    console.log("Connected to MongoDB");

    app.listen(config.port, "0.0.0.0", () => {
      console.log(`Server running on port ${config.port}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
};

startServer();