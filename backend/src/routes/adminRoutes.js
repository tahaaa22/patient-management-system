import express from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { getDashboardMetrics } from '../controllers/adminController.js';

const router = express.Router();

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get dashboard metrics
 *     description: Retrieve admin dashboard statistics (Admin only)
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Dashboard metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalUsers:
 *                   type: integer
 *                 totalPatients:
 *                   type: integer
 *                 activeEncounters:
 *                   type: integer
 *                 pendingQMSIssues:
 *                   type: integer
 *                 criticalLabs:
 *                   type: integer
 *                 pendingConsents:
 *                   type: integer
 *                 todayAppointments:
 *                   type: integer
 *                 recentActivity:
 *                   type: integer
 *                 timestamp:
 *                   type: string
 *       403:
 *         description: Insufficient permissions
 */
router.get('/dashboard', authenticateToken, authorizeRoles('admin'), getDashboardMetrics);

export default router;
