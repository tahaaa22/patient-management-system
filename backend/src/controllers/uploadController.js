import pool from '../config/database.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Upload file
// @route   POST /api/upload
// @access  Private
export const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                error: 'No file uploaded',
                message: 'Please select a file to upload'
            });
        }

        const { encounterId, description } = req.body;

        // Get file details
        const fileName = req.file.filename;
        const originalName = req.file.originalname;
        const fileType = req.file.mimetype;
        const fileSize = req.file.size;
        const filePath = req.file.path;

        // Generate file URL (relative to server)
        const fileUrl = `/uploads/${fileName}`;

        if (encounterId) {
            // Validate encounter exists
            const encounterCheck = await pool.query(
                'SELECT id FROM encounters WHERE id = $1',
                [encounterId]
            );

            if (encounterCheck.rows.length === 0) {
                return res.status(404).json({
                    error: 'Encounter not found'
                });
            }

            // Store file reference in database
            const query = `
                INSERT INTO attachments (encounter_id, name, type, url, size, uploaded_by, description)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *
            `;

            const result = await pool.query(query, [
                encounterId,
                originalName,
                fileType,
                fileUrl,
                fileSize,
                req.user.id,
                description || null
            ]);

            const attachment = result.rows[0];

            // Log audit event
            await pool.query(`
                INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, new_value, ip_address)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
                req.user.id,
                'create',
                'attachment',
                attachment.id,
                `Uploaded file ${originalName} for encounter ${encounterId}`,
                JSON.stringify({ fileName: originalName, fileSize, fileType }),
                req.ip
            ]);

            return res.status(201).json({
                id: attachment.id,
                name: attachment.name,
                type: attachment.type,
                url: attachment.url,
                size: attachment.size,
                uploadedBy: attachment.uploaded_by,
                uploadedAt: attachment.uploaded_at,
                message: 'File uploaded successfully'
            });
        }

        // If no encounterId, just return file info (standalone upload)
        res.status(201).json({
            fileName: originalName,
            fileType,
            fileUrl,
            fileSize,
            uploadedAt: new Date().toISOString(),
            message: 'File uploaded successfully'
        });
    } catch (error) {
        console.error('Upload file error:', error);

        if (error.code === '23503') {
            return res.status(404).json({
                error: 'Referenced record not found',
                details: error.detail
            });
        }

        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'File upload failed'
        });
    }
};