import { validationResult } from 'express-validator';
import pool from '../config/database.js';

// @desc    Get audit logs
// @route   GET /api/audit
// @access  Private (Admin only)
export const getAuditLogs = async (req, res) => {
    try {
        const {
            user,
            patient,
            action,
            entityType,
            from,
            to,
            page = 1,
            limit = 50
        } = req.query;

        const offset = (page - 1) * limit;

        let query = `
            SELECT 
                al.id, al.user_id, al.user_name, al.action, al.entity_type,
                al.entity_id, al.description, al.old_value, al.new_value,
                al.ip_address, al.timestamp,
                u.first_name || ' ' || u.last_name as user_full_name,
                COUNT(*) OVER() as total_count
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE 1=1
        `;

        const params = [];
        let paramCount = 1;

        if (user) {
            // Check if user is a valid UUID or a name search string
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (uuidRegex.test(user)) {
                query += ` AND al.user_id = $${paramCount}`;
                params.push(user);
            } else {
                query += ` AND (al.user_name ILIKE $${paramCount} OR u.first_name ILIKE $${paramCount} OR u.last_name ILIKE $${paramCount})`;
                params.push(`%${user}%`);
            }
            paramCount++;
        }

        if (patient) {
            // Check if patient is a valid UUID or a name/ID search string
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (uuidRegex.test(patient)) {
                query += ` AND al.entity_type = 'patient' AND al.entity_id = $${paramCount}`;
                params.push(patient);
            } else {
                query += ` AND al.entity_type = 'patient' AND al.entity_id IN (
                    SELECT id FROM patients 
                    WHERE first_name ILIKE $${paramCount} 
                    OR last_name ILIKE $${paramCount} 
                    OR national_id ILIKE $${paramCount}
                )`;
                params.push(`%${patient}%`);
            }
            paramCount++;
        }

        if (action) {
            query += ` AND al.action = $${paramCount}`;
            params.push(action);
            paramCount++;
        }

        if (entityType) {
            query += ` AND al.entity_type = $${paramCount}`;
            params.push(entityType);
            paramCount++;
        }

        if (from) {
            query += ` AND al.timestamp >= $${paramCount}`;
            params.push(from);
            paramCount++;
        }

        if (to) {
            query += ` AND al.timestamp <= $${paramCount}`;
            params.push(to);
            paramCount++;
        }

        query += ` ORDER BY al.timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        const logs = result.rows.map(log => ({
            id: log.id,
            userId: log.user_id,
            userName: log.user_full_name || log.user_name,
            action: log.action,
            entityType: log.entity_type,
            entityId: log.entity_id,
            description: log.description,
            oldValue: log.old_value,
            newValue: log.new_value,
            ipAddress: log.ip_address,
            timestamp: log.timestamp
        }));

        const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

        res.json({
            logs,
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('Get audit logs error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};