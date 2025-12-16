import swaggerJsdoc from 'swagger-jsdoc';

const options = {
    definition: {
        openapi: '3.1.0',
        info: {
            title: 'MedTrack PDMS API',
            version: '1.0.0',
            description: 'REST API for the MedTrack Patient Data Management System (PDMS). Includes authentication, patient management, encounters, labs, consent management, QMS, audit logs, and export functionalities.',
            contact: {
                name: 'MedTrack API Support',
                email: 'support@medtrack.health'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Development server'
            }
        ],
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Enter your JWT token'
                }
            },
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'string',
                            example: 'Error message'
                        }
                    }
                },
                LoginRequest: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'admin@medtrack.health'
                        },
                        password: {
                            type: 'string',
                            minLength: 6,
                            example: 'Admin123!'
                        }
                    }
                },
                LoginResponse: {
                    type: 'object',
                    properties: {
                        accessToken: {
                            type: 'string',
                            example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                        },
                        refreshToken: {
                            type: 'string',
                            example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
                        },
                        user: {
                            type: 'object',
                            properties: {
                                id: { type: 'string', format: 'uuid' },
                                email: { type: 'string' },
                                firstName: { type: 'string' },
                                lastName: { type: 'string' },
                                role: { type: 'string', enum: ['admin', 'clinician', 'data_manager', 'patient'] },
                                avatar: { type: 'string', nullable: true }
                            }
                        }
                    }
                },
                User: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        email: { type: 'string', format: 'email' },
                        firstName: { type: 'string' },
                        lastName: { type: 'string' },
                        role: { type: 'string', enum: ['admin', 'clinician', 'data_manager', 'patient'] },
                        avatar: { type: 'string', nullable: true },
                        createdAt: { type: 'string', format: 'date-time' },
                        lastLogin: { type: 'string', format: 'date-time', nullable: true }
                    }
                },
                Patient: {
                    type: 'object',
                    required: ['firstName', 'lastName', 'dateOfBirth', 'gender'],
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        nationalId: { type: 'string' },
                        firstName: { type: 'string' },
                        lastName: { type: 'string' },
                        dateOfBirth: { type: 'string', format: 'date' },
                        gender: { type: 'string', enum: ['male', 'female', 'other', 'unknown'] },
                        email: { type: 'string', format: 'email', nullable: true },
                        phone: { type: 'string' },
                        address: {
                            type: 'object',
                            properties: {
                                street: { type: 'string' },
                                city: { type: 'string' },
                                state: { type: 'string' },
                                postalCode: { type: 'string' },
                                country: { type: 'string' }
                            }
                        },
                        consentStatus: { type: 'string', enum: ['active', 'pending', 'expired', 'revoked'] },
                        status: { type: 'string', enum: ['active', 'inactive', 'deceased'] },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    }
                },
                Encounter: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        patientId: { type: 'string', format: 'uuid' },
                        clinicianId: { type: 'string', format: 'uuid' },
                        clinicianName: { type: 'string' },
                        dateTime: { type: 'string', format: 'date-time' },
                        type: { type: 'string', enum: ['routine', 'emergency', 'follow-up', 'initial', 'procedure'] },
                        status: { type: 'string', enum: ['scheduled', 'in-progress', 'completed', 'cancelled'] },
                        notes: { type: 'string' },
                        vitals: {
                            type: 'object',
                            properties: {
                                bloodPressureSystolic: { type: 'integer' },
                                bloodPressureDiastolic: { type: 'integer' },
                                heartRate: { type: 'integer' },
                                temperature: { type: 'number', format: 'float' },
                                spO2: { type: 'integer' },
                                respiratoryRate: { type: 'integer' },
                                weight: { type: 'number', format: 'float' },
                                height: { type: 'number', format: 'float' }
                            }
                        }
                    }
                },
                Consent: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        patientId: { type: 'string', format: 'uuid' },
                        type: { type: 'string', enum: ['treatment', 'research', 'data-sharing', 'imaging'] },
                        scope: { type: 'string', enum: ['full', 'limited'] },
                        status: { type: 'string', enum: ['active', 'pending', 'expired', 'revoked'] },
                        signedDate: { type: 'string', format: 'date' },
                        expiryDate: { type: 'string', format: 'date', nullable: true },
                        signerName: { type: 'string' },
                        documentUrl: { type: 'string', nullable: true },
                        notes: { type: 'string', nullable: true }
                    }
                },
                AuditLog: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        userId: { type: 'string', format: 'uuid' },
                        userName: { type: 'string' },
                        action: { type: 'string', enum: ['create', 'update', 'delete', 'view', 'export', 'login', 'logout'] },
                        entityType: { type: 'string', enum: ['patient', 'encounter', 'lab', 'consent', 'user', 'system'] },
                        entityId: { type: 'string', format: 'uuid' },
                        description: { type: 'string' },
                        oldValue: { type: 'object', nullable: true },
                        newValue: { type: 'object', nullable: true },
                        ipAddress: { type: 'string', nullable: true },
                        timestamp: { type: 'string', format: 'date-time' }
                    }
                }
            }
        },
        security: [
            {
                BearerAuth: []
            }
        ],
        tags: [
            { name: 'Auth', description: 'Authentication endpoints' },
            { name: 'Patients', description: 'Patient management' },
            { name: 'Encounters', description: 'Medical encounters' },
            { name: 'Consents', description: 'Patient consent management' },
            { name: 'Audit', description: 'Audit logs' },
            { name: 'Admin', description: 'Admin operations' },
            { name: 'Export', description: 'Data export' },
            { name: 'Upload', description: 'File uploads' }
        ]
    },
    apis: ['./src/routes/*.js', './src/controllers/*.js']
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
