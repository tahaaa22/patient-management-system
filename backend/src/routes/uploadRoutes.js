import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { authenticateToken } from '../middleware/auth.js';
import { uploadFile } from '../controllers/uploadController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadDir = path.join(path.dirname(__dirname), '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Generate unique filename: timestamp-randomstring-originalname
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const nameWithoutExt = path.basename(file.originalname, ext);
        cb(null, nameWithoutExt + '-' + uniqueSuffix + ext);
    }
});

// File filter for allowed types
const fileFilter = (req, file, cb) => {
    // Allowed file types
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Allowed types: images, PDF, Word, Excel, text files'), false);
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB max file size
    }
});

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Upload file
 *     description: |
 *       Upload a file (image, PDF, document) and optionally attach to an encounter.
 *       
 *       **Allowed file types:** 
 *       - Images: JPEG, PNG, GIF
 *       - Documents: PDF, Word (.doc, .docx), Excel (.xls, .xlsx)
 *       - Text: .txt
 *       
 *       **Max file size:** 10MB
 *       
 *       **Uploaded files are accessible at:** `http://localhost:3000/uploads/{filename}`
 *       
 *       Example: After uploading, if the response returns `"url": "/uploads/report-1734345678-123456789.pdf"`,
 *       you can access it at: `http://localhost:3000/uploads/report-1734345678-123456789.pdf`
 *     tags: [Upload]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: File to upload (max 10MB)
 *               encounterId:
 *                 type: string
 *                 format: uuid
 *                 description: Optional encounter ID to attach file to
 *                 example: "6480df55-6d1d-4b23-86fd-3f08e6c9e3f4"
 *               description:
 *                 type: string
 *                 description: Optional file description
 *                 example: "Patient X-ray results from Dec 16"
 *     responses:
 *       201:
 *         description: File uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   example: "abc123-def456-ghi789"
 *                 name:
 *                   type: string
 *                   example: "patient-report.pdf"
 *                 type:
 *                   type: string
 *                   example: "application/pdf"
 *                 url:
 *                   type: string
 *                   example: "/uploads/patient-report-1734345678-123456789.pdf"
 *                   description: "Access file at http://localhost:3000/uploads/patient-report-1734345678-123456789.pdf"
 *                 size:
 *                   type: integer
 *                   example: 2048576
 *                 uploadedAt:
 *                   type: string
 *                   format: date-time
 *                 message:
 *                   type: string
 *                   example: "File uploaded successfully"
 *       400:
 *         description: No file uploaded or invalid file type
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Encounter not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', authenticateToken, upload.single('file'), uploadFile);

export default router;
