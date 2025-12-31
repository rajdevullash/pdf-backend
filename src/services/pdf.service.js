const PDFDocument = require('pdfkit');
const { PDFDocument: PDFLib, rgb, StandardFonts, degrees } = require('pdf-lib');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

// Page size dimensions in points (72 points = 1 inch)
const PAGE_SIZES = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28]
};

// Ensure output directory exists
const ensureDir = async (dirPath) => {
  try {
    await fsPromises.mkdir(dirPath, { recursive: true });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
};

// Get output path
const getOutputPath = () => path.join(__dirname, '../../uploads/pdfs');

/**
 * Convert text to PDF
 */
exports.textToPdf = async ({
  text,
  title,
  pageSize = 'A4',
  fontSize = 12,
  fontFamily = 'Helvetica',
  alignment = 'left',
  margins = { top: 50, right: 50, bottom: 50, left: 50 },
  lineSpacing = 1.5,
  useBanglaFont = false
}) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  return new Promise((resolve, reject) => {
    try {
      const [width, height] = PAGE_SIZES[pageSize] || PAGE_SIZES.A4;
      
      const doc = new PDFDocument({
        size: [width, height],
        margins: margins,
        bufferPages: true
      });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      // Set font
      let font = fontFamily;
      if (useBanglaFont) {
        // For Bangla support, you'd need to register a Bangla font
        // doc.registerFont('Bangla', 'path/to/bangla-font.ttf');
        // font = 'Bangla';
        font = 'Helvetica'; // Fallback for now
      }

      doc.font(font).fontSize(fontSize);

      // Calculate text area
      const textWidth = width - margins.left - margins.right;

      // Split text into paragraphs
      const paragraphs = text.split('\n');

      paragraphs.forEach((paragraph, index) => {
        if (paragraph.trim()) {
          doc.text(paragraph.trim(), margins.left, doc.y, {
            width: textWidth,
            align: alignment,
            lineGap: fontSize * (lineSpacing - 1)
          });
        }
        
        // Add paragraph spacing
        if (index < paragraphs.length - 1) {
          doc.moveDown(0.5);
        }
      });

      doc.end();

      writeStream.on('finish', async () => {
        const stats = await fsPromises.stat(filePath);
        resolve({
          filePath,
          fileName,
          fileSize: stats.size,
          pageCount: doc.bufferedPageRange().count
        });
      });

      writeStream.on('error', reject);
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Convert multiple images to PDF
 */
exports.imagesToPdf = async ({
  imagePaths,
  title,
  pageSize = 'A4',
  fitToPage = true
}) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfDoc = await PDFLib.create();
    const [pageWidth, pageHeight] = PAGE_SIZES[pageSize] || PAGE_SIZES.A4;

    for (const imagePath of imagePaths) {
      const imageBuffer = await fsPromises.readFile(imagePath);
      const metadata = await sharp(imagePath).metadata();

      let image;
      if (metadata.format === 'png') {
        image = await pdfDoc.embedPng(imageBuffer);
      } else if (metadata.format === 'jpeg' || metadata.format === 'jpg') {
        image = await pdfDoc.embedJpg(imageBuffer);
      } else {
        // Convert other formats to PNG
        const pngBuffer = await sharp(imageBuffer).png().toBuffer();
        image = await pdfDoc.embedPng(pngBuffer);
      }

      let imgWidth = image.width;
      let imgHeight = image.height;

      if (fitToPage) {
        const maxWidth = pageWidth - 40; // 20px margin on each side
        const maxHeight = pageHeight - 40;

        const scale = Math.min(maxWidth / imgWidth, maxHeight / imgHeight, 1);
        imgWidth *= scale;
        imgHeight *= scale;
      }

      const page = pdfDoc.addPage([pageWidth, pageHeight]);
      const x = (pageWidth - imgWidth) / 2;
      const y = (pageHeight - imgHeight) / 2;

      page.drawImage(image, {
        x,
        y,
        width: imgWidth,
        height: imgHeight
      });
    }

    const pdfBytes = await pdfDoc.save();
    await fsPromises.writeFile(filePath, pdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size,
      pageCount: imagePaths.length
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Merge multiple PDFs
 */
exports.mergePdfs = async ({ pdfPaths, title }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const mergedPdf = await PDFLib.create();

    for (const pdfPath of pdfPaths) {
      const pdfBytes = await fsPromises.readFile(pdfPath);
      const pdf = await PDFLib.load(pdfBytes);
      const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      pages.forEach((page) => mergedPdf.addPage(page));
    }

    const pdfBytes = await mergedPdf.save();
    await fsPromises.writeFile(filePath, pdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size,
      pageCount: mergedPdf.getPageCount()
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Add password protection to PDF
 */
exports.addPassword = async ({ inputPath, password, permissions = {} }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfBytes = await fsPromises.readFile(inputPath);
    const pdfDoc = await PDFLib.load(pdfBytes);

    // pdf-lib doesn't support encryption directly
    // For password protection, we'd need to use a different library like HummusJS
    // For now, we'll just copy the PDF
    
    const newPdfBytes = await pdfDoc.save();
    await fsPromises.writeFile(filePath, newPdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Add watermark to PDF
 */
exports.addWatermark = async ({
  inputPath,
  text,
  opacity = 0.3,
  position = 'diagonal',
  color = '#808080'
}) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfBytes = await fsPromises.readFile(inputPath);
    const pdfDoc = await PDFLib.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Parse color
    const r = parseInt(color.slice(1, 3), 16) / 255;
    const g = parseInt(color.slice(3, 5), 16) / 255;
    const b = parseInt(color.slice(5, 7), 16) / 255;

    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = Math.min(width, height) / 10;

      let x, y, rotation = 0;

      switch (position) {
        case 'center':
          x = width / 2 - (text.length * fontSize * 0.3);
          y = height / 2;
          break;
        case 'diagonal':
          x = width / 2 - (text.length * fontSize * 0.3);
          y = height / 2;
          rotation = -45;
          break;
        case 'top':
          x = width / 2 - (text.length * fontSize * 0.3);
          y = height - 50;
          break;
        case 'bottom':
          x = width / 2 - (text.length * fontSize * 0.3);
          y = 50;
          break;
        default:
          x = width / 2;
          y = height / 2;
      }

      page.drawText(text, {
        x,
        y,
        size: fontSize,
        font: helveticaFont,
        color: rgb(r, g, b),
        opacity,
        rotate: degrees(rotation)
      });
    }

    const newPdfBytes = await pdfDoc.save();
    await fsPromises.writeFile(filePath, newPdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Compress PDF using qpdf for real compression
 */
exports.compressPdf = async ({ inputPath, quality = 'medium' }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    // Get original file size
    const originalStats = await fsPromises.stat(inputPath);
    const originalSize = originalStats.size;

    console.log(`Starting compression: ${inputPath} (${originalSize} bytes)`);

    // Build qpdf command based on quality level
    let qpdfArgs = [];
    
    switch (quality) {
      case 'low':
        // Light compression - just linearize
        qpdfArgs = [
          '--linearize'
        ];
        break;
      case 'high':
        // Maximum compression
        qpdfArgs = [
          '--linearize',
          '--object-streams=generate',
          '--compress-streams=y',
          '--recompress-flate'
        ];
        break;
      case 'medium':
      default:
        // Balanced compression
        qpdfArgs = [
          '--linearize',
          '--object-streams=generate'
        ];
        break;
    }

    // Run qpdf command
    const command = `qpdf ${qpdfArgs.join(' ')} "${inputPath}" "${filePath}"`;
    console.log('Running command:', command);
    
    const { stdout, stderr } = await execPromise(command);
    if (stderr) console.log('qpdf stderr:', stderr);
    if (stdout) console.log('qpdf stdout:', stdout);

    // Get compressed file size
    const compressedStats = await fsPromises.stat(filePath);
    const compressedSize = compressedStats.size;

    // Calculate compression ratio
    const savedBytes = originalSize - compressedSize;
    const compressionRatio = ((savedBytes / originalSize) * 100).toFixed(2);

    console.log(`Compression complete: ${compressedSize} bytes (saved ${savedBytes} bytes, ${compressionRatio}%)`);

    return {
      filePath,
      fileName,
      fileSize: compressedSize,
      originalSize,
      savedBytes,
      compressionRatio: `${compressionRatio}%`
    };
  } catch (error) {
    // If qpdf fails, fallback to pdf-lib basic optimization
    console.error('qpdf compression failed:', error.message);
    console.error('Full error:', error);
    
    try {
      console.log('Using fallback pdf-lib compression...');
      const pdfBytes = await fsPromises.readFile(inputPath);
      const pdfDoc = await PDFLib.load(pdfBytes);

      const newPdfBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false
      });

      await fsPromises.writeFile(filePath, newPdfBytes);

      const stats = await fsPromises.stat(filePath);
      const originalStats = await fsPromises.stat(inputPath);

      console.log('Fallback compression complete');

      return {
        filePath,
        fileName,
        fileSize: stats.size,
        originalSize: originalStats.size,
        savedBytes: originalStats.size - stats.size,
        compressionRatio: `${(((originalStats.size - stats.size) / originalStats.size) * 100).toFixed(2)}%`
      };
    } catch (fallbackError) {
      throw fallbackError;
    }
  }
};

/**
 * Reorder PDF pages
 */
exports.reorderPages = async ({ inputPath, pageOrder }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfBytes = await fsPromises.readFile(inputPath);
    const srcPdf = await PDFLib.load(pdfBytes);
    const newPdf = await PDFLib.create();

    // Copy pages in new order
    const copiedPages = await newPdf.copyPages(srcPdf, pageOrder);
    copiedPages.forEach((page) => newPdf.addPage(page));

    const newPdfBytes = await newPdf.save();
    await fsPromises.writeFile(filePath, newPdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size,
      pageCount: newPdf.getPageCount()
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Delete pages from PDF
 */
exports.deletePages = async ({ inputPath, pagesToDelete }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfBytes = await fsPromises.readFile(inputPath);
    const srcPdf = await PDFLib.load(pdfBytes);
    const newPdf = await PDFLib.create();

    const pageIndices = srcPdf.getPageIndices().filter(
      (index) => !pagesToDelete.includes(index)
    );

    const copiedPages = await newPdf.copyPages(srcPdf, pageIndices);
    copiedPages.forEach((page) => newPdf.addPage(page));

    const newPdfBytes = await newPdf.save();
    await fsPromises.writeFile(filePath, newPdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size,
      pageCount: newPdf.getPageCount()
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Add annotation to PDF
 */
exports.addAnnotation = async ({ inputPath, annotation }) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  try {
    const pdfBytes = await fsPromises.readFile(inputPath);
    const pdfDoc = await PDFLib.load(pdfBytes);
    const pages = pdfDoc.getPages();
    const page = pages[annotation.page];

    if (!page) {
      throw new Error('Invalid page number');
    }

    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    switch (annotation.type) {
      case 'text':
        page.drawText(annotation.content.text || '', {
          x: annotation.position.x,
          y: annotation.position.y,
          size: annotation.content.fontSize || 12,
          font: helveticaFont,
          color: rgb(0, 0, 0)
        });
        break;

      case 'highlight':
        const { x, y, width, height } = annotation.position;
        page.drawRectangle({
          x,
          y,
          width: width || 100,
          height: height || 20,
          color: rgb(1, 1, 0), // Yellow
          opacity: 0.3
        });
        break;

      case 'draw':
        // For drawing, we'd need path data
        if (annotation.content.points) {
          // Draw lines between points
          const points = annotation.content.points;
          for (let i = 0; i < points.length - 1; i++) {
            page.drawLine({
              start: { x: points[i].x, y: points[i].y },
              end: { x: points[i + 1].x, y: points[i + 1].y },
              thickness: annotation.content.strokeWidth || 2,
              color: rgb(0, 0, 0)
            });
          }
        }
        break;

      case 'signature':
      case 'image':
        if (annotation.content.imagePath) {
          const imageBytes = await fsPromises.readFile(annotation.content.imagePath);
          const image = await pdfDoc.embedPng(imageBytes);
          page.drawImage(image, {
            x: annotation.position.x,
            y: annotation.position.y,
            width: annotation.position.width || 100,
            height: annotation.position.height || 50
          });
        }
        break;
    }

    const newPdfBytes = await pdfDoc.save();
    await fsPromises.writeFile(filePath, newPdfBytes);

    const stats = await fsPromises.stat(filePath);

    return {
      filePath,
      fileName,
      fileSize: stats.size
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Create resume PDF
 */
exports.createResume = async ({
  template,
  personalInfo,
  summary,
  experience = [],
  education = [],
  skills = [],
  projects = [],
  certifications = [],
  languages = [],
  customSections = [],
  pageSize = 'A4',
  preview = false
}) => {
  const outputDir = getOutputPath();
  await ensureDir(outputDir);

  const fileName = `${uuidv4()}.pdf`;
  const filePath = path.join(outputDir, fileName);

  return new Promise((resolve, reject) => {
    try {
      const [width, height] = PAGE_SIZES[pageSize] || PAGE_SIZES.A4;
      const margins = { top: 50, right: 50, bottom: 50, left: 50 };

      const doc = new PDFDocument({
        size: [width, height],
        margins,
        bufferPages: true
      });

      const chunks = [];
      if (preview) {
        doc.on('data', chunk => chunks.push(chunk));
      }

      const writeStream = preview ? null : fs.createWriteStream(filePath);
      if (writeStream) {
        doc.pipe(writeStream);
      }

      const primaryColor = template?.styling?.primaryColor || '#2563eb';
      const textColor = '#333333';
      const contentWidth = width - margins.left - margins.right;

      // Header - Name and Contact
      doc.fontSize(24).fillColor(primaryColor).text(personalInfo.name, { align: 'center' });
      doc.moveDown(0.3);

      const contactInfo = [
        personalInfo.email,
        personalInfo.phone,
        personalInfo.location,
        personalInfo.linkedin
      ].filter(Boolean).join(' | ');

      doc.fontSize(10).fillColor(textColor).text(contactInfo, { align: 'center' });
      doc.moveDown(1);

      // Helper function to draw section title
      const drawSectionTitle = (title) => {
        doc.moveDown(0.5);
        doc.fontSize(14).fillColor(primaryColor).text(title.toUpperCase());
        doc.moveTo(margins.left, doc.y)
          .lineTo(width - margins.right, doc.y)
          .strokeColor(primaryColor)
          .stroke();
        doc.moveDown(0.3);
        doc.fillColor(textColor);
      };

      // Summary
      if (summary) {
        drawSectionTitle('Professional Summary');
        doc.fontSize(10).text(summary, { align: 'justify' });
      }

      // Experience
      if (experience.length > 0) {
        drawSectionTitle('Experience');
        experience.forEach((exp, index) => {
          doc.fontSize(11).font('Helvetica-Bold').text(exp.title);
          doc.font('Helvetica').fontSize(10)
            .text(`${exp.company} | ${exp.location || ''} | ${exp.startDate} - ${exp.endDate || 'Present'}`);
          if (exp.description) {
            doc.moveDown(0.2);
            doc.fontSize(10).text(exp.description);
          }
          if (exp.achievements && exp.achievements.length > 0) {
            exp.achievements.forEach(achievement => {
              doc.fontSize(10).text(`• ${achievement}`, { indent: 10 });
            });
          }
          if (index < experience.length - 1) doc.moveDown(0.5);
        });
      }

      // Education
      if (education.length > 0) {
        drawSectionTitle('Education');
        education.forEach((edu, index) => {
          doc.fontSize(11).font('Helvetica-Bold').text(edu.degree);
          doc.font('Helvetica').fontSize(10)
            .text(`${edu.institution} | ${edu.year}`);
          if (edu.gpa) {
            doc.text(`GPA: ${edu.gpa}`);
          }
          if (index < education.length - 1) doc.moveDown(0.3);
        });
      }

      // Skills
      if (skills.length > 0) {
        drawSectionTitle('Skills');
        const skillText = skills.join(' • ');
        doc.fontSize(10).text(skillText);
      }

      // Projects
      if (projects.length > 0) {
        drawSectionTitle('Projects');
        projects.forEach((project, index) => {
          doc.fontSize(11).font('Helvetica-Bold').text(project.name);
          doc.font('Helvetica').fontSize(10);
          if (project.description) {
            doc.text(project.description);
          }
          if (project.technologies) {
            doc.text(`Technologies: ${project.technologies.join(', ')}`);
          }
          if (index < projects.length - 1) doc.moveDown(0.3);
        });
      }

      // Certifications
      if (certifications.length > 0) {
        drawSectionTitle('Certifications');
        certifications.forEach(cert => {
          doc.fontSize(10).text(`• ${cert.name} - ${cert.issuer} (${cert.year})`);
        });
      }

      // Languages
      if (languages.length > 0) {
        drawSectionTitle('Languages');
        const langText = languages.map(l => `${l.name} (${l.proficiency})`).join(' • ');
        doc.fontSize(10).text(langText);
      }

      doc.end();

      if (preview) {
        doc.on('end', () => {
          const buffer = Buffer.concat(chunks);
          resolve({ buffer });
        });
      } else {
        writeStream.on('finish', async () => {
          const stats = await fsPromises.stat(filePath);
          resolve({
            filePath,
            fileName,
            fileSize: stats.size,
            pageCount: doc.bufferedPageRange().count
          });
        });

        writeStream.on('error', reject);
      }
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Get PDF page count
 */
exports.getPageCount = async (filePath) => {
  try {
    const pdfBytes = await fsPromises.readFile(filePath);
    const pdfDoc = await PDFLib.load(pdfBytes);
    return pdfDoc.getPageCount();
  } catch (error) {
    throw error;
  }
};

/**
 * Extract text from PDF (basic)
 */
exports.extractText = async (filePath) => {
  // Note: pdf-lib doesn't support text extraction
  // You'd need a library like pdf-parse for this
  return '';
};
