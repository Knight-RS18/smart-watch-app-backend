// routes/auth.js

const express = require("express");
const router = express.Router();
const passport = require("passport");
const {
  forgotPassword,
  resetPassword,
  updateUser,
} = require("../controllers/authController");
const { registerUser, loginUser } = require("../controllers/authController"); // Import loginUser
const { requireSignIn } = require("../config/middleware");

// --- GOOGLE AUTH ROUTES (NEW) ---

// 1. Route to initiate Google Auth Start -> Redirect to Google
// Scope specifies what user info we want (profile and email)
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

// 2. Route for Google's callback after user signs in (Triggers the strategy logic in passportSetup.js)
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }), // Failure leads to a login route
  (req, res) => {
    // Successful authentication, redirect to a success page or send a response
    // In a real application, you might redirect to the client's dashboard.
    res.redirect("/success-dashboard"); // Example redirect
    // For API only, you would typically generate a JWT here and send it.
  }
);

// Optional: A placeholder success route
router.get("/success-dashboard", (req, res) => {
  if (req.user) {
    // This is where you would GENERATE SESSION OR TOKEN (GOOGLE)
    // Since Passport handles the session, we just send confirmation.
    res.status(200).json({
      msg: "Google Authentication Successful!",
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        // You can generate and return a standard JWT here if needed for stateless API
        // token: generateToken(req.user._id)
      },
    });
  } else {
    res.status(401).json({ msg: "Authentication failed." });
  }
});

// Route: POST /api/auth/register (Existing)
router.post("/register", registerUser);

// Route: POST /api/auth/login (NEW)
// Purpose: Handles the user login process
router.post("/login", loginUser);

// --- PASSWORD RESET ROUTES (NEW) ---

// Route: POST /api/auth/forgotpassword
// Purpose: Initiates the reset process and sends the OTP
router.post("/forgotpassword", forgotPassword);

// Route: POST /api/auth/resetpassword
// Purpose: Validates OTP and updates the password
router.patch("/resetpassword", resetPassword);

// update profile route (protected)
router.patch("/update/:id", requireSignIn, updateUser);

module.exports = router;
