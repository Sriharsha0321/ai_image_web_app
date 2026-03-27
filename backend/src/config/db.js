const mongoose = require("mongoose");

const defaultLocalMongoUri = "mongodb://127.0.0.1:27017/image-classification-app";

const connectDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI || defaultLocalMongoUri;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("MongoDB connected");
  } catch (error) {
    const fallbackUri = process.env.MONGODB_FALLBACK_URI || defaultLocalMongoUri;

    if (mongoUri === fallbackUri) {
      throw error;
    }

    console.warn(`Primary MongoDB connection failed. Falling back to local MongoDB at ${fallbackUri}.`);
    await mongoose.connect(fallbackUri);
    console.log("MongoDB connected using fallback connection");
  }
};

module.exports = connectDatabase;
