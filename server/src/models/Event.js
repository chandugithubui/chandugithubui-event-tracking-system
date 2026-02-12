const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true
    },
    metadata: {
        type: Object,
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'processed', 'failed'],
        default: "pending"
    }
},
{ timestamps: true}
);
 
module.exports = mongoose.model('Event', eventSchema);