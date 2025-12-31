const path = require('path');
const fs = require('fs').promises;
const { File } = require('../models');

// @desc    Upload files
// @route   POST /api/v1/files/upload
// @access  Private
exports.uploadFiles = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const { purpose = 'source' } = req.body;

    const fileRecords = await Promise.all(
      req.files.map(async (file) => {
        let fileType = 'other';
        if (file.mimetype.startsWith('image/')) fileType = 'image';
        else if (file.mimetype === 'application/pdf') fileType = 'pdf';

        const fileRecord = await File.create({
          user: req.user._id,
          originalName: file.originalname,
          fileName: file.filename,
          filePath: file.path,
          mimeType: file.mimetype,
          fileSize: file.size,
          fileType,
          purpose
        });

        return fileRecord;
      })
    );

    res.status(201).json({
      success: true,
      message: `${fileRecords.length} file(s) uploaded successfully`,
      data: { files: fileRecords }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all files for user
// @route   GET /api/v1/files
// @access  Private
exports.getFiles = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      fileType,
      purpose
    } = req.query;

    const query = {
      user: req.user._id,
      isDeleted: false
    };

    if (fileType) query.fileType = fileType;
    if (purpose) query.purpose = purpose;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [files, total] = await Promise.all([
      File.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      File.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        files,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single file
// @route   GET /api/v1/files/:id
// @access  Private
exports.getFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    res.status(200).json({
      success: true,
      data: { file }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete file
// @route   DELETE /api/v1/files/:id
// @access  Private
exports.deleteFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Delete actual file
    try {
      await fs.unlink(file.filePath);
    } catch (err) {
      console.error('Error deleting file:', err);
    }

    await File.deleteOne({ _id: file._id });

    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload signature
// @route   POST /api/v1/files/signature
// @access  Private
exports.uploadSignature = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No signature image uploaded'
      });
    }

    const file = await File.create({
      user: req.user._id,
      originalName: req.file.originalname,
      fileName: req.file.filename,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      fileType: 'image',
      purpose: 'signature'
    });

    res.status(201).json({
      success: true,
      message: 'Signature uploaded successfully',
      data: { file }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user signatures
// @route   GET /api/v1/files/signatures
// @access  Private
exports.getSignatures = async (req, res, next) => {
  try {
    const signatures = await File.find({
      user: req.user._id,
      purpose: 'signature',
      isDeleted: false
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { signatures }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download file
// @route   GET /api/v1/files/:id/download
// @access  Private
exports.downloadFile = async (req, res, next) => {
  try {
    const file = await File.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: false
    });

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    res.download(file.filePath, file.originalName);
  } catch (error) {
    next(error);
  }
};

// @desc    Download file by filename (for compressed PDFs)
// @route   GET /api/v1/files/download/:fileName
// @access  Public (for app downloads)
exports.downloadFileByName = async (req, res, next) => {
  try {
    const { fileName } = req.params;
    
    // Check in pdfs directory
    const pdfPath = path.join(__dirname, '../../uploads/pdfs', fileName);
    
    try {
      await fs.access(pdfPath);
      return res.download(pdfPath, fileName);
    } catch (e) {
      // File not found in pdfs
    }
    
    // Check in temp directory
    const tempPath = path.join(__dirname, '../../uploads/temp', fileName);
    
    try {
      await fs.access(tempPath);
      return res.download(tempPath, fileName);
    } catch (e) {
      // File not found in temp
    }
    
    return res.status(404).json({
      success: false,
      message: 'File not found'
    });
  } catch (error) {
    next(error);
  }
};
