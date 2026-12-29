const mongoose = require("mongoose");
const Song = require("./models/Song");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/rhythmicTunes")
  .then(async () => {
    console.log("Connected to database...");
    const lastSong = await Song.find().sort({ _id: -1 }).limit(1);
    
    if (lastSong.length === 0) {
      console.log("No songs found to remove.");
      process.exit(0);
    }

    console.log(`Found the following song to remove: ${lastSong[0].title}`);
    
    await Song.deleteOne({ _id: lastSong[0]._id });
    
    console.log(`✅ Successfully removed song!`);
    process.exit(0);
  })
  .catch(err => {
    console.error("Database connection error:", err);
    process.exit(1);
  });
