const mongoose = require("mongoose");
const pushSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "User",
        },
        subscription: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["application", "website"],
            required: true
        }
    }
);

const pushModel = mongoose.model("push", pushSchema);

module.exports = {
    pushSchema,
    pushModel,
};
