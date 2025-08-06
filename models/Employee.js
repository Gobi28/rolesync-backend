import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    otp: String,
    otpExpiresAt: Date,

    isProfileFilled: {
      type: Boolean,
      default: false,
    },
    personalDetails: {
      name: String,
      phone: String,
      address: String,
    },
    technicalSkills: [String],
    softSkills: [String],
    certifications: [
      {
        name: String,
        verified: Boolean,
      },
    ],
    certificationFileUrl: String,
    workExperience: String,
    currentRole: String,
    education: String,
    projects: [String],
    resumeUrl: String,
  },
  { timestamps: true }
);

const Employee = mongoose.model('Employee', employeeSchema);
export default Employee;
