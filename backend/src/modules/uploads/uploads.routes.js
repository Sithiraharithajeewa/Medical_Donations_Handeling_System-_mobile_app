const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const env = require('../../config/env');
const authMiddleware = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

const uploadDir = path.resolve(process.cwd(), env.uploadsDir);
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '');
    const safeBase = path.basename(file.originalname || `upload-${Date.now()}`, ext).replace(/[^a-zA-Z0-9-_]/g, '-');
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

const upload = multer({ storage });
const router = express.Router();

function buildFileResponse(req, file) {
  return {
    url: `${req.protocol}://${req.get('host')}/uploads/${file.filename}`,
    filename: file.filename,
  };
}

router.use(authMiddleware);

router.post('/payment-slip', upload.single('file'), asyncHandler(async (req, res) => {
  res.status(201).json(createApiResponse({ message: 'Payment slip uploaded', data: buildFileResponse(req, req.file) }));
}));

router.post('/item-asset', upload.single('file'), asyncHandler(async (req, res) => {
  res.status(201).json(createApiResponse({ message: 'Item asset uploaded', data: buildFileResponse(req, req.file) }));
}));

router.post('/profile-photo', upload.single('file'), asyncHandler(async (req, res) => {
  res.status(201).json(createApiResponse({ message: 'Profile photo uploaded', data: buildFileResponse(req, req.file) }));
}));

module.exports = router;
