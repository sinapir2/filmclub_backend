const mongoose = require("mongoose");
const dateSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "User",
        },
        date: {
            type: Date,
            required: true,
        }
    },
);

const dateModel = mongoose.model("date", dateSchema);

module.exports = {
    dateSchema,
    dateModel,
};
