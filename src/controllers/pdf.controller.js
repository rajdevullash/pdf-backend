const path = require('path');
const fs = require('fs').promises;
const { Pdf, File } = require('../models');
const pdfService = require('../services/pdf.service');

// @desc    Create PDF from text
// @route   POST /api/v1/pdf/text-to-pdf
// @access  Private
exports.textToPdf = async (req, res, next) => {
  try {
    const {
      text,
      title,
      pageSize = 'A4',
      fontSize = 12,
      fontFamily = 'Helvetica',
      alignment = 'left',
      margins,
      lineSpacing = 1.5,
      useBanglaFont = false
    } = req.body;

    const result = await pdfService.textToPdf({
      text,
      title: title || 'Untitled Document',
      pageSize,
      fontSize,
      fontFamily,
      alignment,
      margins,
      lineSpacing,
      useBanglaFont
    });

    // Save to database
    const pdf = await Pdf.create({
      user: req.user._id,
      title: title || 'Untitled Document',
      type: 'text-to-pdf',
      filePath: result.filePath,
      fileName: result.fileName,
      fileSize: result.fileSize,
      pageCount: result.pageCount,
      pageSize,
      settings: {
        fontSize,
        fontFamily,
        alignment,
        margins,
        lineSpacing
      }
    });

    res.status(201).json({
      success: true,
      message: 'PDF created successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create PDF from images
// @route   POST /api/v1/pdf/image-to-pdf
// @access  Private
exports.imageToPdf = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No images provided'
      });
    }

    const {
      title,
      pageSize = 'A4',
      imageOrder
    } = req.body;

    // Sort images if order is provided
    let images = req.files;
    if (imageOrder) {
      const orderArray = JSON.parse(imageOrder);
      images = orderArray.map(index => req.files[index]).filter(Boolean);
    }

    const imagePaths = images.map(file => file.path);

    const result = await pdfService.imagesToPdf({
      imagePaths,
      title: title || 'Image PDF',
      pageSize
    });

    // Save to database
    const pdf = await Pdf.create({
      user: req.user._id,
      title: title || 'Image PDF',
      type: 'image-to-pdf',
      filePath: result.filePath,
      fileName: result.fileName,
      fileSize: result.fileSize,
      pageCount: result.pageCount,
      pageSize
    });

    res.status(201).json({
      success: true,
      message: 'PDF created from images',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Merge multiple PDFs
// @route   POST /api/v1/pdf/merge
// @access  Private
exports.mergePdfs = async (req, res, next) => {
  try {
    if (!req.files || req.files.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'At least 2 PDF files required for merging'
      });
    }

    const { title } = req.body;
    const pdfPaths = req.files.map(file => file.path);

    const result = await pdfService.mergePdfs({
      pdfPaths,
      title: title || 'Merged PDF'
    });

    const pdf = await Pdf.create({
      user: req.user._id,
      title: title || 'Merged PDF',
      type: 'merged',
      filePath: result.filePath,
      fileName: result.fileName,
      fileSize: result.fileSize,
      pageCount: result.pageCount
    });

    res.status(201).json({
      success: true,
      message: 'PDFs merged successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add password protection to PDF
// @route   POST /api/v1/pdf/:id/password
// @access  Private
exports.addPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { password, permissions = {} } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const result = await pdfService.addPassword({
      inputPath: pdf.filePath,
      password,
      permissions
    });

    // Update PDF record
    pdf.security.isPasswordProtected = true;
    pdf.security.permissions = {
      print: permissions.print !== false,
      copy: permissions.copy !== false,
      modify: permissions.modify !== false
    };
    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    pdf.fileSize = result.fileSize;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'Password added to PDF',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add watermark to PDF
// @route   POST /api/v1/pdf/:id/watermark
// @access  Private
exports.addWatermark = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text, opacity = 0.3, position = 'diagonal', color } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const result = await pdfService.addWatermark({
      inputPath: pdf.filePath,
      text,
      opacity,
      position,
      color
    });

    // Update PDF record
    pdf.watermark = {
      enabled: true,
      text,
      opacity,
      position
    };
    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    pdf.fileSize = result.fileSize;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'Watermark added to PDF',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Compress PDF directly (upload and compress)
// @route   POST /api/v1/pdf/compress-direct
// @access  Private
exports.compressPdfDirect = async (req, res, next) => {
  try {
    console.log('compress-direct called');
    console.log('req.file:', req.file);
    console.log('req.body:', req.body);
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF file'
      });
    }

    const { quality = 'medium' } = req.body;
    const inputPath = req.file.path;

    console.log('Starting compression with quality:', quality);
    console.log('Input path:', inputPath);

    const result = await pdfService.compressPdf({
      inputPath,
      quality
    });

    console.log('Compression result:', result);

    // Clean up uploaded file
    const fs = require('fs').promises;
    try {
      await fs.unlink(inputPath);
    } catch (e) {
      console.error('Failed to cleanup uploaded file:', e);
    }

    res.status(200).json({
      success: true,
      message: 'PDF compressed successfully',
      data: {
        filePath: result.filePath,
        fileName: result.fileName,
        originalSize: result.originalSize,
        compressedSize: result.fileSize,
        savedBytes: result.savedBytes,
        compressionRatio: result.compressionRatio,
        downloadUrl: `/api/v1/files/download/${result.fileName}`
      }
    });
  } catch (error) {
    console.error('compress-direct error:', error);
    next(error);
  }
};

// @desc    Compress PDF
// @route   POST /api/v1/pdf/:id/compress
// @access  Private
exports.compressPdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quality = 'medium' } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const originalSize = pdf.fileSize;

    const result = await pdfService.compressPdf({
      inputPath: pdf.filePath,
      quality
    });

    // Update PDF record
    pdf.isCompressed = true;
    pdf.originalSize = originalSize;
    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    pdf.fileSize = result.fileSize;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'PDF compressed successfully',
      data: {
        pdf,
        compression: {
          originalSize,
          compressedSize: result.fileSize,
          reduction: Math.round((1 - result.fileSize / originalSize) * 100) + '%'
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder PDF pages
// @route   PUT /api/v1/pdf/:id/reorder
// @access  Private
exports.reorderPages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { pageOrder } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const result = await pdfService.reorderPages({
      inputPath: pdf.filePath,
      pageOrder
    });

    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    pdf.fileSize = result.fileSize;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'Pages reordered successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete PDF pages
// @route   DELETE /api/v1/pdf/:id/pages
// @access  Private
exports.deletePages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { pages } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const result = await pdfService.deletePages({
      inputPath: pdf.filePath,
      pagesToDelete: pages
    });

    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    pdf.fileSize = result.fileSize;
    pdf.pageCount = result.pageCount;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'Pages deleted successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add annotation to PDF
// @route   POST /api/v1/pdf/:id/annotation
// @access  Private
exports.addAnnotation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, page, position, content, color } = req.body;

    const pdf = await Pdf.findOne({ _id: id, user: req.user._id });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    const annotation = {
      type,
      page,
      position,
      content,
      color
    };

    pdf.annotations.push(annotation);
    await pdf.save();

    // Apply annotation to actual PDF file
    const result = await pdfService.addAnnotation({
      inputPath: pdf.filePath,
      annotation
    });

    pdf.filePath = result.filePath;
    pdf.fileName = result.fileName;
    await pdf.save();

    res.status(200).json({
      success: true,
      message: 'Annotation added',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all PDFs for user
// @route   GET /api/v1/pdf
// @access  Private
exports.getAllPdfs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      favorite
    } = req.query;

    const query = {
      user: req.user._id,
      isDeleted: false
    };

    if (type) query.type = type;
    if (favorite === 'true') query.isFavorite = true;
    if (search) {
      query.$text = { $search: search };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [pdfs, total] = await Promise.all([
      Pdf.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-annotations'),
      Pdf.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        pdfs,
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

// @desc    Get single PDF
// @route   GET /api/v1/pdf/:id
// @access  Private
exports.getPdf = async (req, res, next) => {
  try {
    const pdf = await Pdf.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: false
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    // Update last accessed
    pdf.lastAccessedAt = new Date();
    await pdf.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update PDF metadata
// @route   PUT /api/v1/pdf/:id
// @access  Private
exports.updatePdf = async (req, res, next) => {
  try {
    const allowedUpdates = ['title', 'description', 'tags', 'isFavorite'];
    const updates = {};

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const pdf = await Pdf.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, isDeleted: false },
      updates,
      { new: true, runValidators: true }
    );

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'PDF updated successfully',
      data: { pdf }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete PDF (soft delete)
// @route   DELETE /api/v1/pdf/:id
// @access  Private
exports.deletePdf = async (req, res, next) => {
  try {
    const pdf = await Pdf.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    await pdf.softDelete();

    res.status(200).json({
      success: true,
      message: 'PDF moved to trash'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Permanently delete PDF
// @route   DELETE /api/v1/pdf/:id/permanent
// @access  Private
exports.permanentDelete = async (req, res, next) => {
  try {
    const pdf = await Pdf.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    // Delete actual file
    try {
      await fs.unlink(pdf.filePath);
    } catch (err) {
      console.error('Error deleting file:', err);
    }

    await Pdf.deleteOne({ _id: pdf._id });

    res.status(200).json({
      success: true,
      message: 'PDF permanently deleted'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent PDFs
// @route   GET /api/v1/pdf/recent
// @access  Private
exports.getRecentPdfs = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const pdfs = await Pdf.find({
      user: req.user._id,
      isDeleted: false
    })
      .sort({ lastAccessedAt: -1 })
      .limit(parseInt(limit))
      .select('title type thumbnailPath fileSize createdAt lastAccessedAt');

    res.status(200).json({
      success: true,
      data: { pdfs }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download PDF
// @route   GET /api/v1/pdf/:id/download
// @access  Private
exports.downloadPdf = async (req, res, next) => {
  try {
    const pdf = await Pdf.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDeleted: false
    });

    if (!pdf) {
      return res.status(404).json({
        success: false,
        message: 'PDF not found'
      });
    }

    res.download(pdf.filePath, `${pdf.title}.pdf`);
  } catch (error) {
    next(error);
  }
};
