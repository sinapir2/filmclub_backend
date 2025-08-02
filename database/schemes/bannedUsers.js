const mongoose = require('mongoose');

const bannedItemSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
    },
    messsage: {
        type: String,
        required: true,
    },
});

const bannedItem = mongoose.model('bannedItem', bannedItemSchema, 'bannedUsers');

module.exports = {
    bannedItemSchema: bannedItemSchema,
    bannedItemModel: bannedItem
}
