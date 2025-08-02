let Throttle,
    mongoose = require('mongoose'),
    Schema = mongoose.Schema;

Throttle = new Schema({
    createdAt: {
        type: Date,
        required: true,
        default: Date.now,
        expires: 60 * 10 // (60 * 10), ten minutes
    },
    ip: {
        type: String,
        required: true,
        trim: true,
    },
    hits: {
        type: Number,
        default: 1,
        required: true,
        max: 600, // 600
        min: 0
    }
});

Throttle.index({ createdAt: 1  }, { expireAfterSeconds: 60 });
module.exports = mongoose.model('Throttle', Throttle);