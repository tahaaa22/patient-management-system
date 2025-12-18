import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

// Helper to generate Egyptian National IDs
const generateNationalId = (yearOfBirth) => {
    const century = yearOfBirth >= 2000 ? '3' : '2';
    const year = String(yearOfBirth).slice(-2).padStart(2, '0');
    const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
    const day = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
    const governorate = String(Math.floor(Math.random() * 27) + 1).padStart(2, '0');
    const sequence = String(Math.floor(Math.random() * 9000) + 1000);
    const checkDigit = Math.floor(Math.random() * 10);
    return `${century}${year}${month}${day}${governorate}${sequence}${checkDigit}`;
};

// Helper to generate Egyptian phone numbers
const generatePhone = () => {
    const prefixes = ['010', '011', '012', '015'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number = String(Math.floor(Math.random() * 90000000) + 10000000);
    return `${prefix}${number}`;
};

// Helper to generate random date
const randomDate = (start, end) => {
    return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const seedDatabase = async () => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        console.log('🌱 Starting database seeding...\n');

        // ============================================
        // 1. Seed Users
        // ============================================
        console.log('👥 Seeding users...');
        const adminPassword = await bcrypt.hash('Admin123!', 10);
        const clinicianPassword = await bcrypt.hash('Clinician123!', 10);
        const dataManagerPassword = await bcrypt.hash('DataMgr123!', 10);

        const users = [
            {
                email: 'admin@medtrack.health',
                password: adminPassword,
                firstName: 'Admin',
                lastName: 'User',
                role: 'admin'
            },
            {
                email: 'dr.ahmed@medtrack.health',
                password: clinicianPassword,
                firstName: 'Dr. Ahmed',
                lastName: 'Hassan',
                role: 'clinician'
            },
            {
                email: 'dr.sara@medtrack.health',
                password: clinicianPassword,
                firstName: 'Dr. Sara',
                lastName: 'Mohamed',
                role: 'clinician'
            },
            {
                email: 'dr.omar@medtrack.health',
                password: clinicianPassword,
                firstName: 'Dr. Omar',
                lastName: 'Ibrahim',
                role: 'clinician'
            },
            {
                email: 'datamanager@medtrack.health',
                password: dataManagerPassword,
                firstName: 'Mariam',
                lastName: 'Ali',
                role: 'data_manager'
            }
        ];

        const userIds = {};
        for (const user of users) {
            const result = await client.query(
                `INSERT INTO users (email, password_hash, first_name, last_name, role)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (email) DO UPDATE
                SET password_hash = EXCLUDED.password_hash
                RETURNING id, email, role`,
                [user.email, user.password, user.firstName, user.lastName, user.role]
            );
            userIds[user.email] = result.rows[0].id;
            console.log(`  ✅ ${user.firstName} ${user.lastName} (${user.role})`);
        }

        // ============================================
        // 2. Seed Patients
        // ============================================
        console.log('\n🏥 Seeding patients...');
        const egyptianFirstNames = ['Mohamed', 'Ahmed', 'Fatima', 'Aisha', 'Omar', 'Sara', 'Ali', 'Yasmin', 'Hassan', 'Zainab', 'Ibrahim', 'Mariam', 'Khaled', 'Nour', 'Amr'];
        const egyptianLastNames = ['Hassan', 'Mohamed', 'Ali', 'Ibrahim', 'Ahmed', 'Mahmoud', 'Salem', 'Farouk', 'Nasser', 'Sayed', 'Abdel Rahman', 'El-Sayed', 'Mostafa'];
        const cities = ['Cairo', 'Alexandria', 'Giza', 'Shubra El-Kheima', 'Port Said', 'Suez', 'Luxor', 'Mansoura', 'Tanta', 'Asyut'];
        const states = ['Cairo', 'Alexandria', 'Giza', 'Qalyubia', 'Port Said', 'Suez', 'Luxor', 'Dakahlia', 'Gharbia', 'Asyut'];

        const patientIds = [];
        for (let i = 0; i < 50; i++) {
            const firstName = egyptianFirstNames[Math.floor(Math.random() * egyptianFirstNames.length)];
            const lastName = egyptianLastNames[Math.floor(Math.random() * egyptianLastNames.length)];
            const gender = Math.random() > 0.5 ? 'male' : 'female';
            const yearOfBirth = Math.floor(Math.random() * 60) + 1940;
            const nationalId = generateNationalId(yearOfBirth);
            const phone = generatePhone();
            const city = cities[Math.floor(Math.random() * cities.length)];
            const state = states[Math.floor(Math.random() * states.length)];
            
            const address = {
                street: `${Math.floor(Math.random() * 100) + 1} ${['Mohamed Ali St', 'Tahrir St', 'Ramses St', 'Salah Salem St', 'El Nasr St'][Math.floor(Math.random() * 5)]}`,
                city: city,
                state: state,
                postalCode: String(Math.floor(Math.random() * 90000) + 10000),
                country: 'Egypt'
            };

            const emergencyContacts = [{
                name: egyptianFirstNames[Math.floor(Math.random() * egyptianFirstNames.length)] + ' ' + egyptianLastNames[Math.floor(Math.random() * egyptianLastNames.length)],
                relationship: ['spouse', 'parent', 'sibling', 'child'][Math.floor(Math.random() * 4)],
                phone: generatePhone()
            }];

            const consentStatus = ['active', 'pending', 'expired', 'revoked'][Math.floor(Math.random() * 4)];
            const status = Math.random() > 0.9 ? 'inactive' : 'active';

            const result = await client.query(
                `INSERT INTO patients (
                    national_id, first_name, last_name, date_of_birth, gender, email, phone,
                    address_street, address_city, address_state, address_postal_code, address_country,
                    consent_status, status, created_by
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
                RETURNING id`,
                [
                    nationalId,
                    firstName,
                    lastName,
                    new Date(yearOfBirth, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)),
                    gender,
                    Math.random() > 0.7 ? `${firstName.toLowerCase()}.${lastName.toLowerCase()}@email.com` : null,
                    phone,
                    address.street,
                    address.city,
                    address.state,
                    address.postalCode,
                    address.country,
                    consentStatus,
                    status,
                    userIds['datamanager@medtrack.health']
                ]
            );
            
            patientIds.push(result.rows[0].id);

            // Insert emergency contacts for this patient
            for (const contact of emergencyContacts) {
                await client.query(
                    `INSERT INTO emergency_contacts (patient_id, name, relationship, phone)
                    VALUES ($1, $2, $3, $4)`,
                    [result.rows[0].id, contact.name, contact.relationship, contact.phone]
                );
            }
        }
        console.log(`  ✅ Created ${patientIds.length} patients`);

        // ============================================
        // 3. Seed Consents
        // ============================================
        console.log('\n📝 Seeding consents...');
        const consentTypes = ['treatment', 'research', 'data-sharing', 'imaging'];
        const consentScopes = ['full', 'limited'];
        const consentStatuses = ['active', 'pending', 'expired', 'revoked'];
        
        let consentCount = 0;
        for (const patientId of patientIds.slice(0, 40)) {
            const numConsents = Math.floor(Math.random() * 3) + 1;
            
            for (let i = 0; i < numConsents; i++) {
                const signedDate = randomDate(new Date(2023, 0, 1), new Date());
                const expiryDate = Math.random() > 0.3 ? new Date(signedDate.getTime() + (365 * 24 * 60 * 60 * 1000)) : null;
                const status = consentStatuses[Math.floor(Math.random() * consentStatuses.length)];
                
                await client.query(
                    `INSERT INTO consents (
                        patient_id, type, scope, signed_date, expiry_date, signer_name, status, notes
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [
                        patientId,
                        consentTypes[Math.floor(Math.random() * consentTypes.length)],
                        consentScopes[Math.floor(Math.random() * consentScopes.length)],
                        signedDate,
                        expiryDate,
                        egyptianFirstNames[Math.floor(Math.random() * egyptianFirstNames.length)] + ' ' + egyptianLastNames[Math.floor(Math.random() * egyptianLastNames.length)],
                        status,
                        Math.random() > 0.7 ? 'Patient signed consent form in person' : null
                    ]
                );
                consentCount++;
            }
        }
        console.log(`  ✅ Created ${consentCount} consents`);

        // ============================================
        // 4. Seed Encounters
        // ============================================
        console.log('\n🏥 Seeding encounters...');
        const encounterTypes = ['routine', 'emergency', 'follow-up', 'initial', 'procedure'];
        const encounterStatuses = ['completed', 'scheduled', 'in-progress', 'cancelled'];
        const clinicianEmails = ['dr.ahmed@medtrack.health', 'dr.sara@medtrack.health', 'dr.omar@medtrack.health'];
        
        const encounterIds = [];
        let encounterCount = 0;
        
        for (const patientId of patientIds.slice(0, 35)) {
            const numEncounters = Math.floor(Math.random() * 5) + 1;
            
            for (let i = 0; i < numEncounters; i++) {
                const clinicianEmail = clinicianEmails[Math.floor(Math.random() * clinicianEmails.length)];
                const dateTime = randomDate(new Date(2024, 0, 1), new Date());
                const type = encounterTypes[Math.floor(Math.random() * encounterTypes.length)];
                const status = encounterStatuses[Math.floor(Math.random() * encounterStatuses.length)];
                
                const clinicianResult = await client.query(
                    'SELECT first_name, last_name FROM users WHERE id = $1',
                    [userIds[clinicianEmail]]
                );
                const clinicianName = `${clinicianResult.rows[0].first_name} ${clinicianResult.rows[0].last_name}`;
                
                const notes = [
                    'Patient presented with mild symptoms. Prescribed medication and advised rest.',
                    'Follow-up appointment. Patient showing improvement.',
                    'Routine checkup completed. All vitals normal.',
                    'Emergency consultation. Immediate treatment provided.',
                    'Initial consultation. Full medical history taken.'
                ][Math.floor(Math.random() * 5)];
                
                const result = await client.query(
                    `INSERT INTO encounters (
                        patient_id, clinician_id, clinician_name, date_time, type, status, notes
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    RETURNING id`,
                    [patientId, userIds[clinicianEmail], clinicianName, dateTime, type, status, notes]
                );
                
                encounterIds.push({ id: result.rows[0].id, patientId });
                encounterCount++;
            }
        }
        console.log(`  ✅ Created ${encounterCount} encounters`);

        // ============================================
        // 5. Seed Lab Results
        // ============================================
        console.log('\n🔬 Seeding lab results...');
        const labTests = [
            { name: 'Complete Blood Count (CBC)', unit: 'x10^9/L', refRange: '4.5-11.0', status: 'normal' },
            { name: 'Hemoglobin', unit: 'g/dL', refRange: '12.0-16.0', status: 'normal' },
            { name: 'Blood Glucose', unit: 'mg/dL', refRange: '70-100', status: 'normal' },
            { name: 'Cholesterol Total', unit: 'mg/dL', refRange: '<200', status: 'normal' },
            { name: 'Creatinine', unit: 'mg/dL', refRange: '0.7-1.3', status: 'normal' },
            { name: 'ALT (SGPT)', unit: 'U/L', refRange: '7-56', status: 'normal' },
            { name: 'AST (SGOT)', unit: 'U/L', refRange: '10-40', status: 'normal' },
            { name: 'TSH', unit: 'mIU/L', refRange: '0.4-4.0', status: 'normal' }
        ];
        
        let labCount = 0;
        for (const patientId of patientIds.slice(0, 30)) {
            const numTests = Math.floor(Math.random() * 8) + 3;
            
            for (let i = 0; i < numTests; i++) {
                const test = labTests[Math.floor(Math.random() * labTests.length)];
                const date = randomDate(new Date(2024, 0, 1), new Date());
                const value = (Math.random() * 100 + 50).toFixed(1);
                const clinicianEmail = clinicianEmails[Math.floor(Math.random() * clinicianEmails.length)];
                const status = ['normal', 'abnormal', 'critical'][Math.floor(Math.random() * 10) > 7 ? 1 : 0];
                
                await client.query(
                    `INSERT INTO lab_results (
                        patient_id, test_name, value, unit, reference_range, status, date, ordered_by
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [patientId, test.name, value, test.unit, test.refRange, status, date, userIds[clinicianEmail]]
                );
                labCount++;
            }
        }
        console.log(`  ✅ Created ${labCount} lab results`);

        // ============================================
        // 6. Seed Audit Logs
        // ============================================
        console.log('\n📊 Seeding audit logs...');
        const actions = ['create', 'update', 'view', 'export'];
        const entityTypes = ['patient', 'encounter', 'lab', 'consent'];
        
        let auditCount = 0;
        for (let i = 0; i < 100; i++) {
            const userEmail = Object.keys(userIds)[Math.floor(Math.random() * Object.keys(userIds).length)];
            const userId = userIds[userEmail];
            const action = actions[Math.floor(Math.random() * actions.length)];
            const entityType = entityTypes[Math.floor(Math.random() * entityTypes.length)];
            const timestamp = randomDate(new Date(2024, 0, 1), new Date());
            
            await client.query(
                `INSERT INTO audit_logs (
                    user_id, action, entity_type, description, timestamp, ip_address
                )
                VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    userId,
                    action,
                    entityType,
                    `${action.charAt(0).toUpperCase() + action.slice(1)} ${entityType}`,
                    timestamp,
                    `192.168.1.${Math.floor(Math.random() * 255)}`
                ]
            );
            auditCount++;
        }
        console.log(`  ✅ Created ${auditCount} audit logs`);

        await client.query('COMMIT');
        
        console.log('\n✨ Database seeding completed successfully!\n');
        console.log('📊 Summary:');
        console.log(`   Users:       ${Object.keys(userIds).length}`);
        console.log(`   Patients:    ${patientIds.length}`);
        console.log(`   Consents:    ${consentCount}`);
        console.log(`   Encounters:  ${encounterCount}`);
        console.log(`   Lab Results: ${labCount}`);
        console.log(`   Audit Logs:  ${auditCount}`);
        console.log('\n📝 Test credentials:');
        console.log('   Admin:        admin@medtrack.health / Admin123!');
        console.log('   Clinician:    dr.ahmed@medtrack.health / Clinician123!');
        console.log('   Data Manager: datamanager@medtrack.health / DataMgr123!\n');

        process.exit(0);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Seeding error:', error);
        process.exit(1);
    } finally {
        client.release();
    }
};

seedDatabase();
