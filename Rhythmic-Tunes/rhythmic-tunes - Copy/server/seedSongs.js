const mongoose = require("mongoose");
const Song = require("./models/Song");
const fetch = require("node-fetch");
require("dotenv").config();

// Search queries across different genres to get a diverse library
const searchQueries = [
  "pop hits",
  "rock classics",
  "hip hop",
  "electronic dance",
  "jazz smooth",
  "r&b soul",
  "indie folk",
  "latin reggaeton"
];

async function fetchFromiTunes(query, limit = 5) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${limit}`;
  const response = await fetch(url);
  const data = await response.json();

  return data.results
    .filter(track => track.previewUrl)
    .map(track => ({
      title: track.trackName,
      artist: track.artistName,
      url: track.previewUrl,
      coverImage: track.artworkUrl100
        ? track.artworkUrl100.replace("100x100bb", "500x500bb")
        : `https://picsum.photos/seed/${track.trackId}/500/500`
    }));
}

async function seedSongs() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...\n");

    let totalAdded = 0;

    for (const query of searchQueries) {
      console.log(`🔍 Searching iTunes for: "${query}"`);
      const songs = await fetchFromiTunes(query, 5);

      for (const song of songs) {
        // Check for duplicates by title + artist
        const exists = await Song.findOne({
          title: song.title,
          artist: song.artist
        });

        if (!exists) {
          await Song.create(song);
          console.log(`  ✅ Added: ${song.title} — ${song.artist}`);
          totalAdded++;
        } else {
          console.log(`  ⏭️  Skipped (already exists): ${song.title} — ${song.artist}`);
        }
      }

      // Small delay to be respectful to iTunes API
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log(`\n🎵 Seeding complete! Added ${totalAdded} new songs.`);
  } catch (err) {
    console.error("Error seeding songs:", err);
  } finally {
    mongoose.connection.close();
  }
}

seedSongs();
