const { execFile } = require("child_process");
const path = require("path");

const runYoloInference = (imagePath) =>
  new Promise((resolve, reject) => {
    const pythonPath = process.env.YOLO_PYTHON_PATH || "python";
    const scriptPath = path.join(__dirname, "..", "..", "..", "training", "scripts", "predict_yolo_json.py");
    const weightsPath =
      process.env.YOLO_WEIGHTS_PATH ||
      path.join(
        __dirname,
        "..",
        "..",
        "..",
        "training",
        "runs",
        "custom_animals_detector",
        "weights",
        "best.pt"
      );
    const confidence = process.env.YOLO_CONFIDENCE || "0.4";

    execFile(
      pythonPath,
      [scriptPath, "--image", imagePath, "--weights", weightsPath, "--conf", String(confidence)],
      { maxBuffer: 1024 * 1024 * 10 },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new Error(
              stderr?.trim() ||
                stdout?.trim() ||
                "YOLO inference failed. Check Python, ultralytics, and YOLO weights configuration."
            )
          );
          return;
        }

        try {
          const parsed = JSON.parse(stdout);
          resolve(parsed);
        } catch (_parseError) {
          reject(new Error("YOLO inference returned invalid JSON output"));
        }
      }
    );
  });

module.exports = {
  runYoloInference
};

