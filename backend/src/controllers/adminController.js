import { validationResult } from 'express-validator';
import pool from '../config/database.js';

// @desc    Get admin dashboard metrics
// @route   GET /api/admin/dashboard
// @access  Private (Admin only)
export const getDashboardMetrics = async (req, res) => {
    try {
        // Get total users
        const usersQuery = 'SELECT COUNT(*) as count FROM users WHERE is_active = true';
        const usersResult = await pool.query(usersQuery);
        const totalUsers = parseInt(usersResult.rows[0].count);

        // Get total patients
        const patientsQuery = 'SELECT COUNT(*) as count FROM patients WHERE status = \'active\'';
        const patientsResult = await pool.query(patientsQuery);
        const totalPatients = parseInt(patientsResult.rows[0].count);

        // Get active encounters (today)
        const encountersQuery = `
            SELECT COUNT(*) as count 
            FROM encounters 
            WHERE status = 'in-progress' OR status = 'scheduled'
        `;
        const encountersResult = await pool.query(encountersQuery);
        const activeEncounters = parseInt(encountersResult.rows[0].count);

        // Get pending data issues (QMS)
        const issuesQuery = 'SELECT COUNT(*) as count FROM data_issues WHERE status = \'open\'';
        const issuesResult = await pool.query(issuesQuery);
        const pendingQMSIssues = parseInt(issuesResult.rows[0].count);

        // Get critical lab results
        const labsQuery = 'SELECT COUNT(*) as count FROM lab_results WHERE status = \'critical\'';
        const labsResult = await pool.query(labsQuery);
        const criticalLabs = parseInt(labsResult.rows[0].count);

        // Get pending consents
        const consentsQuery = 'SELECT COUNT(*) as count FROM patients WHERE consent_status = \'pending\'';
        const consentsResult = await pool.query(consentsQuery);
        const pendingConsents = parseInt(consentsResult.rows[0].count);

        // Get today's encounters
        const todayEncountersQuery = `
            SELECT COUNT(*) as count 
            FROM encounters 
            WHERE DATE(date_time) = CURRENT_DATE
        `;
        const todayEncountersResult = await pool.query(todayEncountersQuery);
        const todayAppointments = parseInt(todayEncountersResult.rows[0].count);

        // Get recent activity (last 7 days audit logs count)
        const activityQuery = `
            SELECT COUNT(*) as count 
            FROM audit_logs 
            WHERE timestamp >= NOW() - INTERVAL '7 days'
        `;
        const activityResult = await pool.query(activityQuery);
        const recentActivity = parseInt(activityResult.rows[0].count);

        res.json({
            totalUsers,
            totalPatients,
            activeEncounters,
            pendingQMSIssues,
            criticalLabs,
            pendingConsents,
            todayAppointments,
            recentActivity,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Get dashboard metrics error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};