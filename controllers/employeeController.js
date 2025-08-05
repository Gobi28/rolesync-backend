import Employee from '../models/employee.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// REGISTER
export const registerEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;

    const existing = await Employee.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Employee already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const employee = new Employee({ email, password: hashedPassword });

    await employee.save();
    res.status(201).json({ message: 'Employee registered successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// LOGIN
export const loginEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;
    const employee = await Employee.findOne({ email });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: employee._id }, process.env.JWT_SECRET, {
      expiresIn: '1d',
    });

    res.status(200).json({
      token,
      employee: { email: employee.email },
      isProfileFilled: employee.isProfileFilled,
    });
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

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const employee = await Employee.findOne({ email });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Personal Info
    employee.personalDetails = { name, phone };

    // Skills
    employee.technicalSkills = technicalSkills
      ? technicalSkills.split(',').map((s) => s.trim())
      : [];

    employee.softSkills = softSkills
      ? softSkills.split(',').map((s) => s.trim())
      : [];

    // Education, Experience, Role
    employee.education = education || '';
    employee.workExperience = experience || '';
    employee.currentRole = currentRole || '';

    // Certification
    employee.certifications = certificationLink
      ? [{ name: certificationLink, verified: false }]
      : [];

    // File Uploads
    if (req.files?.resume) {
      employee.resumeUrl = `/uploads/${req.files.resume[0].filename}`;
    }

    if (req.files?.certificationFile) {
      employee.certificationFileUrl = `/uploads/${req.files.certificationFile[0].filename}`;
    }

    // Profile status
    employee.isProfileFilled = true;

    await employee.save();
    res.status(200).json({ message: 'Profile submitted successfully' });
  } catch (error) {
    console.error('Submit Profile Error:', error);
    res.status(500).json({ message: 'Server error during profile submission' });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const employee = await Employee.findByIdAndUpdate(id, updates, {
      new: true,
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Profile updated', employee });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// MARK PROFILE AS FILLED
export const markProfileFilled = async (req, res) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findByIdAndUpdate(
      id,
      { isProfileFilled: true },
      { new: true }
    );

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Profile marked as filled' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET EMPLOYEE BY EMAIL
export const getEmployeeByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    const employee = await Employee.findOne({ email });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ id: employee._id });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
