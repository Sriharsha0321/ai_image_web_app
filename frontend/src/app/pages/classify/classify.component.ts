import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as mobilenet from '@tensorflow-models/mobilenet';
import '@tensorflow/tfjs';
import { firstValueFrom } from 'rxjs';

import { ClassificationRecord, Detection, DetectionBox, Prediction } from '../../models/classification.model';
import { ClassificationService } from '../../services/classification.service';

type QueueStatus = 'pending' | 'analyzing' | 'saving' | 'done' | 'error';

interface PreviewItem {
  name: string;
  url: string;
  status: QueueStatus;
  progress: number;
  message: string;
}

interface AnimalHint {
  name: string;
  probability: number;
}

@Component({
  selector: 'app-classify',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './classify.component.html',
  styleUrl: './classify.component.css'
})
export class ClassifyComponent {
  private readonly classificationService = inject(ClassificationService);
  private modelPromise: Promise<mobilenet.MobileNet> | null = null;
  private detectorPromise: Promise<cocoSsd.ObjectDetection> | null = null;
  private readonly minPredictionConfidence = 0.2;
  private readonly minDetectionConfidence = 0.45;

  protected dragActive = false;
  protected loading = false;
  protected modelReady = false;
  protected errorMessage = '';
  protected selectedFileName = '';
  protected previewUrl = '';
  protected previewItems: PreviewItem[] = [];
  protected latestRecord: ClassificationRecord | null = null;
  protected batchResults: ClassificationRecord[] = [];
  protected aiSummary = '';
  protected confidenceBand = '';
  protected detectionSummary = '';
  protected imageInsight = '';
  protected detailPoints: string[] = [];
  protected detectedItems: Detection[] = [];
  protected primaryFinding = '';
  protected rankedPredictions: Prediction[] = [];
  protected visibleDetectionBoxes: DetectionBox[] = [];
  protected totalDetectedObjects = 0;

  private readonly animalKeywords: Array<{ keywords: string[]; name: string }> = [
    { keywords: ['wood rabbit', 'hare', 'rabbit'], name: 'rabbit' },
    { keywords: ['rat', 'mouse'], name: 'rat or mouse' },
    { keywords: ['hamster'], name: 'hamster' },
    { keywords: ['guinea pig'], name: 'guinea pig' },
    { keywords: ['squirrel'], name: 'squirrel' },
    { keywords: ['cat', 'kitten', 'tabby'], name: 'cat' },
    { keywords: ['dog', 'puppy'], name: 'dog' },
    { keywords: ['horse'], name: 'horse' },
    { keywords: ['zebra'], name: 'zebra' },
    { keywords: ['frog', 'toad'], name: 'frog or toad' },
    { keywords: ['beetle', 'insect'], name: 'insect' }
  ];

  constructor() {
    this.preloadModel();
  }

