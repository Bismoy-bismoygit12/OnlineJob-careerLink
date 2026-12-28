const mongoose = require("mongoose");

const connectDB = async () => {
  // MONGO_URL is the name Railway's MongoDB service uses.
  const uri = process.env.MONGODB_URI || process.env.MONGO_URL || "mongodb://localhost:27017";
  await mongoose.connect(uri, {
    dbName: process.env.DB_NAME || "Careerlink",
    serverSelectionTimeoutMS: 15000,
  });
  console.log("MongoDB Connected");
};

module.exports = connectDB;
