from pathlib import Path

from ultralytics import YOLO


def main() -> None:
    script_dir = Path(__file__).resolve().parent
    data_file = script_dir.parent / "datasets" / "custom_animals" / "data.yaml"

    model = YOLO("yolov8n.pt")
    model.train(
        data=str(data_file),
        epochs=50,
        imgsz=640,
        batch=8,
        project=str(script_dir.parent / "runs"),
        name="custom_animals_detector"
    )


if __name__ == "__main__":
    main()

