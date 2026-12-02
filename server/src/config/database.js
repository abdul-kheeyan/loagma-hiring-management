// Owns the MongoDB connection lifecycle.
import mongoose from "mongoose";
import { environment } from "./environment.js";

/** Connects Mongoose before Express starts listening. */
export async function connectDatabase() {
  await mongoose.connect(environment.mongoUri);
  console.log("Connected to MongoDB");
}
