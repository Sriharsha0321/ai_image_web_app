const path = require("path");

const Classification = require("../models/Classification");

const normalizePredictions = (rawPredictions) => {
  if (!rawPredictions) {
    throw new Error("Prediction data is required");
  }

  let predictions;
  try {
    predictions = typeof rawPredictions === "string" ? JSON.parse(rawPredictions) : rawPredictions;
  } catch (_error) {
    throw new Error("Prediction data must be valid JSON");
  }

  if (!Array.isArray(predictions) || !predictions.length) {
    throw new Error("At least one prediction is required");
  }

  const normalizedPredictions = predictions
    .map((prediction) => ({
      label: String(prediction.label || "").trim(),
      probability: Number(prediction.probability)
    }))
    .filter((prediction) => prediction.label && Number.isFinite(prediction.probability));

  if (!normalizedPredictions.length) {
    throw new Error("Prediction data is invalid");
  }

  return normalizedPredictions;
};

const normalizeDetections = (rawDetections) => {
  if (!rawDetections) {
    return [];
  }

  let detections;
  try {
    detections = typeof rawDetections === "string" ? JSON.parse(rawDetections) : rawDetections;
  } catch (_error) {
    throw new Error("Detection data must be valid JSON");
  }

  if (!Array.isArray(detections)) {
    return [];
  }

  return detections
    .map((detection) => ({
      label: String(detection.label || "").trim(),
      score: Number(detection.score),
      count: Number(detection.count)
    }))
    .filter(
      (detection) =>
        detection.label &&
        Number.isFinite(detection.score) &&
        Number.isFinite(detection.count) &&
        detection.count > 0
    );
};

const normalizeDetectionBoxes = (rawDetectionBoxes) => {
  if (!rawDetectionBoxes) {
    return [];
  }

  let detectionBoxes;
  try {
    detectionBoxes =
      typeof rawDetectionBoxes === "string" ? JSON.parse(rawDetectionBoxes) : rawDetectionBoxes;
  } catch (_error) {
    throw new Error("Detection box data must be valid JSON");
  }

  if (!Array.isArray(detectionBoxes)) {
    return [];
  }

  return detectionBoxes
    .map((box) => ({
      label: String(box.label || "").trim(),
      score: Number(box.score),
      x: Number(box.x),
      y: Number(box.y),
      width: Number(box.width),
      height: Number(box.height)
    }))
    .filter(
      (box) =>
        box.label &&
        Number.isFinite(box.score) &&
        Number.isFinite(box.x) &&
        Number.isFinite(box.y) &&
        Number.isFinite(box.width) &&
        Number.isFinite(box.height) &&
        box.width > 0 &&
        box.height > 0
    );
};

const buildClassificationPayload = (file, userId, predictions, detections, detectionBoxes) => ({
  user: userId || null,
  originalName: file.originalname,
  storedName: file.filename,
  mimeType: file.mimetype,
  imageUrl: `/uploads/${path.basename(file.path)}`,
  topPrediction: predictions[0],
  predictions,
  detections,
  detectionBoxes
});

const createClassification = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }

    const normalizedPredictions = normalizePredictions(req.body.predictions);
    const normalizedDetections = normalizeDetections(req.body.detections);
    const normalizedDetectionBoxes = normalizeDetectionBoxes(req.body.detectionBoxes);

    const classification = await Classification.create(
      buildClassificationPayload(
        req.file,
        req.user?._id,
        normalizedPredictions,
        normalizedDetections,
        normalizedDetectionBoxes
      )
    );

    res.status(201).json(classification);
  } catch (error) {
    if (error instanceof Error && !error.statusCode) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

const createClassificationBatch = async (req, res, next) => {
  try {
    const files = req.files || [];
    if (!Array.isArray(files) || !files.length) {
      return res.status(400).json({ message: "At least one image file is required" });
    }

    let analysisItems;
    try {
      analysisItems = JSON.parse(req.body.analysis || "[]");
    } catch (_error) {
      return res.status(400).json({ message: "Analysis data must be valid JSON" });
    }

    if (!Array.isArray(analysisItems) || analysisItems.length !== files.length) {
      return res.status(400).json({ message: "Analysis data must match the uploaded images count" });
    }

    const payloads = files.map((file, index) => {
      const analysis = analysisItems[index] || {};
      const predictions = normalizePredictions(analysis.predictions);
      const detections = normalizeDetections(analysis.detections);
      const detectionBoxes = normalizeDetectionBoxes(analysis.detectionBoxes);
      return buildClassificationPayload(file, req.user?._id, predictions, detections, detectionBoxes);
    });

    const createdRecords = await Classification.insertMany(payloads, { ordered: true });
    res.status(201).json(createdRecords);
  } catch (error) {
    if (error instanceof Error && !error.statusCode) {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const query = req.user ? { user: req.user._id } : { user: null };
    const history = await Classification.find(query).sort({ createdAt: -1 }).limit(20);
    res.json(history);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createClassification,
  createClassificationBatch,
  getHistory
};
