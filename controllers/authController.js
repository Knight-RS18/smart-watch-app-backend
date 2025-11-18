// controllers/authController.js

const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // Need to import bcrypt for comparison
const { sendPasswordResetEmail } = require('../utils/emailUtils');

// Helper function to generate a JWT token (already exists)
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d', 
    });
};

// --- REGISTRATION FUNCTION (Existing code, included for context) ---
exports.registerUser = async (req, res) => {
    // ... (existing registration code) ...
    const { name, email, password } = req.body;

    // Basic validation
    if (!name || !email || !password) {
        return res.status(400).json({ msg: 'Please enter all fields.' });
    }
    try {
        // Check if user already exists
        let existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ msg: 'Email already registered.' });
        }
        // Create new user
        const newUser = new User({
            name,
            email,
            password, // Password will be hashed in the User model pre-save hook
        });
        const savedUser = await newUser.save();
        // Registration Success
        res.status(201).json({
            msg: 'User registered successfully.',
            user: {
                id: savedUser._id,
                name: savedUser.name,
                email: savedUser.email,
            },
            token: generateToken(savedUser._id), // Generate token upon registration
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during registration.');
    }
};
// --- END REGISTRATION FUNCTION ---


// --- NEW LOGIN FUNCTION ---
exports.loginUser = async (req, res) => {
    // 1. LOGIN START & ENTER EMAIL AND PASSWORD
    const { email, password } = req.body;

    // 2. VALIDATE CREDENTIALS (Basic check for presence)
    if (!email || !password) {
        return res.status(400).json({ msg: 'Please enter both email and password.' });
    }

    try {
        // Find user by email (User existence check)
        const user = await User.findOne({ email });

        // If user not found, or password doesn't match, proceed to "Login Failed"
        if (!user) {
            // NOTE: It is a security best practice to return the same generic message
            // for both incorrect email and incorrect password.
            return res.status(401).json({ msg: 'Invalid credentials.' }); 
        }

        // 3. CREDENTIALS VALID? (Password comparison)
        // Compare the plain-text password with the HASHED password in the database
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            // Login Failed
            return res.status(401).json({ msg: 'Invalid credentials.' });
        }

        // 4. GENERATE SESSION OR TOKEN & LOGIN SUCCESS
        res.status(200).json({
            msg: 'Login successful.',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
            // Generate a token and send it back to the client
            token: generateToken(user._id), 
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during login.');
    }
};

// FORGOT PASSWORD FLOW (STEP 1: Send OTP)
// Route: POST /api/auth/forgotpassword

exports.forgotPassword = async (req, res) => {
    const { email } = req.body;

    try {
        // Email Registered?
        const user = await User.findOne({ email });

        // Security best practice: Don't confirm if the email exists
        if (!user) {
            return res.status(200).json({ msg: 'If a matching account exists, a password reset OTP has been sent to your email.' });
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Set OTP expiry to 10 minutes (600,000 milliseconds)
        const otpExpires = Date.now() + 10 * 60 * 1000; 

        // Store OTP details in the database
        user.otp = otp;
        user.otpExpiry = otpExpires;
        await user.save();

        // Send OTP to Email
        await sendPasswordResetEmail(user.email, otp);

        // Forgot Password Success
        res.status(200).json({ msg: 'OTP sent to your email successfully.' });

    } catch (err) {
        console.error('Error in forgotPassword:', err.message);
        // Forgot Password Failed
        res.status(500).json({ msg: 'Server error: Could not process request or send email.' });
    }
};


// FORGOT PASSWORD FLOW (STEP 2: Validate OTP and Update Password)
// Route: POST /api/auth/resetpassword

exports.resetPassword = async (req, res) => {
    //Enter OTP and validate otp
    const { email, otp, newPassword } = req.body;

    if(!email || !otp || !newPassword) {
        return res.status(400).json({ msg: 'Please provide email, OTP, and new password.' });
    }

    try {
        // Find user by email and check if the OTP matches and is not expired
        
        const user = await User.findOne({ 
            email, 
            otp, 
            otpExpiry: { $gt: Date.now() } 
        });
        

        // OTP Valid ? (No)
        if(!user){
            return res.status(400).json({ msg: 'Invalid or expired OTP. Please try the reset process again.' });
        }

        //update password in database

        // set the new password (it will be hashed by the pre-save hook)
        user.password = newPassword;
        // clear the OTP fields
        user.otp = undefined;
        user.otpExpiry = undefined;

        await user.save(); //trigger pre-save hook to hash password

        // Password Reset Success
        res.status(200).json({ msg: 'Password has been reset successfully. You can now log in with your new password.' });

    } catch (err) {
        console.error('Error in resetPassword:', err.message);
        res.status(500).send('Server Error during password reset.');
    }
}

//update everything
exports.updateUser = async (req, res) => {
    const { id } = req.params;
    const { name, email, password } = req.body;
    try {
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ msg: 'User not found.' });
        }
        user.name = name || user.name;
        user.email = email || user.email;
        if (password) {
            user.password = password; // Will be hashed in pre-save hook
        }
        const updatedUser = await user.save();
        res.status(200).json({
            msg: 'User updated successfully.',
            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
            },
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during user update.');
    }
}; 