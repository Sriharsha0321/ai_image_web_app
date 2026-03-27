import argparse
from pathlib import Path

from ultralytics import YOLO


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True, help="Path to the test image")
    parser.add_argument(
        "--weights",
        default=str(Path(__file__).resolve().parent.parent / "runs" / "custom_animals_detector" / "weights" / "best.pt"),
        help="Path to trained weights"
    )
    args = parser.parse_args()

    model = YOLO(args.weights)
    results = model.predict(source=args.image, save=True, conf=0.4)

    for result in results:
        print("Detected boxes:", len(result.boxes))


if __name__ == "__main__":
    main()
