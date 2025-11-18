// config/passportSetup.js

const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User'); // Assuming your User model path is correct

// Passport requires serialization/deserialization to manage user sessions
// Serialize: Store user ID in the session
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// Deserialize: Retrieve user object from the stored ID in the session
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

// Use the Google Strategy to handle the OAuth flow
passport.use(
    new GoogleStrategy({
        // 1. Google Auth Start -> Redirect to Google
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
    }, 
    async (accessToken, refreshToken, profile, done) => {
        // 2. Fetch User Info from Google (Callback executed after successful login on Google's side)
        const email = profile.emails[0].value;
        const name = profile.displayName;
        const googleId = profile.id;

        try {
            // 3. User Exists in Database?
            let existingUser = await User.findOne({ googleId: googleId });

            if (existingUser) {
                // Yes: Generate Session or Token (Google) -> Google Auth Success
                return done(null, existingUser);
            }

            // No: Create New User from Google Info
            existingUser = await User.findOne({ email });
            
            if (existingUser && !existingUser.googleId) {
                // Scenario: User exists but registered locally. Link accounts.
                existingUser.googleId = googleId;
                await existingUser.save();
                return done(null, existingUser);
            } 
            
            if (!existingUser) {
                 // User does not exist at all, create a new entry
                const newUser = new User({
                    name: name,
                    email: email,
                    googleId: googleId,
                    // Note: No password field needed for Google Auth
                });

                const savedUser = await newUser.save();
                // Generate Session or Token (Google) -> Google Auth Success
                return done(null, savedUser);
            }

        } catch (err) {
            // Google Auth Failed
            return done(err, null);
        }
    })
);