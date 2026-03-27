# Custom Model Training

This folder is for training a real custom object detection model for your project.

Use this when you want better accuracy than the current generic browser models provide for classes such as:

- lion
- cat
- tiger
- zebra
- horse
- frog
- toad
- beetle

## Folder Structure

```text
training/
  datasets/
    custom_animals/
      images/
        train/
        val/
      labels/
        train/
        val/
      data.yaml
  scripts/
    train_yolo.py
    predict_yolo.py
  requirements.txt
```

## Dataset Format

This setup expects YOLO label files.

For every image:

- `lion_001.jpg`
- `lion_001.txt`

Label file format per line:

```text
<class_id> <x_center> <y_center> <width> <height>
```

All values must be normalized between `0` and `1`.

## Steps

### 1. Put images into:

- `training/datasets/custom_animals/images/train/`
- `training/datasets/custom_animals/images/val/`

### 2. Put matching YOLO labels into:

- `training/datasets/custom_animals/labels/train/`
- `training/datasets/custom_animals/labels/val/`

### 3. Install dependencies

```bash
cd training
pip install -r requirements.txt
```

### 4. Train the model

```bash
python scripts/train_yolo.py
```

### 5. Test a prediction

```bash
python scripts/predict_yolo.py --image path/to/test.jpg
```

## Important Note

This folder gives you a real custom-training pipeline, but it does not fake a dataset.

To improve the model honestly, you must provide:

- images
- labels
- target classes

Without those, no model can be genuinely retrained.

