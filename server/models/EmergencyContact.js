const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const EmergencyContactSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'user'
  },
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  relationship: {
    type: String,
    required: true
  }
});

module.exports = mongoose.model('emergencyContact', EmergencyContactSchema);