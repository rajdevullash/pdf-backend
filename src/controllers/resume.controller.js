const { ResumeTemplate, Pdf } = require('../models');
const pdfService = require('../services/pdf.service');

// @desc    Get all resume templates
// @route   GET /api/v1/resume/templates
// @access  Private
exports.getTemplates = async (req, res, next) => {
  try {
    const { category } = req.query;
    
    const query = { isActive: true };
    if (category) query.category = category;

    // If user is free, exclude premium templates
    if (req.user.subscription.plan === 'free') {
      query.isPremium = false;
    }

    const templates = await ResumeTemplate.find(query);

    res.status(200).json({
      success: true,
      data: { templates }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single template
// @route   GET /api/v1/resume/templates/:id
// @access  Private
exports.getTemplate = async (req, res, next) => {
  try {
    const template = await ResumeTemplate.findById(req.params.id);

    if (!template) {
      return res.status(404).json({
        success: false,
        message: 'Template not found'
      });
    }

    // Check if user can access premium template
    if (template.isPremium && req.user.subscription.plan === 'free') {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required for this template'
      });
    }

    res.status(200).json({
      success: true,
      data: { template }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create resume PDF
// @route   POST /api/v1/resume/create
// @access  Private
exports.createResume = async (req, res, next) => {
  try {
    const {
      templateId,
      personalInfo,
      summary,
      experience,
      education,
      skills,
      projects,
      certifications,
      languages,
      customSections,
      pageSize = 'A4'
    } = req.body;

    // Get template if specified
    let template = null;
    if (templateId) {
      template = await ResumeTemplate.findById(templateId);
      if (!template) {
        return res.status(404).json({
          success: false,
          message: 'Template not found'
        });
      }
    }

    const result = await pdfService.createResume({
      template,
      personalInfo,
      summary,
      experience,
      education,
      skills,
      projects,
      certifications,
      languages,
      customSections,
      pageSize
    });

    // Save to database
    const pdf = await Pdf.create({
      user: req.user._id,
      title: `${personalInfo.name} - Resume`,
      type: 'resume',
      filePath: result.filePath,
      fileName: result.fileName,
      fileSize: result.fileSize,
      pageCount: result.pageCount,
      pageSize,
      metadata: {
        author: personalInfo.name,
        subject: 'Resume/CV',
        creator: 'PDF Maker App - Resume Builder'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Resume created successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate resume PDF (alias for createResume)
// @route   POST /api/v1/resume/generate
// @access  Private
exports.generateResume = exports.createResume;

// @desc    Preview resume (returns PDF buffer)
// @route   POST /api/v1/resume/preview
// @access  Private
exports.previewResume = async (req, res, next) => {
  try {
    const resumeData = req.body;

    const result = await pdfService.createResume({
      ...resumeData,
      preview: true
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="resume-preview.pdf"');
    res.send(result.buffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's resumes
// @route   GET /api/v1/resume/my-resumes
// @access  Private
exports.getMyResumes = async (req, res, next) => {
  try {
    const resumes = await Pdf.find({
      user: req.user._id,
      type: 'resume'
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: resumes.length,
      data: { resumes }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update resume
// @route   PUT /api/v1/resume/:id
// @access  Private
exports.updateResume = async (req, res, next) => {
  try {
    const resume = await Pdf.findOne({
      _id: req.params.id,
      user: req.user._id,
      type: 'resume'
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found'
      });
    }

    // Update allowed fields
    const { title } = req.body;
    if (title) resume.title = title;

    await resume.save();

    res.status(200).json({
      success: true,
      message: 'Resume updated successfully',
      data: { resume }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete resume
// @route   DELETE /api/v1/resume/:id
// @access  Private
exports.deleteResume = async (req, res, next) => {
  try {
    const resume = await Pdf.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
      type: 'resume'
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found'
      });
    }

    // Delete file from storage
    const fs = require('fs').promises;
    try {
      await fs.unlink(resume.filePath);
    } catch (err) {
      console.error('Error deleting file:', err.message);
    }

    res.status(200).json({
      success: true,
      message: 'Resume deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};