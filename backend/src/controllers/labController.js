import { validationResult } from 'express-validator';
import pool from '../config/database.js';

// Helper function to log audit
const logAudit = async (userId, action, entityType, entityId, description, oldValue, newValue, ipAddress) => {
    const query = `
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, old_value, new_value, ip_address)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `;
    await pool.query(query, [userId, action, entityType, entityId, description, oldValue, newValue, ipAddress]);
};

// @desc    Get all lab results
// @route   GET /api/labs
// @access  Private
export const getAllLabResults = async (req, res) => {
    try {
        const { limit = 50, offset = 0 } = req.query;

        const query = `
            SELECT 
                lr.id, lr.patient_id, lr.test_name, lr.value, lr.unit, lr.reference_range,
                lr.status, lr.date, lr.ordered_by, lr.notes, lr.created_at,
                p.first_name || ' ' || p.last_name as patient_name,
                p.national_id as patient_national_id,
                u.first_name || ' ' || u.last_name as ordered_by_name
            FROM lab_results lr
            LEFT JOIN patients p ON lr.patient_id = p.id
            LEFT JOIN users u ON lr.ordered_by = u.id
            ORDER BY lr.date DESC
            LIMIT $1 OFFSET $2
        `;

        const countQuery = `SELECT COUNT(*) as total FROM lab_results`;

        const [labResults, countResult] = await Promise.all([
            pool.query(query, [limit, offset]),
            pool.query(countQuery)
        ]);

        res.json({
            labResults: labResults.rows.map(lr => ({
                id: lr.id,
                patientId: lr.patient_id,
                patientName: lr.patient_name,
                patientNationalId: lr.patient_national_id,
                testName: lr.test_name,
                value: lr.value,
                unit: lr.unit,
                referenceRange: lr.reference_range,
                status: lr.status,
                date: lr.date,
                orderedBy: lr.ordered_by,
                orderedByName: lr.ordered_by_name,
                notes: lr.notes,
                createdAt: lr.created_at
            })),
            total: parseInt(countResult.rows[0].total)
        });
    } catch (error) {
        console.error('Get all lab results error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Get all lab results for a patient
// @route   GET /api/patients/:id/labs
// @access  Private
export const getPatientLabResults = async (req, res) => {
    try {
        const { id: patientId } = req.params;

        // Validate UUID format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(patientId)) {
            return res.status(400).json({ error: 'Invalid patient ID format' });
        }

        const query = `
            SELECT 
                lr.id, lr.test_name, lr.value, lr.unit, lr.reference_range,
                lr.status, lr.date, lr.ordered_by, lr.notes, lr.created_at,
                u.first_name || ' ' || u.last_name as ordered_by_name
            FROM lab_results lr
            LEFT JOIN users u ON lr.ordered_by = u.id
            WHERE lr.patient_id = $1
            ORDER BY lr.date DESC
        `;

        const result = await pool.query(query, [patientId]);

        res.json({
            patientId,
            labResults: result.rows.map(lr => ({
                id: lr.id,
                testName: lr.test_name,
                value: lr.value,
                unit: lr.unit,
                referenceRange: lr.reference_range,
                status: lr.status,
                date: lr.date,
                orderedBy: lr.ordered_by,
                orderedByName: lr.ordered_by_name,
                notes: lr.notes,
                createdAt: lr.created_at
            }))
        });
    } catch (error) {
        console.error('Get lab results error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Create lab result for patient
// @route   POST /api/patients/:id/labs
// @access  Private
export const createLabResult = async (req, res) => {
    try {
        const { id: patientId } = req.params;
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            testName,
            value,
            unit,
            referenceRange,
            status,
            date,
            notes
        } = req.body;

        const query = `
            INSERT INTO lab_results (
                patient_id, test_name, value, unit, reference_range,
                status, date, ordered_by, notes
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;

        const result = await pool.query(query, [
            patientId,
            testName,
            value,
            unit,
            referenceRange,
            status,
            date || new Date(),
            req.user.id,
            notes
        ]);

        const labResult = result.rows[0];

        // Log audit
        await logAudit(
            req.user.id,
            'create',
            'lab',
            labResult.id,
            `Created lab result ${testName} for patient ${patientId}`,
            null,
            JSON.stringify({ testName, value, status }),
            req.ip
        );

        res.status(201).json({
            id: labResult.id,
            patientId: labResult.patient_id,
            testName: labResult.test_name,
            value: labResult.value,
            unit: labResult.unit,
            referenceRange: labResult.reference_range,
            status: labResult.status,
            date: labResult.date,
            orderedBy: labResult.ordered_by,
            notes: labResult.notes,
            createdAt: labResult.created_at
        });
    } catch (error) {
        console.error('Create lab result error:', error);

        if (error.code === '23514') {
            return res.status(400).json({
                error: 'Invalid data - constraint violation',
                constraint: error.constraint,
                details: error.detail
            });
        }
        if (error.code === '23503') {
            return res.status(404).json({
                error: 'Patient not found',
                details: error.detail
            });
        }

        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
        });
    }
};

// @desc    Get lab result by ID
// @route   GET /api/labs/:id
// @access  Private
export const getLabResultById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT 
                lr.*,
                u.first_name || ' ' || u.last_name as ordered_by_name
            FROM lab_results lr
            LEFT JOIN users u ON lr.ordered_by = u.id
            WHERE lr.id = $1
        `;

        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Lab result not found' });
        }

        const labResult = result.rows[0];

        res.json({
            id: labResult.id,
            patientId: labResult.patient_id,
            testName: labResult.test_name,
            value: labResult.value,
            unit: labResult.unit,
            referenceRange: labResult.reference_range,
            status: labResult.status,
            date: labResult.date,
            orderedBy: labResult.ordered_by,
            orderedByName: labResult.ordered_by_name,
            notes: labResult.notes,
            createdAt: labResult.created_at
        });
    } catch (error) {
        console.error('Get lab result error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
