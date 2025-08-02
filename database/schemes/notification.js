const mongoose = require('mongoose');

const notifItemSchema = new mongoose.Schema({
    commiter: {
        type: mongoose.Types.ObjectId,
        required: true,
    },
    receiver: {
        type: mongoose.Types.ObjectId,
        required: true,
    },
    message: {
        type: String,
        required: true
    },
    isSeen:{
        type: Boolean,
        required:true,
        default: false
    },
    icon:{
        type: String,
        required:true,
        enum: ["normal", "success", "warn", "danger"],
        default: "normal"
    },
    customNotif: {
        type: Boolean,
        default: false
    },
    link: {
        type: Array
    }
},
    { timestamps: true }
    );

const notifItem = mongoose.model('notifItem', notifItemSchema, 'notifications');

module.exports = {
    notificationSchema: notifItemSchema,
    notifItemModel: notifItem
}
