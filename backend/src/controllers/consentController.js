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

// @desc    Get all consents
// @route   GET /api/consents
// @access  Private
export const getAllConsents = async (req, res) => {
    try {
        const { limit = 50, offset = 0 } = req.query;

        const query = `
            SELECT * FROM consents
            ORDER BY signed_date DESC
            LIMIT $1 OFFSET $2
        `;

        const result = await pool.query(query, [parseInt(limit), parseInt(offset)]);

        res.json({
            consents: result.rows.map(c => ({
                id: c.id,
                patientId: c.patient_id,
                type: c.type,
                scope: c.scope,
                status: c.status,
                signedDate: c.signed_date,
                expiryDate: c.expiry_date,
                signerName: c.signer_name,
                documentUrl: c.document_url,
                notes: c.notes,
                createdAt: c.created_at
            })),
            total: result.rows.length
        });
    } catch (error) {
        console.error('Get all consents error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Get all consents for a patient
// @route   GET /api/patients/:id/consents
// @access  Private
export const getPatientConsents = async (req, res) => {
    try {
        const { id: patientId } = req.params;

        // Validate UUID format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(patientId)) {
            return res.status(400).json({ error: 'Invalid patient ID format' });
        }

        const query = `
            SELECT * FROM consents
            WHERE patient_id = $1
            ORDER BY signed_date DESC
        `;

        const result = await pool.query(query, [patientId]);

        res.json({
            patientId,
            consents: result.rows.map(c => ({
                id: c.id,
                patientId: c.patient_id,
                type: c.type,
                scope: c.scope,
                status: c.status,
                signedDate: c.signed_date,
                expiryDate: c.expiry_date,
                signerName: c.signer_name,
                documentUrl: c.document_url,
                notes: c.notes,
                createdAt: c.created_at
            }))
        });
    } catch (error) {
        console.error('Get consents error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Create consent record
// @route   POST /api/consents
// @access  Private
export const createConsent = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            patientId,
            type,
            scope,
            signedDate,
            expiryDate,
            signerName,
            documentUrl,
            notes
        } = req.body;

        // Verify patient exists
        const patientCheck = await pool.query('SELECT id FROM patients WHERE id = $1', [patientId]);
        if (patientCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const query = `
            INSERT INTO consents (
                patient_id, type, scope, signed_date, expiry_date,
                signer_name, document_url, notes, status
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `;

        const result = await pool.query(query, [
            patientId,
            type,
            scope,
            signedDate || new Date(),
            expiryDate,
            signerName,
            documentUrl,
            notes,
            'active'
        ]);

        const consent = result.rows[0];

        // Update patient consent status
        await pool.query(
            'UPDATE patients SET consent_status = $1 WHERE id = $2',
            ['active', patientId]
        );

        // Log audit
        await logAudit(
            req.user.id,
            'create',
            'consent',
            consent.id,
            `Created ${type} consent for patient ${patientId}`,
            null,
            JSON.stringify({ type, scope, status: 'active' }),
            req.ip
        );

        res.status(201).json({
            id: consent.id,
            patientId: consent.patient_id,
            type: consent.type,
            scope: consent.scope,
            status: consent.status,
            signedDate: consent.signed_date,
            expiryDate: consent.expiry_date,
            signerName: consent.signer_name,
            documentUrl: consent.document_url,
            notes: consent.notes,
            createdAt: consent.created_at
        });
    } catch (error) {
        console.error('Create consent error:', error);

        if (error.code === '23514') {
            return res.status(400).json({
                error: 'Invalid data - constraint violation',
                constraint: error.constraint,
                details: error.detail,
                message: 'Check that type is one of: treatment, research, data-sharing, imaging and scope is: full or limited'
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

// @desc    Get consent by ID
// @route   GET /api/consents/:id
// @access  Private
export const getConsentById = async (req, res) => {
    try {
        const { id } = req.params;

        const query = 'SELECT * FROM consents WHERE id = $1';
        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Consent not found' });
        }

        const consent = result.rows[0];

        res.json({
            id: consent.id,
            patientId: consent.patient_id,
            type: consent.type,
            scope: consent.scope,
            status: consent.status,
            signedDate: consent.signed_date,
            expiryDate: consent.expiry_date,
            signerName: consent.signer_name,
            documentUrl: consent.document_url,
            notes: consent.notes,
            createdAt: consent.created_at,
            updatedAt: consent.updated_at
        });
    } catch (error) {
        console.error('Get consent error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Revoke consent
// @route   PUT /api/consents/:id/revoke
// @access  Private
export const revokeConsent = async (req, res) => {
    try {
        const { id } = req.params;

        const oldDataQuery = 'SELECT * FROM consents WHERE id = $1';
        const oldDataResult = await pool.query(oldDataQuery, [id]);

        if (oldDataResult.rows.length === 0) {
            return res.status(404).json({ error: 'Consent not found' });
        }

        const oldData = oldDataResult.rows[0];

        const query = `
            UPDATE consents
            SET status = 'revoked', updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `;

        const result = await pool.query(query, [id]);
        const consent = result.rows[0];

        // Log audit
        await logAudit(
            req.user.id,
            'update',
            'consent',
            id,
            `Revoked consent ${id}`,
            JSON.stringify(oldData),
            JSON.stringify(consent),
            req.ip
        );

        res.json({
            id: consent.id,
            status: consent.status,
            updatedAt: consent.updated_at
        });
    } catch (error) {
        console.error('Revoke consent error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
