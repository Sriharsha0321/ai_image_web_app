const jwt = require("jsonwebtoken");

const User = require("../models/User");

const getJwtSecret = () => process.env.JWT_SECRET || "local-dev-secret";

const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.userId).select("_id name email");

    if (!user) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    next(error);
  }
};

const attachOptionalUser = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
      req.user = null;
      return next();
    }

    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.userId).select("_id name email");

    req.user = user || null;
    next();
  } catch (_error) {
    req.user = null;
    next();
  }
};

module.exports = {
  requireAuth,
  attachOptionalUser
};
