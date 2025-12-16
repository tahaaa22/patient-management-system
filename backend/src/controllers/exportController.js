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

// @desc    Export patient data as FHIR
// @route   GET /api/export/patient/:id
// @access  Private
export const exportPatientFHIR = async (req, res) => {
    try {
        const { id } = req.params;

        // Get patient data
        const patientQuery = 'SELECT * FROM patients WHERE id = $1';
        const patientResult = await pool.query(patientQuery, [id]);

        if (patientResult.rows.length === 0) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const patient = patientResult.rows[0];

        // Get emergency contacts
        const contactsQuery = 'SELECT * FROM emergency_contacts WHERE patient_id = $1';
        const contactsResult = await pool.query(contactsQuery, [id]);

        // Get encounters
        const encountersQuery = 'SELECT * FROM encounters WHERE patient_id = $1 ORDER BY date_time DESC';
        const encountersResult = await pool.query(encountersQuery, [id]);

        // Get consents
        const consentsQuery = 'SELECT * FROM consents WHERE patient_id = $1 ORDER BY signed_date DESC';
        const consentsResult = await pool.query(consentsQuery, [id]);

        // Build FHIR-like structure
        const fhirPatient = {
            resourceType: 'Patient',
            id: patient.id,
            meta: {
                versionId: '1',
                lastUpdated: patient.updated_at
            },
            identifier: [
                {
                    system: 'urn:oid:2.16.840.1.113883.4.1',
                    value: patient.national_id
                }
            ],
            active: patient.status === 'active',
            name: [
                {
                    use: 'official',
                    family: patient.last_name,
                    given: [patient.first_name]
                }
            ],
            telecom: [
                {
                    system: 'phone',
                    value: patient.phone,
                    use: 'mobile'
                }
            ],
            gender: patient.gender,
            birthDate: patient.date_of_birth,
            address: [
                {
                    use: 'home',
                    line: [patient.address_street],
                    city: patient.address_city,
                    state: patient.address_state,
                    postalCode: patient.address_postal_code,
                    country: patient.address_country
                }
            ],
            contact: contactsResult.rows.map(contact => ({
                relationship: [
                    {
                        text: contact.relationship
                    }
                ],
                name: {
                    text: contact.name
                },
                telecom: [
                    {
                        system: 'phone',
                        value: contact.phone
                    }
                ]
            })),
            encounters: encountersResult.rows.map(encounter => ({
                id: encounter.id,
                status: encounter.status,
                class: {
                    code: encounter.type
                },
                period: {
                    start: encounter.date_time
                }
            })),
            consents: consentsResult.rows.map(consent => ({
                id: consent.id,
                status: consent.status,
                scope: consent.scope,
                category: [
                    {
                        coding: [
                            {
                                code: consent.type
                            }
                        ]
                    }
                ],
                dateTime: consent.signed_date
            }))
        };

        // Log audit
        await logAudit(
            req.user.id,
            'export',
            'patient',
            id,
            `Exported patient data in FHIR format for patient ${patient.first_name} ${patient.last_name}`,
            null,
            null,
            req.ip
        );

        res.json(fhirPatient);
    } catch (error) {
        console.error('Export patient error:', error);

        if (error.code === '22P02') {
            return res.status(400).json({
                error: 'Invalid patient ID format',
                message: 'Patient ID must be a valid UUID'
            });
        }

        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'Export failed'
        });
    }
};