import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
    getAllLabResults,
    getPatientLabResults,
    createLabResult,
    getLabResultById
} from '../controllers/labController.js';

const router = express.Router();

/**
 * @swagger
 * /api/labs:
 *   get:
 *     summary: Get all lab results
 *     description: Retrieve all lab results with pagination
 *     tags: [Labs]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: List of lab results
 */
router.get('/', authenticateToken, getAllLabResults);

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
