const mongoose = require('mongoose');

const reviewerItemSchema = new mongoose.Schema({
    reviewer: {
        type: String,
        required: true,
    },
    target: {
        type: String,
        required: true,
    },
    action: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
},
    { timestamps: true });

const reviewerItem = mongoose.model('reviewerItem', reviewerItemSchema, 'reviewers');

module.exports = {
    reviewerItemSchema: reviewerItemSchema,
    reviewerItemModel: reviewerItem
}
