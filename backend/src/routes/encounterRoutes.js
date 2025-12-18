import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
    getAllEncounters,
    createEncounter,
    getEncounterById,
    getPatientEncounters
} from '../controllers/encounterController.js';

const router = express.Router();

/**
 * @swagger
 * /api/encounters:
 *   get:
 *     summary: Get all encounters
 *     description: Retrieve all encounters with pagination
 *     tags: [Encounters]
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
 *         description: List of encounters
 */
router.get('/', authenticateToken, getAllEncounters);

/**
 * @swagger
 * /api/encounters/{id}:
 *   get:
 *     summary: Get encounter by ID
 *     description: Retrieve detailed encounter information
 *     tags: [Encounters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Encounter details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Encounter'
 *       404:
 *         description: Encounter not found
 */
router.get('/:id', authenticateToken, getEncounterById);

export default router;