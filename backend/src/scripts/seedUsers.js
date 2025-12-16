import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const seedUsers = async () => {
    try {
        console.log('🌱 Seeding users...');

        // Hash passwords
        const adminPassword = await bcrypt.hash('Admin123!', 10);
        const clinicianPassword = await bcrypt.hash('Clinician123!', 10);
        const dataManagerPassword = await bcrypt.hash('DataMgr123!', 10);

        // Insert users
        const users = [
            {
                email: 'admin@medtrack.health',
                password: adminPassword,
                firstName: 'Admin',
                lastName: 'User',
                role: 'admin'
            },
            {
                email: 'clinician@medtrack.health',
                password: clinicianPassword,
                firstName: 'Dr. John',
                lastName: 'Smith',
                role: 'clinician'
            },
            {
                email: 'datamanager@medtrack.health',
                password: dataManagerPassword,
                firstName: 'Emma',
                lastName: 'Wilson',
                role: 'data_manager'
            }
        ];

        for (const user of users) {
            const query = `
        INSERT INTO users (email, password_hash, first_name, last_name, role)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (email) DO UPDATE
        SET password_hash = EXCLUDED.password_hash,
            first_name = EXCLUDED.first_name,
            last_name = EXCLUDED.last_name,
            role = EXCLUDED.role
        RETURNING id, email, role
      `;

            const result = await pool.query(query, [
                user.email,
                user.password,
                user.firstName,
                user.lastName,
                user.role
            ]);

            console.log(`✅ Created/Updated user: ${result.rows[0].email} (${result.rows[0].role})`);
        }

        console.log('\n✨ Seed complete!');
        console.log('\n📝 Test credentials:');
        console.log('   Admin:        admin@medtrack.health / Admin123!');
        console.log('   Clinician:    clinician@medtrack.health / Clinician123!');
        console.log('   Data Manager: datamanager@medtrack.health / DataMgr123!\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        process.exit(1);
    }
};

seedUsers();
