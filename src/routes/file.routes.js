const express = require('express');
const router = express.Router();
const fileController = require('../controllers/file.controller');
const { protect } = require('../middleware/auth');
const { upload, uploadImages } = require('../middleware/upload');
const { commonValidators } = require('../middleware/validators');

// Public route for direct file download by filename
router.get('/download/:fileName', fileController.downloadFileByName);

// All routes below are protected
router.use(protect);

// File upload routes
router.post('/upload', upload.array('files', 20), fileController.uploadFiles);
router.post('/signature', uploadImages.single('signature'), fileController.uploadSignature);

// File management routes
router.get('/', commonValidators.pagination, fileController.getFiles);
router.get('/signatures', fileController.getSignatures);
router.get('/:id', commonValidators.mongoId, fileController.getFile);
router.get('/:id/download', commonValidators.mongoId, fileController.downloadFile);
router.delete('/:id', commonValidators.mongoId, fileController.deleteFile);

module.exports = router;
