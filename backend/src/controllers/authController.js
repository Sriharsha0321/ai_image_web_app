const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const getJwtSecret = () => process.env.JWT_SECRET || "local-dev-secret";

const getStoredPasswordValue = (user) => {
  if (typeof user.passwordHash === "string" && user.passwordHash.trim()) {
    return user.passwordHash;
  }

  if (typeof user.password === "string" && user.password.trim()) {
    return user.password;
  }

  return "";
};

const comparePassword = async (enteredPassword, storedPassword) => {
  if (!storedPassword) {
    return false;
  }

  if (storedPassword.startsWith("$2a$") || storedPassword.startsWith("$2b$") || storedPassword.startsWith("$2y$")) {
    return bcrypt.compare(enteredPassword, storedPassword);
  }

  return enteredPassword === storedPassword;
};

const buildAuthResponse = (user) => {
  const token = jwt.sign({ userId: user._id.toString() }, getJwtSecret(), { expiresIn: "7d" });

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email
    }
  };
};

const signUp = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const normalizedName = String(name || "").trim();
    const normalizedEmail = String(email || "").toLowerCase().trim();

    if (!normalizedName || !normalizedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "An account already exists with this email" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash
    });

    res.status(201).json(buildAuthResponse(user));
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "An account already exists with this email" });
    }
    next(error);
  }
};

const signIn = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const storedPassword = getStoredPasswordValue(user);
    const passwordMatches = await comparePassword(password, storedPassword);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.passwordHash && storedPassword) {
      user.passwordHash = await bcrypt.hash(password, 10);
      user.password = undefined;
      await user.save();
    }

    res.json(buildAuthResponse(user));
  } catch (error) {
    next(error);
  }
};

const me = async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email
    }
  });
};

module.exports = {
  signUp,
  signIn,
  me
};
