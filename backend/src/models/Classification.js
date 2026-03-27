const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true
    },
    probability: {
      type: Number,
      required: true
    }
  },
  { _id: false }
);

const detectionSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true
    },
    score: {
      type: Number,
      required: true
    },
    count: {
      type: Number,
      required: true
    }
  },
  { _id: false }
);

const detectionBoxSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true
    },
    score: {
      type: Number,
      required: true
    },
    x: {
      type: Number,
      required: true
    },
    y: {
      type: Number,
      required: true
    },
    width: {
      type: Number,
      required: true
    },
    height: {
      type: Number,
      required: true
    }
  },
  { _id: false }
);

const classificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    originalName: {
      type: String,
      required: true
    },
    storedName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    imageUrl: {
      type: String,
      required: true
    },
    topPrediction: {
      type: predictionSchema,
      required: true
    },
    predictions: {
      type: [predictionSchema],
      default: []
    },
    detections: {
      type: [detectionSchema],
      default: []
    },
    detectionBoxes: {
      type: [detectionBoxSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Classification", classificationSchema);
