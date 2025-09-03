import dotenv from 'dotenv';
dotenv.config();

import Employee from '../models/employee.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

// ✅ Create transporter only if credentials exist
let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER, // Gmail
      pass: process.env.EMAIL_PASS, // App Password
    },
  });
} else {
  console.warn("⚠️ Email credentials missing. OTP emails will not be sent.");
}

// Helper to send OTP
const sendOtpEmail = async (email, otp) => {
  if (!transporter) {
    console.log(`📌 DEBUG OTP for ${email}: ${otp}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: 'Your OTP Code - RoleSync',
    text: `Your OTP is ${otp}. It will expire in 10 minutes.`,
  });
};

// REGISTER
export const registerEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;
    const existing = await Employee.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Employee already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = Date.now() + 10 * 60 * 1000; // 10 mins

    const employee = new Employee({
      email,
      password: hashedPassword,
      otp,
      otpExpiresAt,
      isVerified: false,
    });

    await employee.save();

    try {
      await sendOtpEmail(email, otp);
      console.log(`✅ OTP sent to ${email}`);
    } catch (emailError) {
      console.error("⚠️ OTP email failed:", emailError.message);
      console.log(`📌 DEBUG OTP for ${email}: ${otp}`);
      return res.status(201).json({
        message: 'Account created, but failed to send OTP email. Please contact support.',
        debugOtp: otp // remove in production
      });
    }

    res.status(201).json({ message: 'OTP sent to email. Please verify to complete registration.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// VERIFY OTP
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const employee = await Employee.findOne({ email });

    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    if (employee.otp !== otp || Date.now() > employee.otpExpiresAt)
      return res.status(400).json({ message: 'Invalid or expired OTP' });

    employee.isVerified = true;
    employee.otp = undefined;
    employee.otpExpiresAt = undefined;
    await employee.save();

    res.status(200).json({ message: 'Account verified successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// LOGIN
export const loginEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;
    const employee = await Employee.findOne({ email });

    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    if (!employee.isVerified) return res.status(403).json({ message: 'Please verify your account first' });

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: employee._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.status(200).json({
      token,
      employee: { email: employee.email },
      isProfileFilled: employee.isProfileFilled,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// FORGOT PASSWORD - Send OTP
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const employee = await Employee.findOne({ email });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    employee.otp = otp;
    employee.otpExpiresAt = Date.now() + 10 * 60 * 1000;
    await employee.save();

    try {
      await sendOtpEmail(email, otp);
    } catch (emailError) {
      console.error("⚠️ Password reset OTP email failed:", emailError.message);
      console.log(`📌 DEBUG Password reset OTP for ${email}: ${otp}`);
      return res.status(200).json({
        message: 'OTP generated but email sending failed. Check console for OTP.',
        debugOtp: otp
      });
    }

    res.status(200).json({ message: 'OTP sent to your email for password reset' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const employee = await Employee.findOne({ email });

    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    if (employee.otp !== otp || Date.now() > employee.otpExpiresAt)
      return res.status(400).json({ message: 'Invalid or expired OTP' });

    employee.password = await bcrypt.hash(newPassword, 10);
    employee.otp = undefined;
    employee.otpExpiresAt = undefined;
    await employee.save();

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// SUBMIT PROFILE
export const submitProfile = async (req, res) => {
  try {
    const {
      email,
      name,
      phone,
      technicalSkills,
      softSkills,
      education,
      experience,
      currentRole,
      certificationLink,
    } = req.body;

    if (!email) return res.status(400).json({ message: 'Email is required' });

    const employee = await Employee.findOne({ email });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    employee.personalDetails = { name, phone };
    employee.technicalSkills = technicalSkills ? technicalSkills.split(',').map(s => s.trim()) : [];
    employee.softSkills = softSkills ? softSkills.split(',').map(s => s.trim()) : [];
    employee.education = education || '';
    employee.workExperience = experience || '';
    employee.currentRole = currentRole || '';
    employee.certifications = certificationLink ? [{ name: certificationLink, verified: false }] : [];

    if (req.files?.resume) {
      employee.resumeUrl = `/uploads/${req.files.resume[0].filename}`;
    }
    if (req.files?.certificationFile) {
      employee.certificationFileUrl = `/uploads/${req.files.certificationFile[0].filename}`;
    }

    employee.isProfileFilled = true;
    await employee.save();

    res.status(200).json({ message: 'Profile submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error during profile submission' });
  }
};

// ======================
// UPDATE PROFILE (PUT /update-profile/:id)
// ======================
export const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await Employee.findById(id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    // Helper to safely parse JSON fields (fallback to original if not JSON)
    const safeParse = (val, fallback) => {
      if (val == null) return fallback;
      if (typeof val !== 'string') return val;
      try {
        return JSON.parse(val);
      } catch {
        return fallback;
      }
    };

    // personalDetails may arrive as JSON string
    const pd = safeParse(req.body.personalDetails, null);
    if (pd && (pd.name || pd.phone)) {
      employee.personalDetails = {
        ...employee.personalDetails,
        ...(pd.name !== undefined ? { name: pd.name } : {}),
        ...(pd.phone !== undefined ? { phone: pd.phone } : {}),
      };
    } else {
      // fallback if someone sent plain fields (not used by current UI)
      const { name, phone } = req.body;
      if (name || phone) {
        employee.personalDetails = {
          ...employee.personalDetails,
          ...(name ? { name } : {}),
          ...(phone ? { phone } : {}),
        };
      }
    }

    // Arrays (prefer JSON; fallback to comma-separated)
    const softSkillsParsed = safeParse(req.body.softSkills, null);
    if (Array.isArray(softSkillsParsed)) {
      employee.softSkills = softSkillsParsed.filter(Boolean);
    } else if (typeof req.body.softSkills === 'string') {
      employee.softSkills = req.body.softSkills.split(',').map(s => s.trim()).filter(Boolean);
    }

    const techSkillsParsed = safeParse(req.body.technicalSkills, null);
    if (Array.isArray(techSkillsParsed)) {
      employee.technicalSkills = techSkillsParsed.filter(Boolean);
    } else if (typeof req.body.technicalSkills === 'string') {
      employee.technicalSkills = req.body.technicalSkills.split(',').map(s => s.trim()).filter(Boolean);
    }

    const certsParsed = safeParse(req.body.certifications, null);
    if (Array.isArray(certsParsed)) {
      // Expect [{name: string, verified?: boolean}]
      employee.certifications = certsParsed
        .map(c => (typeof c === 'string' ? { name: c } : c))
        .filter(c => c?.name);
    } else if (typeof req.body.certifications === 'string') {
      employee.certifications = req.body.certifications
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .map(name => ({ name }));
    }

    const projectsParsed = safeParse(req.body.projects, null);
    if (Array.isArray(projectsParsed)) {
      employee.projects = projectsParsed.filter(Boolean);
    } else if (typeof req.body.projects === 'string') {
      employee.projects = req.body.projects.split(',').map(p => p.trim()).filter(Boolean);
    }

    // Simple scalar fields
    if (req.body.education !== undefined) employee.education = req.body.education;
    if (req.body.workExperience !== undefined) employee.workExperience = req.body.workExperience;
    if (req.body.currentRole !== undefined) employee.currentRole = req.body.currentRole;
    if (req.body.email !== undefined) employee.email = req.body.email; // only if you allow email change

    // Files
    if (req.files?.resume?.[0]) {
      employee.resumeUrl = `/uploads/${req.files.resume[0].filename}`;
    }
    if (req.files?.certificationFile?.[0]) {
      employee.certificationFileUrl = `/uploads/${req.files.certificationFile[0].filename}`;
    }

    const saved = await employee.save();
    res.status(200).json({ message: 'Profile updated successfully', employee: saved });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ message: 'Server error during profile update' });
  }
};

export const markProfileFilled = async (req, res) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findByIdAndUpdate(id, { isProfileFilled: true }, { new: true });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    res.status(200).json({ message: 'Profile marked as filled' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getEmployeeByEmail = async (req, res) => {
  try {
    const { email } = req.params;
    const employee = await Employee.findOne({ email });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    res.status(200).json(employee);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
