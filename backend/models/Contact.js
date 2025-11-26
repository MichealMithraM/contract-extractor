const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  emails: [String],
  phones: [String],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Contact', contactSchema);