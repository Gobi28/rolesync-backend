import express from 'express';
import multer from 'multer';
import {
  registerEmployee,
  loginEmployee,
  submitProfile,
  updateProfile,
  markProfileFilled,
  getEmployeeByEmail,
} from '../controllers/employeeController.js';

const router = express.Router();

// ✅ Multer Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({ storage });

// ✅ Accept multiple file fields (resume and certificationFile)
const profileUpload = upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'certificationFile', maxCount: 1 },
]);

// Routes
router.post('/register', registerEmployee);
router.post('/login', loginEmployee);
router.post('/profile', profileUpload, submitProfile); // ✅ updated with multer middleware
router.patch('/:id/update-profile', updateProfile);
router.patch('/:id/mark-filled', markProfileFilled);
router.get('/email/:email', getEmployeeByEmail);

export default router;
