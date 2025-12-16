import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
    getPatientLabResults,
    createLabResult,
    getLabResultById
} from '../controllers/labController.js';

const router = express.Router();

/**
 * @swagger
 * /api/labs/{id}:
 *   get:
 *     summary: Get lab result by ID
 *     description: Retrieve detailed lab result information
 *     tags: [Labs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lab result details
 *       404:
 *         description: Lab result not found
 */
router.get('/:id', authenticateToken, getLabResultById);

export default router;
