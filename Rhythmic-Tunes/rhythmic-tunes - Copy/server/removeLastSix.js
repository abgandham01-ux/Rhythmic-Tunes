const mongoose = require("mongoose");
const Song = require("./models/Song");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rhythmicTunes")
  .then(async () => {
    console.log("Connected to database...");
    // Find the last 6 songs added (sorting by _id descending)
    const lastSixSongs = await Song.find().sort({ _id: -1 }).limit(6);
    
    if (lastSixSongs.length === 0) {
      console.log("No songs found to remove.");
      process.exit(0);
    }

    console.log("Found the following songs to remove:");
    lastSixSongs.forEach(s => console.log(`- ${s.title}`));

    const idsToRemove = lastSixSongs.map(s => s._id);
    
    // Delete them
    const result = await Song.deleteMany({ _id: { $in: idsToRemove } });
    
    console.log(`✅ Successfully removed ${result.deletedCount} songs!`);
    process.exit(0);
  })
  .catch(err => {
    console.error("Database connection error:", err);
    process.exit(1);
  });
