const mongoose = require("mongoose");

const watchlistItemSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Types.ObjectId,
    required: true,
    ref: "User"
  },
  imdbId: {
    type: String,
    required: true,
  },
});

const WatchlistItem = mongoose.model(
  "WatchlistItem",
  watchlistItemSchema,
  "watchlists"
);

module.exports = {
  watchlistItemSchema: watchlistItemSchema,
  WatchlistItemModel: WatchlistItem,
};
