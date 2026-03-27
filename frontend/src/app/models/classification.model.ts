export interface Prediction {
  label: string;
  probability: number;
}

export interface Detection {
  label: string;
  score: number;
  count: number;
}

export interface DetectionBox {
  label: string;
  score: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ClassificationRecord {
  _id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  imageUrl: string;
  topPrediction: Prediction;
  predictions: Prediction[];
  detections: Detection[];
  detectionBoxes: DetectionBox[];
  createdAt: string;
  updatedAt: string;
}
