import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import {
    createConsent,
    getConsentById,
    getPatientConsents,
    getAllConsents,
    revokeConsent
} from '../controllers/consentController.js';

const router = express.Router();

/**
 * @swagger
 * /api/consents:
 *   get:
 *     summary: Get all consents
 *     description: Retrieve all consent records
 *     tags: [Consents]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Maximum number of consents to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *         description: Number of consents to skip
 *     responses:
 *       200:
 *         description: List of consents
 */
router.get('/', authenticateToken, getAllConsents);

/**
 * @swagger
 * /api/consents:
 *   post:
 *     summary: Create consent record
 *     description: Create a new patient consent
 *     tags: [Consents]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - patientId
 *               - type
 *               - scope
 *               - signerName
 *             properties:
 *               patientId:
 *                 type: string
 *                 format: uuid
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *               type:
 *                 type: string
 *                 enum: [treatment, research, data-sharing, imaging]
 *                 example: treatment
 *               scope:
 *                 type: string
 *                 enum: [full, limited]
 *                 example: full
 *               signedDate:
 *                 type: string
 *                 format: date
 *                 example: "2025-12-16"
 *               expiryDate:
 *                 type: string
 *                 format: date
 *                 example: "2026-12-16"
 *               signerName:
 *                 type: string
 *                 example: John Doe
 *                 minLength: 1
 *               documentUrl:
 *                 type: string
 *                 format: uri
 *                 example: https://example.com/consent-doc.pdf
 *               notes:
 *                 type: string
 *                 example: Patient fully informed and agreed
 *     responses:
 *       201:
 *         description: Consent created
 *       404:
 *         description: Patient not found
 */
router.post('/', authenticateToken, authorizeRoles('admin', 'clinician'), createConsent);

/**
 * @swagger
 * /api/consents/{id}:
 *   get:
 *     summary: Get consent by ID
 *     description: Retrieve consent details
 *     tags: [Consents]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Consent details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Consent'
 *       404:
 *         description: Consent not found
 */
router.get('/:id', authenticateToken, getConsentById);

/**
 * @swagger
 * /api/consents/{id}/revoke:
 *   put:
 *     summary: Revoke consent
 *     description: Mark consent as revoked
 *     tags: [Consents]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Consent revoked
 *       404:
 *         description: Consent not found
 */
router.put('/:id/revoke', authenticateToken, authorizeRoles('admin', 'clinician'), revokeConsent);

export default router;