  protected onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragActive = true;
  }

  protected onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.dragActive = false;
  }

  protected onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragActive = false;

    const files = Array.from(event.dataTransfer?.files || []).filter((file) => file.type.startsWith('image/'));
    if (files.length) {
      this.preparePreviews(files);
      void this.submitBatch(files);
    }
  }

  protected onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []).filter((file) => file.type.startsWith('image/'));
    if (!files.length) {
      return;
    }

    this.preparePreviews(files);
    void this.submitBatch(files);
    input.value = '';
  }

  protected confidenceLabel(probability: number) {
    return `${(probability * 100).toFixed(2)}%`;
  }

  protected statusLabel(status: QueueStatus) {
    switch (status) {
      case 'analyzing':
        return 'Analyzing';
      case 'saving':
        return 'Saving';
      case 'done':
        return 'Completed';
      case 'error':
        return 'Failed';
      default:
        return 'Waiting';
    }
  }

  protected selectResult(record: ClassificationRecord) {
    this.applyResult(record);
    const matchingPreview = this.previewItems.find((item) => item.name === record.originalName);
    if (matchingPreview) {
      this.previewUrl = matchingPreview.url;
    }
  }

  private preparePreviews(files: File[]) {
    this.errorMessage = '';
    this.selectedFileName = files.length === 1 ? files[0].name : `${files.length} images selected`;
    this.previewItems = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
      status: 'pending',
      progress: 0,
      message: 'Waiting in queue'
    }));
    this.previewUrl = this.previewItems[0]?.url || '';
  }

  private async submitBatch(files: File[]) {
    this.loading = true;
    this.errorMessage = '';
    this.batchResults = [];
    this.latestRecord = null;

    try {
      for (const [index, file] of files.entries()) {
        this.updatePreviewItem(index, {
          status: 'analyzing',
          progress: 15,
          message: 'Loading image'
        });

        const imageElement = await this.loadImageElement(file);
        this.updatePreviewItem(index, {
          progress: 40,
          message: 'Classifying image'
        });

        const predictions = await this.classifyInBrowser(imageElement);
        this.updatePreviewItem(index, {
          progress: 72,
          message: 'Finding objects in image'
        });

        const { detections, detectionBoxes } = await this.detectObjects(imageElement);
        this.updatePreviewItem(index, {
          status: 'saving',
          progress: 90,
          message: 'Saving result'
        });

        const record = await firstValueFrom(
          this.classificationService.classify(file, predictions, detections, detectionBoxes)
        );
        if (!record) {
          throw new Error('Unable to save one of the image results.');
        }

        this.batchResults = [...this.batchResults, record];
        this.updatePreviewItem(index, {
          status: 'done',
          progress: 100,
          message: 'Completed'
        });

        if (index === 0) {
          this.applyResult(record);
        }
      }
    } catch (error) {
      const activeIndex = this.previewItems.findIndex((item) => item.status === 'analyzing' || item.status === 'saving');
      if (activeIndex >= 0) {
        this.updatePreviewItem(activeIndex, {
          status: 'error',
          progress: 100,
          message: 'Processing failed'
        });
      }
      this.errorMessage = error instanceof Error ? error.message : 'Unable to classify the selected image.';
    } finally {
      this.loading = false;
    }
  }

  private applyResult(record: ClassificationRecord) {
    this.latestRecord = record;
    this.primaryFinding = this.buildPrimaryFinding(record);
    this.aiSummary = this.buildSummary(record);
    this.confidenceBand = this.bandFor(record.topPrediction.probability);
    this.detectionSummary = this.buildDetectionSummary(record.detections);
    this.imageInsight = this.buildImageInsight(record);
    this.detailPoints = this.buildDetailPoints(record);
    this.detectedItems = [...record.detections].sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }

      return right.score - left.score;
    });
    this.rankedPredictions = [...record.predictions].sort((left, right) => right.probability - left.probability);
    this.visibleDetectionBoxes = record.detectionBoxes || [];
    this.totalDetectedObjects = record.detections.reduce((sum, detection) => sum + detection.count, 0);
  }

  private preloadModel() {
    this.getModel()
      .then(() => this.getDetector())
      .then(() => {
        this.modelReady = true;
      })
      .catch(() => {
        this.errorMessage = 'Unable to load the AI models.';
      });
  }

  private getModel() {
    if (!this.modelPromise) {
      this.modelPromise = mobilenet.load({ version: 2, alpha: 1 });
    }

    return this.modelPromise;
  }

  private getDetector() {
    if (!this.detectorPromise) {
      this.detectorPromise = cocoSsd.load();
    }

    return this.detectorPromise;
  }

  private async classifyInBrowser(imageElement: HTMLImageElement): Promise<Prediction[]> {
    const model = await this.getModel();
    const results = await model.classify(imageElement, 8);

    const normalized = results
      .map((result) => ({
        label: result.className,
        probability: Number(result.probability.toFixed(4))
      }))
      .filter((result) => result.probability >= this.minPredictionConfidence)
      .sort((left, right) => right.probability - left.probability);

    if (normalized.length) {
      return normalized;
    }

    return results
      .map((result) => ({
        label: result.className,
        probability: Number(result.probability.toFixed(4))
      }))
      .sort((left, right) => right.probability - left.probability)
      .slice(0, 3);
  }

  private async detectObjects(
    imageElement: HTMLImageElement
  ): Promise<{ detections: Detection[]; detectionBoxes: DetectionBox[] }> {
    const detector = await this.getDetector();
    const detections = await detector.detect(imageElement);
    const groupedDetections = new Map<string, { count: number; score: number }>();
    const detectionBoxes: DetectionBox[] = [];

    for (const detection of detections) {
      if (detection.score < this.minDetectionConfidence) {
        continue;
      }

      const existing = groupedDetections.get(detection.class) || { count: 0, score: 0 };
      groupedDetections.set(detection.class, {
        count: existing.count + 1,
        score: Math.max(existing.score, detection.score)
      });

      const [x, y, width, height] = detection.bbox;
      detectionBoxes.push({
        label: detection.class,
        score: Number(detection.score.toFixed(4)),
        x: Number((x / imageElement.naturalWidth).toFixed(4)),
        y: Number((y / imageElement.naturalHeight).toFixed(4)),
        width: Number((width / imageElement.naturalWidth).toFixed(4)),
        height: Number((height / imageElement.naturalHeight).toFixed(4))
      });
    }

    const summarizedDetections = Array.from(groupedDetections.entries())
      .map(([label, value]) => ({
        label,
        count: value.count,
        score: Number(value.score.toFixed(4))
      }))
      .sort((left, right) => {
        if (right.count !== left.count) {
          return right.count - left.count;
        }

        return right.score - left.score;
      });

    return {
      detections: summarizedDetections,
      detectionBoxes: detectionBoxes.sort((left, right) => right.score - left.score)
    };
  }

  private bandFor(probability: number) {
    if (probability >= 0.75) {
      return 'High confidence';
    }

    if (probability >= 0.5) {
      return 'Moderate confidence';
    }

    return 'Low confidence';
  }

  private buildSummary(record: ClassificationRecord) {
    if (record.detections.length) {
      return `The image analysis found ${record.detections.length} distinct detected item type(s): ${this.buildDetectionSummary(record.detections)}. Results are ordered by strongest evidence first.`;
    }

    const animalHints = this.extractAnimalHints(record.predictions);
    const alternatives = record.predictions.slice(1, 3).map((prediction) => prediction.label).join(', ');
    const confidence = this.bandFor(record.topPrediction.probability);

    if (animalHints.length) {
      const leadingHint = `${animalHints[0].name} (${this.confidenceLabel(animalHints[0].probability)})`;
      if (alternatives) {
        return `No separate objects were confidently detected. The image most likely contains ${leadingHint}. Other possible matches: ${alternatives}.`;
      }

      return `No separate objects were confidently detected. The image most likely contains ${leadingHint}.`;
    }

    if (!alternatives) {
      return `${record.topPrediction.label} is the strongest match with ${confidence.toLowerCase()}.`;
    }

    return `${record.topPrediction.label} is the strongest match with ${confidence.toLowerCase()}. Alternate possibilities: ${alternatives}.`;
  }

  private buildPrimaryFinding(record: ClassificationRecord) {
    if (record.detections.length) {
      return record.detections.map((detection) => `${detection.label} x${detection.count}`).join(', ');
    }

    const animalHints = this.extractAnimalHints(record.predictions);
    if (animalHints.length) {
      return animalHints.map((hint) => hint.name).join(', ');
    }

    return record.topPrediction.label;
  }

  private buildDetectionSummary(detections: Detection[]) {
    if (!detections.length) {
      return 'No distinct objects were detected in this image.';
    }

    return detections.map((detection) => `${detection.label} x${detection.count}`).join(', ');
  }

  private buildImageInsight(record: ClassificationRecord) {
    if (record.detections.length) {
      const names = record.detections.map((detection) => {
        if (detection.count > 1) {
          return `${detection.count} ${detection.label}s`;
        }

        return `1 ${detection.label}`;
      });

      if (names.length === 1) {
        return `This image appears to contain ${names[0]}.`;
      }

      if (names.length === 2) {
        return `This image appears to contain ${names[0]} and ${names[1]}.`;
      }

      const last = names[names.length - 1];
      const leading = names.slice(0, -1).join(', ');
      return `This image appears to contain ${leading}, and ${last}.`;
    }

    const animalHints = this.extractAnimalHints(record.predictions);
    if (animalHints.length) {
      if (animalHints.length === 1) {
        return `This image most likely contains a ${animalHints[0].name}.`;
      }

      return `This image may contain ${animalHints.map((hint) => hint.name).join(', ')}.`;
    }

    return `This image is most likely related to ${record.topPrediction.label}.`;
  }

  private buildDetailPoints(record: ClassificationRecord) {
    const points: string[] = [];

    if (record.detections.length) {
      for (const detection of [...record.detections].sort((left, right) => {
        if (right.count !== left.count) {
          return right.count - left.count;
        }

        return right.score - left.score;
      })) {
        const noun = detection.count > 1 ? `${detection.label}s` : detection.label;
        points.push(
          `Detected ${detection.count} ${noun} with ${this.confidenceLabel(detection.score)} confidence.`
        );
      }
    } else {
      points.push('No separate objects were confidently detected, so the result is based on whole-image classification.');
    }

    const alternatePredictions = [...record.predictions]
      .sort((left, right) => right.probability - left.probability)
      .slice(0, 5)
      .map(
      (prediction) => `${prediction.label} (${this.confidenceLabel(prediction.probability)})`
      );

    if (alternatePredictions.length) {
      points.push(`Top image-level matches: ${alternatePredictions.join(', ')}.`);
    }

    const animalHints = this.extractAnimalHints(record.predictions);
    if (animalHints.length) {
      points.push(
        `Possible small-animal matches from classification labels: ${animalHints
          .map((hint) => `${hint.name} (${this.confidenceLabel(hint.probability)})`)
          .join(', ')}.`
      );
    }

    points.push(`Overall primary interpretation: ${record.topPrediction.label} with ${this.confidenceLabel(record.topPrediction.probability)} confidence.`);

    return points;
  }

  private extractAnimalHints(predictions: Prediction[]): AnimalHint[] {
    const hints = new Map<string, number>();

    for (const prediction of predictions) {
      const normalizedLabel = prediction.label.toLowerCase();

      for (const animal of this.animalKeywords) {
        if (animal.keywords.some((keyword) => normalizedLabel.includes(keyword))) {
          const existing = hints.get(animal.name) || 0;
          hints.set(animal.name, Math.max(existing, prediction.probability));
        }
      }
    }

    return Array.from(hints.entries())
      .map(([name, probability]) => ({
        name,
        probability: Number(probability.toFixed(4))
      }))
      .sort((left, right) => right.probability - left.probability)
      .slice(0, 3);
  }

  private updatePreviewItem(index: number, updates: Partial<PreviewItem>) {
    this.previewItems = this.previewItems.map((item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            ...updates
          }
        : item
    );
  }

  private loadImageElement(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Selected file could not be read as an image.'));
      image.src = URL.createObjectURL(file);
    });
  }
}
