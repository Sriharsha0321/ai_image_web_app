import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ClassificationRecord } from '../../models/classification.model';
import { ClassificationService } from '../../services/classification.service';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css'
})
export class HistoryComponent {
  private readonly classificationService = inject(ClassificationService);

  protected loading = true;
  protected errorMessage = '';
  protected history: ClassificationRecord[] = [];
  protected searchTerm = '';

  constructor() {
    this.loadHistory();
  }

  protected imageUrlFor(record: ClassificationRecord) {
    return this.classificationService.getImageUrl(record.imageUrl);
  }

  protected confidenceLabel(probability: number) {
    return `${(probability * 100).toFixed(2)}%`;
  }

  protected totalObjects(record: ClassificationRecord) {
    return record.detections.reduce((sum, detection) => sum + detection.count, 0);
  }

  protected detectionSummary(record: ClassificationRecord) {
    if (!record.detections.length) {
      return 'No separate objects detected';
    }

    return record.detections
      .slice(0, 3)
      .map((detection) => `${detection.label} x${detection.count}`)
      .join(', ');
  }

  protected filteredHistory() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) {
      return this.history;
    }

    return this.history.filter(
      (item) =>
        item.originalName.toLowerCase().includes(term) ||
        item.topPrediction.label.toLowerCase().includes(term)
    );
  }

  private loadHistory() {
    this.classificationService.getHistory().subscribe({
      next: (records) => {
        this.history = records;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Unable to load classification history.';
        this.loading = false;
      }
    });
  }
}
