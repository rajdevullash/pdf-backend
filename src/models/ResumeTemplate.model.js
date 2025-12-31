const mongoose = require('mongoose');

const resumeTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  displayName: {
    type: String,
    required: true
  },
  description: String,
  thumbnailPath: String,
  category: {
    type: String,
    enum: ['professional', 'creative', 'simple', 'modern'],
    default: 'professional'
  },
  structure: {
    sections: [{
      name: String,
      type: {
        type: String,
        enum: ['header', 'summary', 'experience', 'education', 'skills', 'projects', 'custom']
      },
      order: Number,
      required: Boolean
    }]
  },
  styling: {
    primaryColor: String,
    secondaryColor: String,
    fontFamily: String,
    fontSize: Number,
    layout: {
      type: String,
      enum: ['single-column', 'two-column', 'sidebar'],
      default: 'single-column'
    }
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ResumeTemplate', resumeTemplateSchema);
