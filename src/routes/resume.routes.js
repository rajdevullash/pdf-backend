const express = require('express');
const router = express.Router();
const resumeController = require('../controllers/resume.controller');
const { protect } = require('../middleware/auth');

// @route   GET /api/v1/resume/templates
// @desc    Get all resume templates
// @access  Public
router.get('/templates', resumeController.getTemplates);

// @route   GET /api/v1/resume/templates/:id
// @desc    Get single resume template
// @access  Public
router.get('/templates/:id', resumeController.getTemplate);

// @route   POST /api/v1/resume/generate
// @desc    Generate resume PDF
// @access  Private
router.post('/generate', protect, resumeController.generateResume);

// @route   POST /api/v1/resume/preview
// @desc    Preview resume (without saving)
// @access  Private
router.post('/preview', protect, resumeController.previewResume);

// @route   GET /api/v1/resume/my-resumes
// @desc    Get user's saved resumes
// @access  Private
router.get('/my-resumes', protect, resumeController.getMyResumes);

// @route   PUT /api/v1/resume/:id
// @desc    Update saved resume
// @access  Private
router.put('/:id', protect, resumeController.updateResume);

// @route   DELETE /api/v1/resume/:id
// @desc    Delete saved resume
// @access  Private
router.delete('/:id', protect, resumeController.deleteResume);

module.exports = router;
