const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');

// User Model
const User = require('../models/User');
const EmergencyContact = require('../models/EmergencyContact');

// Secret key for JWT (should be in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || 'she_secure_secret_key';

// @route   POST api/auth/register
// @desc    Register new user
// @access  Public
router.post('/register', async (req, res) => {
  const { firstName, lastName, email, phone, username, password, emergencyContacts } = req.body;

  // Simple validation
  if (!firstName || !lastName || !email || !phone || !username || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }

  try {
    // Check for existing user by email or username
    let user = await User.findOne({ $or: [{ email }, { username }] });
    
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    // Create new user
    user = new User({
      firstName,
      lastName,
      email,
      phone,
      username,
      password
    });

    // Create salt & hash
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // Save the user
    await user.save();

    // Create and save emergency contacts if provided
    if (emergencyContacts && emergencyContacts.length > 0) {
      const savedContacts = [];
      
      for (const contact of emergencyContacts) {
        if (contact.name && contact.phone) {
          const newContact = new EmergencyContact({
            user: user.id,
            name: contact.name,
            phone: contact.phone,
            relationship: contact.relationship || 'Not specified'
          });
          
          const savedContact = await newContact.save();
          savedContacts.push(savedContact._id);
        }
      }
      
      // Update user with emergency contact references
      user.emergencyContacts = savedContacts;
      await user.save();
    }

    // Create and sign JWT token
    jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: 3600 }, // 1 hour
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            email: user.email,
            phone: user.phone
          }
        });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  
  // Simple validation
  if (!username || !password) {
    return res.status(400).json({ msg: 'Please enter all fields' });
  }
  
  try {
    // Check for existing user
    const user = await User.findOne({ username });
    
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    
    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    
    // Create and sign JWT token
    jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: 3600 }, // 1 hour
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            email: user.email,
            phone: user.phone
          }
        });
      }
    );
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/auth/user
// @desc    Get user data
// @access  Private
router.get('/user', auth, async (req, res) => {
  try {
    // Get user data without password
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/auth/emergency-contacts
// @desc    Get user's emergency contacts
// @access  Private
router.get('/emergency-contacts', auth, async (req, res) => {
  try {
    // Find all emergency contacts for the user
    const contacts = await EmergencyContact.find({ user: req.user.id });
    res.json(contacts);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST api/auth/emergency-contacts
// @desc    Add a new emergency contact
// @access  Private
router.post('/emergency-contacts', auth, async (req, res) => {
  const { name, phone, relationship } = req.body;
  
  // Simple validation
  if (!name || !phone) {
    return res.status(400).json({ msg: 'Name and phone are required' });
  }
  
  try {
    // Create new emergency contact
    const newContact = new EmergencyContact({
      user: req.user.id,
      name,
      phone,
      relationship: relationship || 'Not specified'
    });
    
    // Save the contact
    const contact = await newContact.save();
    
    // Add contact to user's emergency contacts
    const user = await User.findById(req.user.id);
    user.emergencyContacts.push(contact._id);
    await user.save();
    
    res.json(contact);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router;