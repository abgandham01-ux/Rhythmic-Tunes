const express = require("express");
const router = express.Router();
const Song = require("../models/Song");
const Playlist = require("../models/Playlist");

// Add song
router.post("/", async (req, res) => {
  try {
    const song = new Song(req.body);
    await song.save();
    res.json(song);
  } catch (err) {
    res.status(500).json({ error: "Error adding song" });
  }
});

// Get all songs
router.get("/", async (req, res) => {
  try {
    const songs = await Song.find();
    res.json(songs);
  } catch (err) {
    res.status(500).json({ error: "Error fetching songs" });
  }
});

// Delete song
router.delete("/:id", async (req, res) => {
  try {
    await Song.findByIdAndDelete(req.params.id);
    await Playlist.updateMany({}, { $pull: { songs: req.params.id } });
    res.json({ message: "Song deleted" });
  } catch (err) {
    res.status(500).json({ error: "Error deleting song" });
  }
});

module.exports = router;