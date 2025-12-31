const { body, param, query, validationResult } = require('express-validator');

// Validation result handler
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// Auth Validators
const authValidators = {
  register: [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters'),
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Invalid email format')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
      .matches(/\d/).withMessage('Password must contain at least one number'),
    validate
  ],
  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Invalid email format'),
    body('password')
      .notEmpty().withMessage('Password is required'),
    validate
  ],
  updatePassword: [
    body('currentPassword')
      .notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .notEmpty().withMessage('New password is required')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
      .matches(/\d/).withMessage('Password must contain at least one number'),
    validate
  ]
};

// PDF Validators
const pdfValidators = {
  textToPdf: [
    body('text')
      .notEmpty().withMessage('Text content is required')
      .isLength({ max: 100000 }).withMessage('Text too long'),
    body('title')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
    body('pageSize')
      .optional()
      .isIn(['A4', 'Letter', 'Legal', 'A3', 'A5']).withMessage('Invalid page size'),
    body('fontSize')
      .optional()
      .isInt({ min: 8, max: 72 }).withMessage('Font size must be between 8-72'),
    body('alignment')
      .optional()
      .isIn(['left', 'center', 'right', 'justify']).withMessage('Invalid alignment'),
    body('fontFamily')
      .optional()
      .isString().withMessage('Font family must be a string'),
    validate
  ],
  imageToPdf: [
    body('pageSize')
      .optional()
      .isIn(['A4', 'Letter', 'Legal', 'A3', 'A5']).withMessage('Invalid page size'),
    body('title')
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
    body('imageOrder')
      .optional()
      .isArray().withMessage('Image order must be an array'),
    validate
  ],
  addPassword: [
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 4 }).withMessage('Password must be at least 4 characters'),
    body('permissions')
      .optional()
      .isObject().withMessage('Permissions must be an object'),
    validate
  ],
  addWatermark: [
    body('text')
      .notEmpty().withMessage('Watermark text is required')
      .isLength({ max: 100 }).withMessage('Watermark text too long'),
    body('opacity')
      .optional()
      .isFloat({ min: 0.1, max: 1 }).withMessage('Opacity must be between 0.1 and 1'),
    body('position')
      .optional()
      .isIn(['center', 'diagonal', 'top', 'bottom']).withMessage('Invalid position'),
    validate
  ],
  reorderPages: [
    body('pageOrder')
      .isArray({ min: 1 }).withMessage('Page order array is required')
      .custom((value) => {
        if (!value.every(v => Number.isInteger(v) && v >= 0)) {
          throw new Error('Page order must contain valid page numbers');
        }
        return true;
      }),
    validate
  ],
  deletePages: [
    body('pages')
      .isArray({ min: 1 }).withMessage('Pages array is required')
      .custom((value) => {
        if (!value.every(v => Number.isInteger(v) && v >= 0)) {
          throw new Error('Pages must contain valid page numbers');
        }
        return true;
      }),
    validate
  ],
  addAnnotation: [
    body('type')
      .notEmpty().withMessage('Annotation type is required')
      .isIn(['text', 'highlight', 'draw', 'signature', 'image']).withMessage('Invalid annotation type'),
    body('page')
      .isInt({ min: 0 }).withMessage('Valid page number is required'),
    body('position')
      .isObject().withMessage('Position is required')
      .custom((value) => {
        if (typeof value.x !== 'number' || typeof value.y !== 'number') {
          throw new Error('Position must have x and y coordinates');
        }
        return true;
      }),
    validate
  ],
  compress: [
    body('quality')
      .optional()
      .isIn(['low', 'medium', 'high']).withMessage('Invalid quality level'),
    validate
  ]
};

// Resume Validators
const resumeValidators = {
  create: [
    body('templateId')
      .optional()
      .isMongoId().withMessage('Invalid template ID'),
    body('personalInfo')
      .notEmpty().withMessage('Personal info is required')
      .isObject().withMessage('Personal info must be an object'),
    body('personalInfo.name')
      .notEmpty().withMessage('Name is required'),
    body('personalInfo.email')
      .isEmail().withMessage('Valid email is required'),
    body('experience')
      .optional()
      .isArray().withMessage('Experience must be an array'),
    body('education')
      .optional()
      .isArray().withMessage('Education must be an array'),
    body('skills')
      .optional()
      .isArray().withMessage('Skills must be an array'),
    validate
  ]
};

// Common Validators
const commonValidators = {
  mongoId: [
    param('id')
      .isMongoId().withMessage('Invalid ID format'),
    validate
  ],
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
    validate
  ]
};

module.exports = {
  validate,
  authValidators,
  pdfValidators,
  resumeValidators,
  commonValidators,
  // Aliases for resume routes
  createResumeValidator: resumeValidators.createResume,
  validateTemplate: commonValidators.mongoId
};
