module.exports = {
  // HTTP Status Codes
  HTTP_STATUS: {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
  },

  // User Roles
  USER_ROLES: {
    USER: 'user',
    PREMIUM: 'premium',
    ADMIN: 'admin',
  },

  // Subscription Types
  SUBSCRIPTION_TYPES: {
    FREE: 'free',
    BASIC: 'basic',
    PREMIUM: 'premium',
    ENTERPRISE: 'enterprise',
  },

  // PDF Settings
  PDF_SETTINGS: {
    PAGE_SIZES: ['A4', 'Letter', 'Legal', 'A3', 'A5'],
    DEFAULT_PAGE_SIZE: 'A4',
    DEFAULT_FONT_SIZE: 12,
    MIN_FONT_SIZE: 8,
    MAX_FONT_SIZE: 72,
    DEFAULT_MARGIN: 50,
    TEXT_ALIGNMENTS: ['left', 'center', 'right', 'justify'],
  },

  // File Limits
  FILE_LIMITS: {
    MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
    MAX_PDF_SIZE: 100 * 1024 * 1024, // 100MB
    MAX_IMAGE_SIZE: 10 * 1024 * 1024, // 10MB
    MAX_FILES_PER_MERGE: 20,
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    ALLOWED_PDF_TYPES: ['application/pdf'],
  },

  // Watermark Settings
  WATERMARK_SETTINGS: {
    DEFAULT_OPACITY: 0.5,
    DEFAULT_FONT_SIZE: 36,
    DEFAULT_COLOR: '#999999',
    DEFAULT_POSITION: 'center',
    POSITIONS: ['center', 'topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'diagonal'],
  },

  // Resume Templates
  RESUME_TEMPLATES: {
    PROFESSIONAL: 'professional',
    MODERN: 'modern',
    CREATIVE: 'creative',
    SIMPLE: 'simple',
    ACADEMIC: 'academic',
  },

  // Rate Limiting
  RATE_LIMITS: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: {
      FREE: 50,
      PREMIUM: 500,
      ADMIN: 1000,
    },
  },

  // Cache TTL (in seconds)
  CACHE_TTL: {
    SHORT: 60, // 1 minute
    MEDIUM: 300, // 5 minutes
    LONG: 3600, // 1 hour
    DAY: 86400, // 1 day
  },

  // Supported Languages
  LANGUAGES: {
    ENGLISH: 'en',
    BANGLA: 'bn',
  },

  // Error Messages
  ERROR_MESSAGES: {
    UNAUTHORIZED: 'You are not authorized to access this resource',
    INVALID_TOKEN: 'Invalid or expired token',
    USER_NOT_FOUND: 'User not found',
    FILE_NOT_FOUND: 'File not found',
    PDF_NOT_FOUND: 'PDF not found',
    INVALID_FILE_TYPE: 'Invalid file type',
    FILE_TOO_LARGE: 'File size exceeds the maximum limit',
    SERVER_ERROR: 'An unexpected error occurred',
    VALIDATION_ERROR: 'Validation failed',
    RATE_LIMIT_EXCEEDED: 'Too many requests, please try again later',
  },

  // Success Messages
  SUCCESS_MESSAGES: {
    PDF_CREATED: 'PDF created successfully',
    PDF_UPDATED: 'PDF updated successfully',
    PDF_DELETED: 'PDF deleted successfully',
    FILE_UPLOADED: 'File uploaded successfully',
    USER_CREATED: 'User registered successfully',
    LOGIN_SUCCESS: 'Login successful',
    LOGOUT_SUCCESS: 'Logged out successfully',
    PASSWORD_RESET: 'Password reset successful',
  },
};
