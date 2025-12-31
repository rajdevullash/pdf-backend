const express = require('express');
const router = express.Router();
const pdfController = require('../controllers/pdf.controller');
const resumeController = require('../controllers/resume.controller');
const { protect } = require('../middleware/auth');
const { uploadImages, uploadPdf } = require('../middleware/upload');
const { pdfValidators, commonValidators } = require('../middleware/validators');

// All routes are protected
router.use(protect);

// PDF Creation routes
router.post('/text-to-pdf', pdfValidators.textToPdf, pdfController.textToPdf);
router.post('/image-to-pdf', uploadImages.array('images', 20), pdfValidators.imageToPdf, pdfController.imageToPdf);
router.post('/merge', uploadPdf.array('pdfs', 10), pdfController.mergePdfs);

// Direct compress (upload and compress without saving to DB)
router.post('/compress-direct', uploadPdf.single('pdf'), pdfController.compressPdfDirect);

// Resume routes
router.get('/resume/templates', resumeController.getTemplates);
router.get('/resume/templates/:id', commonValidators.mongoId, resumeController.getTemplate);
router.post('/resume/create', resumeController.createResume);
router.post('/resume/preview', resumeController.previewResume);

// PDF Management routes
router.get('/', commonValidators.pagination, pdfController.getAllPdfs);
router.get('/recent', pdfController.getRecentPdfs);
router.get('/:id', commonValidators.mongoId, pdfController.getPdf);
router.get('/:id/download', commonValidators.mongoId, pdfController.downloadPdf);
router.put('/:id', commonValidators.mongoId, pdfController.updatePdf);
router.delete('/:id', commonValidators.mongoId, pdfController.deletePdf);
router.delete('/:id/permanent', commonValidators.mongoId, pdfController.permanentDelete);

// PDF Editing routes
router.post('/:id/password', commonValidators.mongoId, pdfValidators.addPassword, pdfController.addPassword);
router.post('/:id/watermark', commonValidators.mongoId, pdfValidators.addWatermark, pdfController.addWatermark);
router.post('/:id/compress', commonValidators.mongoId, pdfValidators.compress, pdfController.compressPdf);
router.put('/:id/reorder', commonValidators.mongoId, pdfValidators.reorderPages, pdfController.reorderPages);
router.delete('/:id/pages', commonValidators.mongoId, pdfValidators.deletePages, pdfController.deletePages);
router.post('/:id/annotation', commonValidators.mongoId, pdfValidators.addAnnotation, pdfController.addAnnotation);

module.exports = router;
