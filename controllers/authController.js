import Admin from "../models/Admin.js";
import generateToken from "../utils/generateToken.js";
import sendEmail from "../utils/sendEmail.js";

// ================= ADMIN REGISTER =================
export const registerAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Only allow the master admin email (from .env)
    if (email !== process.env.EMAIL_USER) {
      return res.status(400).json({ message: "Only the master admin can register" });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000); // 6-digit OTP
    const otpExpiry = Date.now() + 15 * 60 * 1000; // 15 minutes

    const admin = new Admin({
      email,
      password, // hashing handled in Admin model pre-save hook
      otp,
      otpExpiry,
      isVerified: false,
    });

    await admin.save();

    await sendEmail(email, "Admin OTP Verification", `Your OTP is: ${otp}`);

    // Debug log for dev/testing
    if (process.env.NODE_ENV !== "production") {
      console.log(`Admin OTP (for testing): ${otp}`);
    }

    res.status(201).json({ message: "Admin registered. Please verify OTP sent to your email." });
  } catch (error) {
    console.error("Admin Registration Error:", error);
    res.status(500).json({ message: "Registration failed. Please try again." });
  }
};

// ================= VERIFY OTP =================
export const verifyAdminOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (admin.otp !== otp || admin.otpExpiry < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    admin.isVerified = true;
    admin.otp = undefined;
    admin.otpExpiry = undefined;
    await admin.save();

    res.json({ message: "Admin verified successfully" });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    res.status(500).json({ message: "Verification failed. Please try again." });
  }
};

// ================= ADMIN LOGIN =================
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (!admin.isVerified) {
      return res.status(403).json({ message: "Admin not verified" });
    }

    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.json({
      _id: admin._id,
      email: admin.email,
      token: generateToken(admin._id),
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    res.status(500).json({ message: "Login failed. Please try again." });
  }
};

// ================= FORGOT PASSWORD =================
export const forgotAdminPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const otp = Math.floor(100000 + Math.random() * 900000);
    admin.otp = otp;
    admin.otpExpiry = Date.now() + 15 * 60 * 1000;
    await admin.save();

    await sendEmail(email, "Password Reset OTP", `Your OTP is: ${otp}`);

    if (process.env.NODE_ENV !== "production") {
      console.log(`Password Reset OTP (for testing): ${otp}`);
    }

    res.json({ message: "OTP sent to email for password reset" });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ message: "Password reset request failed. Please try again." });
  }
};

// ================= RESET PASSWORD =================
export const resetAdminPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    if (admin.otp !== otp || admin.otpExpiry < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    admin.password = newPassword; // will be hashed by pre-save
    admin.otp = undefined;
    admin.otpExpiry = undefined;
    await admin.save();

    res.json({ message: "Password reset successful" });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: "Password reset failed. Please try again." });
  }
};
