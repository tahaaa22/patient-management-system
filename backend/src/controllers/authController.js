import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import pool from '../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

// Generate access token
const generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );
};

// Generate refresh token
const generateRefreshToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email
        },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );
};

// Store refresh token in database
const storeRefreshToken = async (userId, refreshToken) => {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const query = `
    INSERT INTO refresh_tokens (user_id, token, expires_at)
    VALUES ($1, $2, $3)
    RETURNING id
  `;

    await pool.query(query, [userId, refreshToken, expiresAt]);
};

// Log audit event
const logAudit = async (userId, action, description, ipAddress) => {
    const query = `
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, description, ip_address)
    VALUES ($1, $2, $3, $4, $5, $6)
  `;

    await pool.query(query, [
        userId,
        action,
        'user',
        userId,
        description,
        ipAddress
    ]);
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
    try {
        // Validation
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;

        // Find user by email
        const userQuery = 'SELECT * FROM users WHERE email = $1 AND is_active = true';
        const userResult = await pool.query(userQuery, [email]);

        if (userResult.rows.length === 0) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        const user = userResult.rows[0];

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        // Update last login
        await pool.query(
            'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
            [user.id]
        );

        // Generate tokens
        const accessToken = generateAccessToken(user);
        const refreshToken = generateRefreshToken(user);

        // Store refresh token
        await storeRefreshToken(user.id, refreshToken);

        // Log audit event
        await logAudit(
            user.id,
            'login',
            `User ${user.email} logged in successfully`,
            req.ip
        );

        // Return tokens
        res.json({
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.first_name,
                lastName: user.last_name,
                role: user.role,
                avatar: user.avatar_url
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred during login'
        });
    }
};

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
export const refresh = async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(401).json({
                error: 'Refresh token required'
            });
        }

        // Verify refresh token
        let decoded;
        try {
            decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        } catch (err) {
            return res.status(403).json({
                error: 'Invalid or expired refresh token'
            });
        }

        // Check if refresh token exists in database and is not revoked
        const tokenQuery = `
      SELECT * FROM refresh_tokens 
      WHERE token = $1 AND user_id = $2 AND revoked = false AND expires_at > NOW()
    `;
        const tokenResult = await pool.query(tokenQuery, [refreshToken, decoded.id]);

        if (tokenResult.rows.length === 0) {
            return res.status(403).json({
                error: 'Invalid or expired refresh token'
            });
        }

        // Get user details
        const userQuery = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
        const userResult = await pool.query(userQuery, [decoded.id]);

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        const user = userResult.rows[0];

        // Generate new access token
        const accessToken = generateAccessToken(user);

        res.json({
            accessToken
        });

    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
    try {
        // Revoke all refresh tokens for this user
        const query = `
      UPDATE refresh_tokens 
      SET revoked = true 
      WHERE user_id = $1 AND revoked = false
    `;
        await pool.query(query, [req.user.id]);

        // Log audit event
        await logAudit(
            req.user.id,
            'logout',
            `User ${req.user.email} logged out`,
            req.ip
        );

        res.json({
            message: 'Logged out successfully'
        });

    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
};

// @desc    Get current user info
// @route   GET /api/auth/me
// @access  Private
export const getCurrentUser = async (req, res) => {
    try {
        const query = `
      SELECT id, email, first_name, last_name, role, avatar_url, created_at, last_login
      FROM users 
      WHERE id = $1 AND is_active = true
    `;
        const result = await pool.query(query, [req.user.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        const user = result.rows[0];

        res.json({
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            role: user.role,
            avatar: user.avatar_url,
            createdAt: user.created_at,
            lastLogin: user.last_login
        });

    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
};
