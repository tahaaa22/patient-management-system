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

// @desc    Get all encounters
// @route   GET /api/encounters
// @access  Private
export const getAllEncounters = async (req, res) => {
    try {
        const { limit = 50, offset = 0 } = req.query;

        const query = `
            SELECT 
                e.id, e.patient_id, e.clinician_id, e.clinician_name, e.date_time,
                e.type, e.status, e.notes, e.created_at, e.updated_at,
                p.first_name || ' ' || p.last_name as patient_name,
                p.national_id as patient_national_id
            FROM encounters e
            LEFT JOIN patients p ON e.patient_id = p.id
            ORDER BY e.date_time DESC
            LIMIT $1 OFFSET $2
        `;

        const countQuery = `SELECT COUNT(*) as total FROM encounters`;

        const [encounters, countResult] = await Promise.all([
            pool.query(query, [limit, offset]),
            pool.query(countQuery)
        ]);

        res.json({
            encounters: encounters.rows.map(e => ({
                id: e.id,
                patientId: e.patient_id,
                patientName: e.patient_name,
                patientNationalId: e.patient_national_id,
                clinicianId: e.clinician_id,
                clinicianName: e.clinician_name,
                dateTime: e.date_time,
                type: e.type,
                status: e.status,
                notes: e.notes,
                createdAt: e.created_at,
                updatedAt: e.updated_at
            })),
            total: parseInt(countResult.rows[0].total)
        });
    } catch (error) {
        console.error('Get all encounters error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Create encounter for patient
// @route   POST /api/patients/:id/encounters
// @access  Private
export const createEncounter = async (req, res) => {
    try {
        const { id: patientId } = req.params;
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const {
            dateTime,
            type,
            status,
            notes,
            vitals,
            diagnoses = [],
            medications = [],
            procedures = []
        } = req.body;

        // Verify patient exists
        const patientCheck = await pool.query('SELECT id FROM patients WHERE id = $1', [patientId]);
        if (patientCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Get clinician name
            const clinicianQuery = 'SELECT first_name, last_name FROM users WHERE id = $1';
            const clinicianResult = await client.query(clinicianQuery, [req.user.id]);
            const clinicianName = `${clinicianResult.rows[0].first_name} ${clinicianResult.rows[0].last_name}`;

            // Insert encounter
            const encounterQuery = `
                INSERT INTO encounters (
                    patient_id, clinician_id, clinician_name, date_time, type, status, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                RETURNING *
            `;

            const encounterResult = await client.query(encounterQuery, [
                patientId,
                req.user.id,
                clinicianName,
                dateTime || new Date(),
                type,
                status || 'scheduled',
                notes
            ]);

            const encounter = encounterResult.rows[0];

            // Insert vitals if provided
            let vitalsData = null;
            if (vitals) {
                const vitalsQuery = `
                    INSERT INTO vitals (
                        encounter_id, blood_pressure_systolic, blood_pressure_diastolic,
                        heart_rate, temperature, spo2, respiratory_rate, weight, height
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                    RETURNING *
                `;

                const vitalsResult = await client.query(vitalsQuery, [
                    encounter.id,
                    vitals.bloodPressureSystolic,
                    vitals.bloodPressureDiastolic,
                    vitals.heartRate,
                    vitals.temperature,
                    vitals.spO2,
                    vitals.respiratoryRate,
                    vitals.weight,
                    vitals.height
                ]);

                vitalsData = vitalsResult.rows[0];
            }

            // Insert diagnoses
            const diagnosesData = [];
            for (const diagnosis of diagnoses) {
                const diagnosisQuery = `
                    INSERT INTO diagnoses (encounter_id, code, description, status)
                    VALUES ($1, $2, $3, $4)
                    RETURNING *
                `;
                const diagnosisResult = await client.query(diagnosisQuery, [
                    encounter.id,
                    diagnosis.code,
                    diagnosis.description,
                    diagnosis.status || 'active'
                ]);
                diagnosesData.push(diagnosisResult.rows[0]);
            }

            // Insert medications
            const medicationsData = [];
            for (const medication of medications) {
                const medicationQuery = `
                    INSERT INTO medications (encounter_id, name, dosage, frequency, start_date, end_date)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING *
                `;
                const medicationResult = await client.query(medicationQuery, [
                    encounter.id,
                    medication.name,
                    medication.dosage,
                    medication.frequency,
                    medication.startDate,
                    medication.endDate
                ]);
                medicationsData.push(medicationResult.rows[0]);
            }

            // Insert procedures
            const proceduresData = [];
            for (const procedure of procedures) {
                const procedureQuery = `
                    INSERT INTO procedures (encounter_id, name, description)
                    VALUES ($1, $2, $3)
                    RETURNING *
                `;
                const procedureResult = await client.query(procedureQuery, [
                    encounter.id,
                    procedure.name || procedure,
                    procedure.description || null
                ]);
                proceduresData.push(procedureResult.rows[0]);
            }

            // Log audit
            await client.query(`
                INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, new_value, ip_address)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [
                req.user.id,
                'create',
                'encounter',
                encounter.id,
                `Created encounter for patient ${patientId}`,
                JSON.stringify({ type, status, dateTime }),
                req.ip
            ]);

            await client.query('COMMIT');

            res.status(201).json({
                id: encounter.id,
                patientId: encounter.patient_id,
                clinicianId: encounter.clinician_id,
                clinicianName: encounter.clinician_name,
                dateTime: encounter.date_time,
                type: encounter.type,
                status: encounter.status,
                notes: encounter.notes,
                vitals: vitalsData ? {
                    bloodPressureSystolic: vitalsData.blood_pressure_systolic,
                    bloodPressureDiastolic: vitalsData.blood_pressure_diastolic,
                    heartRate: vitalsData.heart_rate,
                    temperature: vitalsData.temperature,
                    spO2: vitalsData.spo2,
                    respiratoryRate: vitalsData.respiratory_rate,
                    weight: vitalsData.weight,
                    height: vitalsData.height
                } : null,
                diagnoses: diagnosesData.map(d => ({
                    id: d.id,
                    code: d.code,
                    description: d.description,
                    status: d.status
                })),
                medications: medicationsData.map(m => ({
                    id: m.id,
                    name: m.name,
                    dosage: m.dosage,
                    frequency: m.frequency,
                    startDate: m.start_date,
                    endDate: m.end_date
                })),
                procedures: proceduresData.map(p => ({
                    id: p.id,
                    name: p.name,
                    description: p.description
                })),
                createdAt: encounter.created_at
            });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Create encounter error:', error);

        // Handle specific database errors
        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Duplicate entry',
                details: error.detail
            });
        }
        if (error.code === '23514') {
            return res.status(400).json({
                error: 'Invalid data - constraint violation',
                constraint: error.constraint,
                details: error.detail,
                message: 'Check that all values match allowed types (e.g., encounter type must be: routine, emergency, follow-up, initial, or procedure)'
            });
        }
        if (error.code === '23503') {
            return res.status(404).json({
                error: 'Referenced record not found',
                details: error.detail
            });
        }

        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
        });
    }
};

// @desc    Get encounter by ID
// @route   GET /api/encounters/:id
// @access  Private
export const getEncounterById = async (req, res) => {
    try {
        const { id } = req.params;

        // Get encounter
        const encounterQuery = `
            SELECT * FROM encounters WHERE id = $1
        `;
        const encounterResult = await pool.query(encounterQuery, [id]);

        if (encounterResult.rows.length === 0) {
            return res.status(404).json({ error: 'Encounter not found' });
        }

        const encounter = encounterResult.rows[0];

        // Get vitals
        const vitalsQuery = 'SELECT * FROM vitals WHERE encounter_id = $1';
        const vitalsResult = await pool.query(vitalsQuery, [id]);

        // Get diagnoses
        const diagnosesQuery = 'SELECT * FROM diagnoses WHERE encounter_id = $1';
        const diagnosesResult = await pool.query(diagnosesQuery, [id]);

        // Get medications
        const medicationsQuery = 'SELECT * FROM medications WHERE encounter_id = $1';
        const medicationsResult = await pool.query(medicationsQuery, [id]);

        // Get procedures
        const proceduresQuery = 'SELECT * FROM procedures WHERE encounter_id = $1';
        const proceduresResult = await pool.query(proceduresQuery, [id]);

        // Get attachments
        const attachmentsQuery = 'SELECT * FROM attachments WHERE encounter_id = $1';
        const attachmentsResult = await pool.query(attachmentsQuery, [id]);

        // Log audit
        await logAudit(
            req.user.id,
            'view',
            'encounter',
            id,
            `Viewed encounter ${id}`,
            null,
            null,
            req.ip
        );

        const vitals = vitalsResult.rows[0];

        res.json({
            id: encounter.id,
            patientId: encounter.patient_id,
            clinicianId: encounter.clinician_id,
            clinicianName: encounter.clinician_name,
            dateTime: encounter.date_time,
            type: encounter.type,
            status: encounter.status,
            notes: encounter.notes,
            vitals: vitals ? {
                bloodPressureSystolic: vitals.blood_pressure_systolic,
                bloodPressureDiastolic: vitals.blood_pressure_diastolic,
                heartRate: vitals.heart_rate,
                temperature: vitals.temperature,
                spO2: vitals.spo2,
                respiratoryRate: vitals.respiratory_rate,
                weight: vitals.weight,
                height: vitals.height
            } : null,
            diagnoses: diagnosesResult.rows.map(d => ({
                id: d.id,
                code: d.code,
                description: d.description,
                status: d.status
            })),
            medications: medicationsResult.rows.map(m => ({
                id: m.id,
                name: m.name,
                dosage: m.dosage,
                frequency: m.frequency,
                startDate: m.start_date,
                endDate: m.end_date
            })),
            procedures: proceduresResult.rows.map(p => ({
                id: p.id,
                name: p.name,
                description: p.description
            })),
            attachments: attachmentsResult.rows.map(a => ({
                id: a.id,
                name: a.name,
                type: a.type,
                url: a.url,
                size: a.size,
                uploadedBy: a.uploaded_by,
                uploadedAt: a.uploaded_at
            })),
            createdAt: encounter.created_at,
            updatedAt: encounter.updated_at
        });
    } catch (error) {
        console.error('Get encounter error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// @desc    Get all encounters for a patient
// @route   GET /api/patients/:id/encounters
// @access  Private
export const getPatientEncounters = async (req, res) => {
    try {
        const { id: patientId } = req.params;

        // Validate UUID format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(patientId)) {
            return res.status(400).json({ error: 'Invalid patient ID format' });
        }

        const query = `
            SELECT 
                e.id, e.clinician_id, e.clinician_name, e.date_time, 
                e.type, e.status, e.notes, e.created_at
            FROM encounters e
            WHERE e.patient_id = $1
            ORDER BY e.date_time DESC
        `;

        const result = await pool.query(query, [patientId]);

        res.json({
            patientId,
            encounters: result.rows.map(e => ({
                id: e.id,
                clinicianId: e.clinician_id,
                clinicianName: e.clinician_name,
                dateTime: e.date_time,
                type: e.type,
                status: e.status,
                notes: e.notes,
                diagnoses: [],
                vitals: {},
                medications: [],
                createdAt: e.created_at
            }))
        });
    } catch (error) {
        console.error('Get patient encounters error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};