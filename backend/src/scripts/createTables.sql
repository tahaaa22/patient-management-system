-- Authentication & User Management Tables for MedTrack PDMS

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'clinician', 'data_manager', 'patient')),
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  revoked BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  user_name VARCHAR(200),
  action VARCHAR(50) NOT NULL CHECK (action IN ('create', 'update', 'delete', 'view', 'export', 'login', 'logout')),
  entity_type VARCHAR(50) NOT NULL CHECK (entity_type IN ('patient', 'encounter', 'lab', 'consent', 'user', 'system')),
  entity_id UUID,
  description TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  ip_address VARCHAR(50),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- Insert sample admin user (password: Admin123!)
-- Note: You should change this password after first login
INSERT INTO users (email, password_hash, first_name, last_name, role) 
VALUES (
  'admin@medtrack.health',
  '$2a$10$XqJV5P8yJg9Y0YHKk7KN0OYX8YKGmJ3TQnKGmJ3TQnKGmJ3TQnKGm',
  'Admin',
  'User',
  'admin'
) ON CONFLICT (email) DO NOTHING;

-- Insert sample clinician (password: Clinician123!)
INSERT INTO users (email, password_hash, first_name, last_name, role) 
VALUES (
  'clinician@medtrack.health',
  '$2a$10$XqJV5P8yJg9Y0YHKk7KN0OYX8YKGmJ3TQnKGmJ3TQnKGmJ3TQnKGm',
  'Dr. John',
  'Smith',
  'clinician'
) ON CONFLICT (email) DO NOTHING;

-- Insert sample data manager (password: DataMgr123!)
INSERT INTO users (email, password_hash, first_name, last_name, role) 
VALUES (
  'datamanager@medtrack.health',
  '$2a$10$XqJV5P8yJg9Y0YHKk7KN0OYX8YKGmJ3TQnKGmJ3TQnKGmJ3TQnKGm',
  'Emma',
  'Wilson',
  'data_manager'
) ON CONFLICT (email) DO NOTHING;
