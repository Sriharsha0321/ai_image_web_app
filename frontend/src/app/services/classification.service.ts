import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { ClassificationRecord, Detection, DetectionBox, Prediction } from '../models/classification.model';

@Injectable({ providedIn: 'root' })
export class ClassificationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5001/api/classifications';

  classify(file: File, predictions: Prediction[], detections: Detection[], detectionBoxes: DetectionBox[]) {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('predictions', JSON.stringify(predictions));
    formData.append('detections', JSON.stringify(detections));
    formData.append('detectionBoxes', JSON.stringify(detectionBoxes));

    return this.http.post<ClassificationRecord>(this.apiUrl, formData);
  }

  classifyBatch(
    files: File[],
    analysis: Array<{ predictions: Prediction[]; detections: Detection[] }>
  ) {
    const formData = new FormData();

    files.forEach((file) => formData.append('images', file));
    formData.append('analysis', JSON.stringify(analysis));

    return this.http.post<ClassificationRecord[]>(`${this.apiUrl}/batch`, formData);
  }

  getHistory() {
    return this.http.get<ClassificationRecord[]>(this.apiUrl);
  }

  getImageUrl(imageUrl: string) {
    return `http://localhost:5001${imageUrl}`;
  }
}
