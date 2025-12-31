const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true,
    unique: true
  },
  filePath: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  fileType: {
    type: String,
    enum: ['image', 'pdf', 'document', 'other'],
    required: true
  },
  purpose: {
    type: String,
    enum: ['source', 'output', 'temp', 'signature', 'watermark'],
    default: 'source'
  },
  relatedPdf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pdf'
  },
  isProcessed: {
    type: Boolean,
    default: false
  },
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  processingError: String,
  expiresAt: Date,
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for cleanup jobs
fileSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
fileSchema.index({ user: 1, fileType: 1 });

// Virtual for file URL
fileSchema.virtual('fileUrl').get(function() {
  return `/uploads/${this.filePath}`;
});

module.exports = mongoose.model('File', fileSchema);
