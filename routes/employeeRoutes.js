import express from 'express';
import multer from 'multer';
import {
  registerEmployee,
  verifyOtp,
  loginEmployee,
  forgotPassword,
  resetPassword,
  submitProfile,
  updateProfile,
  markProfileFilled,
  getEmployeeByEmail,
} from '../controllers/employeeController.js';

const router = express.Router();

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

// File upload fields
const profileUpload = upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'certificationFile', maxCount: 1 },
]);

// ===== AUTH ROUTES =====
router.post('/register', registerEmployee);       // Register with OTP send
router.post('/verify-otp', verifyOtp);            // Verify OTP for account activation
router.post('/login', loginEmployee);             // Login only if verified
router.post('/forgot-password', forgotPassword);  // Send OTP for password reset
router.post('/reset-password', resetPassword);    // Reset password using OTP

// ===== PROFILE ROUTES =====
router.post('/submit-profile', profileUpload, submitProfile); // Profile submission with files
router.put('/update-profile/:id', updateProfile);              // Update profile data
router.patch('/mark-profile-filled/:id', markProfileFilled);   // Mark profile as completed
router.get('/email/:email', getEmployeeByEmail);               // Get full employee details by email

export default router;
