const express = require("express");
const router = express.Router();
const Playlist = require("../models/Playlist");
const Song = require("../models/Song");
const authMiddleware = require("../middleware/authMiddleware");

// Apply middleware to all playlist routes
router.use(authMiddleware);

// Create playlist
router.post("/", async (req, res) => {
  try {
    const existing = await Playlist.findOne({ name: req.body.name, user: req.user.id });

    if (existing) {
      return res.json(existing); // don't create again
    }

    const playlist = new Playlist({
      name: req.body.name,
      user: req.user.id,
      songs: []
    });

    await playlist.save();
    res.json(playlist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// DELETE playlist
router.delete("/:id", async (req, res) => {
  try {
    await Playlist.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.json({ message: "Playlist deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add song to playlist
router.post("/:id/add", async (req, res) => {
  try {
    const playlist = await Playlist.findOne({ _id: req.params.id, user: req.user.id });
    if (!playlist) return res.status(404).json({ error: "Playlist not found" });

  if (!playlist.songs.some(id => id.toString() === req.body.songId)) {
    playlist.songs.push(req.body.songId);
    await playlist.save();
  }

  const updatedPlaylist = await Playlist.findById(req.params.id).populate("songs");
  res.json(updatedPlaylist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get playlists
router.get("/", async (req, res) => {
  try {
    const playlists = await Playlist.find({ user: req.user.id }).populate("songs");
    res.json(playlists);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/:id/remove", async (req, res) => {
  try {
    const playlist = await Playlist.findOne({ _id: req.params.id, user: req.user.id });
    if (!playlist) return res.status(404).json({ error: "Playlist not found" });

    playlist.songs = playlist.songs.filter(
      (songId) => songId.toString() !== req.body.songId
    );

    await playlist.save();

    const updatedPlaylist = await Playlist.findById(req.params.id).populate("songs");

    res.json(updatedPlaylist);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;