import argparse
import json
from collections import defaultdict

from ultralytics import YOLO


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True, help="Path to the image")
    parser.add_argument("--weights", required=True, help="Path to YOLO weights")
    parser.add_argument("--conf", type=float, default=0.4, help="Confidence threshold")
    args = parser.parse_args()

    model = YOLO(args.weights)
    results = model.predict(source=args.image, save=False, conf=args.conf, verbose=False)

    grouped = defaultdict(lambda: {"count": 0, "score": 0.0})
    detection_boxes = []

    for result in results:
        boxes = result.boxes
        names = result.names
        image_width = result.orig_shape[1]
        image_height = result.orig_shape[0]

        for box in boxes:
            cls_index = int(box.cls[0].item())
            score = float(box.conf[0].item())
            label = names[cls_index]
            xyxy = box.xyxy[0].tolist()
            x1, y1, x2, y2 = xyxy
            width = max(x2 - x1, 0.0)
            height = max(y2 - y1, 0.0)

            grouped[label]["count"] += 1
            grouped[label]["score"] = max(grouped[label]["score"], score)

            detection_boxes.append(
                {
                    "label": label,
                    "score": round(score, 4),
                    "x": round(x1 / image_width, 4),
                    "y": round(y1 / image_height, 4),
                    "width": round(width / image_width, 4),
                    "height": round(height / image_height, 4),
                }
            )

    detections = sorted(
        [
            {
                "label": label,
                "count": value["count"],
                "score": round(value["score"], 4),
            }
            for label, value in grouped.items()
        ],
        key=lambda item: (-item["count"], -item["score"], item["label"]),
    )

    predictions = [
        {
            "label": detection["label"],
            "probability": detection["score"],
        }
        for detection in detections
    ]

    output = {
        "predictions": predictions,
        "detections": detections,
        "detectionBoxes": sorted(detection_boxes, key=lambda item: -item["score"]),
    }

    print(json.dumps(output))


if __name__ == "__main__":
    main()

