const mongoose = require("mongoose");

const typeNames = [
    "Sexual content",
    "Agressive content",
    "Copy right issues",
    "other",
];

const reportSchema = new mongoose.Schema(
    {
        type: {
            type: Number,
            enum: [0, 1, 2, 3],
            required: true,
        },
        explain: {
            type: String,
            maxLength: 255,
        },
        reportedContentType: {
            type: String,
            enum: ["Account", "Post", "Comment"],
            required: true,
        },
        reporter: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "User",
        },
        reported: {
            type: mongoose.Types.ObjectId,
            required: true,
            ref: "User",
        },
        reffedContent: {
            type: mongoose.Types.ObjectId,
            required: true,
        },
        status: {
            type: String,
            enum: ["reviewed", "reviewing", "ignored"],
            required: true,
        },
    },
    { timestamps: true }
);

const ReportModel = mongoose.model("Report", reportSchema);

module.exports = {
    typeNames,
    reportSchema,
    ReportModel,
};
