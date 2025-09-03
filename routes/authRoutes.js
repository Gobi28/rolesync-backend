// routes/authRoutes.js
import express from "express";
import {
  registerAdmin,
  verifyAdminOtp,
  loginAdmin,
  forgotAdminPassword,
  resetAdminPassword,
} from '../controllers/authController.js';


const router = express.Router();

// Admin auth routes
// ===== ADMIN AUTH ROUTES =====
router.post('/admin/register', registerAdmin);
router.post('/admin/verify-otp', verifyAdminOtp);
router.post('/admin/login', loginAdmin);
router.post('/admin/forgot-password', forgotAdminPassword);
router.post('/admin/reset-password', resetAdminPassword);


export default router;
