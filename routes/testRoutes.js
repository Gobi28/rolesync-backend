import express from 'express';
import Employee from './models/Employee.js';

const router = express.Router();

// GET all employees – just for testing connection
router.get('/test', async (req, res) => {
  try {
    const employees = await Employee.find(); // Fetch all records
    res.json({
      message: 'MongoDB connected and data fetched successfully!',
      data: employees
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'MongoDB connection failed' });
  }
});

export default router;
