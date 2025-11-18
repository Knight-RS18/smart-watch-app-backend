// utils/emailUtils.js

const nodemailer = require('nodemailer');

// 1. Configure the transporter using your .env credentials
const transporter = nodemailer.createTransport({
    service: 'gmail', // Use your specific email service
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// 2. Function to send the OTP email
exports.sendPasswordResetEmail = async (email, otp) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: 'Password Reset OTP for Your Account',
        html: `
            <h1>Password Reset Request</h1>
            <p>Please use the following One-Time Password (OTP) to reset your password:</p>
            <h2 style="color: #4CAF50;">${otp}</h2>
            <p>This code is valid for 10 minutes. Do not share it.</p>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        // Console log for backend debugging
        console.log(`Password reset email sent successfully to ${email}`);
    } catch (error) {
        // Throw an error to be caught by the controller
        throw new Error('Failed to send email. Check Nodemailer configuration and credentials.');
    }
};