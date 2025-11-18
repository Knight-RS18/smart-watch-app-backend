// server.js

const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const passport = require('passport'); // NEW IMPORT
const session = require('express-session'); // NEW IMPORT

// Load environment variables from .env file
dotenv.config(); 

// Load Passport Configuration
require('./config/passportSetup'); // NEW: Import setup file

const app = express();

// Middleware: Allows the server to read JSON data from the request body
app.use(express.json());

// NEW PASSPORT AND SESSION MIDDLEWARE
// -----------------------------------------------------------------
app.use(session({
    secret: process.env.SESSION_SECRET, // Must be a secure random string
    resave: false,
    saveUninitialized: true,
}));
app.use(passport.initialize()); // Initialize Passport
app.use(passport.session());    // Use session persistence for Passport

// DB Connection
const MONGO_URI = process.env.MONGO_URI;
mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected Successfully!'))
    .catch(err => console.error('❌ MongoDB connection error:', err));

// Define Routes
// All requests to /api/auth will be handled by the auth router
app.use('/api/v1/auth', require('./routes/auth'));

// Simple default route for testing
app.get('/', (req, res) => {
    res.send('API is running...');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server listening on port ${PORT}`));