const express = require("express");
const router = express.Router();
const fetch = require("node-fetch");

// Search iTunes for songs
// GET /api/itunes/search?q=<query>&limit=<number>
router.get("/search", async (req, res) => {
  try {
    const query = req.query.q || "";
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);

    if (!query.trim()) {
      return res.status(400).json({ error: "Search query is required" });
    }

    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;

    const response = await fetch(itunesUrl);
    const data = await response.json();

    // Map iTunes results to our Song model format
    const songs = data.results
      .filter(track => track.previewUrl) // Only include tracks with playable previews
      .map(track => ({
        itunesTrackId: track.trackId,
        title: track.trackName,
        artist: track.artistName,
        url: track.previewUrl,
        coverImage: track.artworkUrl100
          ? track.artworkUrl100.replace("100x100bb", "500x500bb") // Get higher resolution artwork
          : null,
        album: track.collectionName,
        genre: track.primaryGenreName,
        durationMs: track.trackTimeMillis,
        releaseDate: track.releaseDate
      }));

    res.json({
      resultCount: songs.length,
      results: songs
    });
  } catch (err) {
    console.error("iTunes API error:", err);
    res.status(500).json({ error: "Failed to search iTunes" });
  }
});

module.exports = router;
