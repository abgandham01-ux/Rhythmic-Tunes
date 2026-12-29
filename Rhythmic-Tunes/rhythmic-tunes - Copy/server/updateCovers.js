const mongoose = require("mongoose");
const Song = require("./models/Song");
require("dotenv").config();

const covers = [
  "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500&q=80", // Neon wave
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&q=80", // DJ Controller
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&q=80", // Microphone
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80", // Working cassette tapes
  "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=500&q=80", // Concert crowd
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&q=80", // Vinyl record
  "https://images.unsplash.com/photo-1483032469466-b937c425697b?w=500&q=80", // Guitar
  "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=500&q=80", // Studio monitors
  "https://images.unsplash.com/photo-1468164016595-6108e4c60c8b?w=500&q=80", // Headphones
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80"  // Record player
];

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rhythmicTunes")
  .then(async () => {
    console.log("Connected to database...");
    const songs = await Song.find();
    
    if (songs.length === 0) {
      console.log("No songs found in the database to update.");
      process.exit(0);
    }

    for (let i = 0; i < songs.length; i++) {
      const song = songs[i];
      // Always assign a realistic cover image to make the UI look premium
      song.coverImage = covers[i % covers.length];
      await song.save();
      console.log(`Updated cover image for song: "${song.title}"`);
    }

    console.log("✅ Successfully updated all cover images in the database!");
    process.exit(0);
  })
  .catch(err => {
    console.error("Database connection error:", err);
    process.exit(1);
  });
