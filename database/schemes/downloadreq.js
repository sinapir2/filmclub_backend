const mongoose = require("mongoose");
const downloadSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "User",
        },
        movieTitle: {
            type: String,
            required: true
        },
        imdbRate: {
            type: String,
            required: true
        }
    }
);

const downloadModel = mongoose.model("download", downloadSchema);

module.exports = {
    downloadSchema,
    downloadModel,
};
