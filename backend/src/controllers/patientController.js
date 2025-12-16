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

// @desc    Get all patients (paginated)
// @route   GET /api/patients
// @access  Private
export const getPatients = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '' } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT 
                p.id, p.national_id, p.first_name, p.last_name, p.date_of_birth, 
                p.gender, p.email, p.phone, p.consent_status, p.status,
                p.address_street, p.address_city, p.address_state, p.address_postal_code, p.address_country,
                p.created_at, p.updated_at,
                COUNT(*) OVER() as total_count
            FROM patients p
            WHERE p.status != 'inactive'
        `;

        const params = [];

        if (search) {
            query += ` AND (
                p.first_name ILIKE $1 OR 
                p.last_name ILIKE $1 OR 
                p.national_id ILIKE $1 OR
                p.email ILIKE $1
            )`;
            params.push(`%${search}%`);
        }

        query += ` ORDER BY p.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        const patients = result.rows.map(row => ({
            id: row.id,
            nationalId: row.national_id,
            firstName: row.first_name,
            lastName: row.last_name,
            dateOfBirth: row.date_of_birth,
            gender: row.gender,
            email: row.email,
            phone: row.phone,
            address: {
                street: row.address_street,
                city: row.address_city,
                state: row.address_state,
                postalCode: row.address_postal_code,
                country: row.address_country
            },
            consentStatus: row.consent_status,
            status: row.status,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        }));

        const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

        res.json({
            patients,
            total,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(total / limit)
        });
    } catch (error) {
        console.error('Get patients error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Get patient by ID
// @route   GET /api/patients/:id
// @access  Private
export const getPatientById = async (req, res) => {
    try {
        const { id } = req.params;

        const patientQuery = `
            SELECT 
                p.id, p.national_id, p.first_name, p.last_name, p.date_of_birth, 
                p.gender, p.email, p.phone, p.consent_status, p.status,
                p.address_street, p.address_city, p.address_state, p.address_postal_code, p.address_country,
                p.created_at, p.updated_at, p.created_by
            FROM patients p
            WHERE p.id = $1
        `;

        const patientResult = await pool.query(patientQuery, [id]);

        if (patientResult.rows.length === 0) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const patient = patientResult.rows[0];

        // Get emergency contacts
        const contactsQuery = `
            SELECT id, name, relationship, phone
            FROM emergency_contacts
            WHERE patient_id = $1
        `;
        const contactsResult = await pool.query(contactsQuery, [id]);

        // Log audit
        await logAudit(
            req.user.id,
            'view',
            'patient',
            id,
            `User viewed patient ${patient.first_name} ${patient.last_name}`,
            null,
            null,
            req.ip
        );

        res.json({
            id: patient.id,
            nationalId: patient.national_id,
            firstName: patient.first_name,
            lastName: patient.last_name,
            dateOfBirth: patient.date_of_birth,
            gender: patient.gender,
            email: patient.email,
            phone: patient.phone,
            address: {
                street: patient.address_street,
                city: patient.address_city,
                state: patient.address_state,
                postalCode: patient.address_postal_code,
                country: patient.address_country
            },
            emergencyContacts: contactsResult.rows.map(c => ({
                id: c.id,
                name: c.name,
                relationship: c.relationship,
                phone: c.phone
            })),
            consentStatus: patient.consent_status,
            status: patient.status,
            createdAt: patient.created_at,
            updatedAt: patient.updated_at,
            createdBy: patient.created_by
        });
    } catch (error) {
        console.error('Get patient error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Create new patient
// @route   POST /api/patients
// @access  Private
export const createPatient = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            nationalId,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            email,
            phone,
            address,
            emergencyContacts = []
        } = req.body;

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Insert patient
            const patientQuery = `
                INSERT INTO patients (
                    national_id, first_name, last_name, date_of_birth, gender,
                    email, phone, address_street, address_city, address_state,
                    address_postal_code, address_country, created_by
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                RETURNING *
            `;

            const patientResult = await client.query(patientQuery, [
                nationalId,
                firstName,
                lastName,
                dateOfBirth,
                gender,
                email,
                phone,
                address?.street || null,
                address?.city || null,
                address?.state || null,
                address?.postalCode || null,
                address?.country || null,
                req.user.id
            ]);

            const patient = patientResult.rows[0];

            // Insert emergency contacts
            const insertedContacts = [];
            for (const contact of emergencyContacts) {
                const contactQuery = `
                    INSERT INTO emergency_contacts (patient_id, name, relationship, phone)
                    VALUES ($1, $2, $3, $4)
                    RETURNING *
                `;
                const contactResult = await client.query(contactQuery, [
                    patient.id,
                    contact.name,
                    contact.relationship,
                    contact.phone
                ]);
                insertedContacts.push(contactResult.rows[0]);
            }

            // Log audit
            await client.query(`
                INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, new_value, ip_address)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
                req.user.id,
                'create',
                'patient',
                patient.id,
                `Created patient ${firstName} ${lastName}`,
                JSON.stringify({ nationalId, firstName, lastName }),
                req.ip
            ]);

            await client.query('COMMIT');

            res.status(201).json({
                id: patient.id,
                nationalId: patient.national_id,
                firstName: patient.first_name,
                lastName: patient.last_name,
                dateOfBirth: patient.date_of_birth,
                gender: patient.gender,
                email: patient.email,
                phone: patient.phone,
                address: {
                    street: patient.address_street,
                    city: patient.address_city,
                    state: patient.address_state,
                    postalCode: patient.address_postal_code,
                    country: patient.address_country
                },
                emergencyContacts: insertedContacts.map(c => ({
                    id: c.id,
                    name: c.name,
                    relationship: c.relationship,
                    phone: c.phone
                })),
                consentStatus: patient.consent_status,
                status: patient.status,
                createdAt: patient.created_at
            });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Create patient error:', error);

        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Patient with this national ID already exists',
                details: error.detail
            });
        }
        if (error.code === '23514') {
            return res.status(400).json({
                error: 'Invalid data - constraint violation',
                constraint: error.constraint,
                details: error.detail
            });
        }

        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
        });
    }
};

// @desc    Update patient
// @route   PUT /api/patients/:id
// @access  Private
export const updatePatient = async (req, res) => {
    try {
        const { id } = req.params;
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        // Get old patient data for audit
        const oldDataQuery = 'SELECT * FROM patients WHERE id = $1';
        const oldDataResult = await pool.query(oldDataQuery, [id]);

        if (oldDataResult.rows.length === 0) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const oldData = oldDataResult.rows[0];

        const {
            nationalId,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            email,
            phone,
            address,
            status
        } = req.body;

        const updateQuery = `
            UPDATE patients
            SET 
                national_id = COALESCE($1, national_id),
                first_name = COALESCE($2, first_name),
                last_name = COALESCE($3, last_name),
                date_of_birth = COALESCE($4, date_of_birth),
                gender = COALESCE($5, gender),
                email = COALESCE($6, email),
                phone = COALESCE($7, phone),
                address_street = COALESCE($8, address_street),
                address_city = COALESCE($9, address_city),
                address_state = COALESCE($10, address_state),
                address_postal_code = COALESCE($11, address_postal_code),
                address_country = COALESCE($12, address_country),
                status = COALESCE($13, status),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $14
            RETURNING *
        `;

        const result = await pool.query(updateQuery, [
            nationalId,
            firstName,
            lastName,
            dateOfBirth,
            gender,
            email,
            phone,
            address?.street,
            address?.city,
            address?.state,
            address?.postalCode,
            address?.country,
            status,
            id
        ]);

        const patient = result.rows[0];

        // Log audit
        await logAudit(
            req.user.id,
            'update',
            'patient',
            id,
            `Updated patient ${patient.first_name} ${patient.last_name}`,
            JSON.stringify(oldData),
            JSON.stringify(patient),
            req.ip
        );

        res.json({
            id: patient.id,
            nationalId: patient.national_id,
            firstName: patient.first_name,
            lastName: patient.last_name,
            dateOfBirth: patient.date_of_birth,
            gender: patient.gender,
            email: patient.email,
            phone: patient.phone,
            address: {
                street: patient.address_street,
                city: patient.address_city,
                state: patient.address_state,
                postalCode: patient.address_postal_code,
                country: patient.address_country
            },
            status: patient.status,
            updatedAt: patient.updated_at
        });
    } catch (error) {
        console.error('Update patient error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Get patient version history
// @route   GET /api/patients/:id/versions
// @access  Private
export const getPatientVersions = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT 
                id, user_id, action, description, old_value, new_value, timestamp
            FROM audit_logs
            WHERE entity_type = 'patient' AND entity_id = $1
            ORDER BY timestamp DESC
        `;

        const result = await pool.query(query, [id]);

        res.json({
            patientId: id,
            versions: result.rows.map(row => ({
                id: row.id,
                userId: row.user_id,
                action: row.action,
                description: row.description,
                oldValue: row.old_value,
                newValue: row.new_value,
                timestamp: row.timestamp
            }))
        });
    } catch (error) {
        console.error('Get patient versions error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
