const express = require("express");

const { attachOptionalUser } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  createClassification,
  createClassificationBatch,
  getHistory
} = require("../controllers/classificationController");

const router = express.Router();

router.get("/", attachOptionalUser, getHistory);
router.post("/", attachOptionalUser, upload.single("image"), createClassification);
router.post("/batch", attachOptionalUser, upload.array("images", 10), createClassificationBatch);

module.exports = router;
