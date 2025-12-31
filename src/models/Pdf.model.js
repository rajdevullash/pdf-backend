const mongoose = require('mongoose');

const pdfSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'PDF title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  type: {
    type: String,
    enum: ['text-to-pdf', 'image-to-pdf', 'scan-to-pdf', 'resume', 'merged', 'edited'],
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  pageCount: {
    type: Number,
    default: 1
  },
  pageSize: {
    type: String,
    enum: ['A4', 'Letter', 'Legal', 'A3', 'A5'],
    default: 'A4'
  },
  settings: {
    fontSize: {
      type: Number,
      default: 12
    },
    fontFamily: {
      type: String,
      default: 'Helvetica'
    },
    alignment: {
      type: String,
      enum: ['left', 'center', 'right', 'justify'],
      default: 'left'
    },
    margins: {
      top: { type: Number, default: 50 },
      right: { type: Number, default: 50 },
      bottom: { type: Number, default: 50 },
      left: { type: Number, default: 50 }
    },
    lineSpacing: {
      type: Number,
      default: 1.5
    }
  },
  security: {
    isPasswordProtected: {
      type: Boolean,
      default: false
    },
    passwordHash: String,
    permissions: {
      print: { type: Boolean, default: true },
      copy: { type: Boolean, default: true },
      modify: { type: Boolean, default: true }
    }
  },
  watermark: {
    enabled: {
      type: Boolean,
      default: false
    },
    text: String,
    opacity: {
      type: Number,
      default: 0.3
    },
    position: {
      type: String,
      enum: ['center', 'diagonal', 'top', 'bottom'],
      default: 'diagonal'
    }
  },
  metadata: {
    author: String,
    subject: String,
    keywords: [String],
    creator: {
      type: String,
      default: 'PDF Maker App'
    }
  },
  annotations: [{
    type: {
      type: String,
      enum: ['text', 'highlight', 'draw', 'signature', 'image'],
      required: true
    },
    page: Number,
    position: {
      x: Number,
      y: Number,
      width: Number,
      height: Number
    },
    content: mongoose.Schema.Types.Mixed,
    color: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isCompressed: {
    type: Boolean,
    default: false
  },
  originalSize: Number,
  thumbnailPath: String,
  tags: [String],
  isFavorite: {
    type: Boolean,
    default: false
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  lastAccessedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for faster queries
pdfSchema.index({ user: 1, createdAt: -1 });
pdfSchema.index({ user: 1, type: 1 });
pdfSchema.index({ user: 1, isFavorite: 1 });
pdfSchema.index({ title: 'text', description: 'text' });

// Virtual for file URL
pdfSchema.virtual('fileUrl').get(function() {
  return `/uploads/pdfs/${this.fileName}`;
});

// Pre-save middleware to update lastAccessedAt
pdfSchema.methods.updateAccess = async function() {
  this.lastAccessedAt = new Date();
  await this.save();
};

// Soft delete method
pdfSchema.methods.softDelete = async function() {
  this.isDeleted = true;
  this.deletedAt = new Date();
  await this.save();
};

// Restore method
pdfSchema.methods.restore = async function() {
  this.isDeleted = false;
  this.deletedAt = null;
  await this.save();
};

module.exports = mongoose.model('Pdf', pdfSchema);
