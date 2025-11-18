// models/User.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true, // IMPORTANT: Ensures no two users have the same email (The "Email Exists?" check)
    },
    password: {
        type: String,
        required: true,
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    },
    otp: String,
    otpExpiry: Date,

    // NEW FIELD FOR GOOGLE AUTH
    googleId: { 
        type: String, 
        unique: true, 
        sparse: true // Allows null values, so local users don't need this field
    },
});

// Mongoose PRE-SAVE HOOK: This runs before the document is saved to the database.
userSchema.pre('save', async function (next) {
    const user = this;
    
    // Only re-hash the password if it's new or has been modified.
    if (!user.isModified('password')) {
        return next();
    }

    try {
        // Generate a salt (10 rounds is standard)
        const salt = await bcrypt.genSalt(10); 
        // Hash the password using the generated salt
        user.password = await bcrypt.hash(user.password, salt); 
        next();
    } catch (err) {
        next(err);
    }
});

module.exports = mongoose.model('User', userSchema);