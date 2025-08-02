const mongoose = require("mongoose");

const boxofficeItemSchema = new mongoose.Schema({
  moviePoster: {
    type: String,
    required: true,
  },
  movieTitle: {
    type: String,
    required: true,
  },
  classify: {
    type: String,
    enum: ["movies", "series"],
    required: true,
  },
  imdb: {
    type: String,
    required: true,
  },
});

const boxofficeItem = mongoose.model(
  "boxofficeItem",
  boxofficeItemSchema,
  "boxoffices"
);

module.exports = {
  boxofficeItemSchema: boxofficeItemSchema,
  boxofficeItemModel: boxofficeItem,
};
