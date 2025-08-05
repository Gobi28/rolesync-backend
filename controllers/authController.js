import Employee from "../models/employee.js";
import bcrypt from "bcryptjs";

export const registerEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;

    const existing = await Employee.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newEmployee = new Employee({
      email,
      password: hashedPassword,
      isProfileFilled: false,
    });

    await newEmployee.save();
    res.status(201).json({ message: "Registered successfully" });
  } catch (error) {
    console.error("Register Error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};
