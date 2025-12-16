import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { exportPatientFHIR } from '../controllers/exportController.js';

const router = express.Router();

/**
 * @swagger
 * /api/export/patient/{id}:
 *   get:
 *     summary: Export patient as FHIR
 *     description: Export patient data in FHIR format
 *     tags: [Export]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: FHIR patient resource
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 resourceType:
 *                   type: string
 *                   example: Patient
 *                 id:
 *                   type: string
 *       404:
 *         description: Patient not found
 */
router.get('/patient/:id', authenticateToken, authorizeRoles('admin'), exportPatientFHIR);

export default router;
