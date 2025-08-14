const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
  firstName: {
    type: String,
    required: true
  },
  lastName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  phone: {
    type: String,
    required: true
  },
  username: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  emergencyContacts: [
    {
      type: Schema.Types.ObjectId,
      ref: 'emergencyContact'
    }
  ],
  registerDate: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('user', UserSchema);