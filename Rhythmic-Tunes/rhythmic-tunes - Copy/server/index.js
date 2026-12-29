const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const cors = require("cors");
const songRoutes = require("./routes/songs");
const playlistRoutes = require("./routes/playlist");
const itunesRoutes = require("./routes/itunes");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/playlists", playlistRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/songs", songRoutes);
app.use("/api/itunes", itunesRoutes);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("DB Connected"))
.catch(err => console.log(err));

const jwt = require("jsonwebtoken");

// Middleware to verify token
function verifyToken(req, res, next) {
  const token = req.headers["authorization"];

  if (!token) {
    return res.status(403).send("Access denied");
  }

  try {
    const verified = jwt.verify(token, "secretkey");
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).send("Invalid token");
  }
}

app.get("/api/protected", verifyToken, (req, res) => {
  res.send("Protected data accessed");
});

// Test route
app.get("/", (req, res) => {
  res.send("Server is running");
});

// Start server
app.listen(5000, () => {
  console.log("Server running on port 5000");
});