import express from 'express';
import { body } from 'express-validator';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import {
    getPatients,
    getPatientById,
    createPatient,
    updatePatient,
    getPatientVersions
} from '../controllers/patientController.js';

const router = express.Router();

// Validation rules
const patientValidation = [
    body('nationalId')
        .matches(/^[23]\d{13}$/)
        .withMessage('National ID must be 14 digits starting with 2 or 3'),
    body('email')
        .optional({ nullable: true })
        .isEmail()
        .normalizeEmail()
        .withMessage('Must be a valid email address'),
    body('phone')
        .matches(/^(010|011|012|015)\d{8}$/)
        .withMessage('Phone must be 11 digits starting with 010, 011, 012, or 015'),
    body('firstName')
        .notEmpty()
        .trim()
        .withMessage('First name is required'),
    body('lastName')
        .notEmpty()
        .trim()
        .withMessage('Last name is required'),
    body('dateOfBirth')
        .isISO8601()
        .withMessage('Date of birth must be a valid date'),
    body('gender')
        .isIn(['male', 'female'])
        .withMessage('Gender must be male, female')
];

const patientUpdateValidation = [
    body('nationalId')
        .optional()
        .matches(/^[23]\d{13}$/)
        .withMessage('National ID must be 14 digits starting with 2 or 3'),
    body('email')
        .optional({ nullable: true })
        .isEmail()
        .normalizeEmail()
        .withMessage('Must be a valid email address'),
    body('phone')
        .optional()
        .matches(/^(010|011|012|015)\d{8}$/)
        .withMessage('Phone must be 11 digits starting with 010, 011, 012, or 015'),
    body('firstName')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('First name cannot be empty'),
    body('lastName')
        .optional()
        .trim()
        .notEmpty()
        .withMessage('Last name cannot be empty'),
    body('dateOfBirth')
        .optional()
        .isISO8601()
        .withMessage('Date of birth must be a valid date'),
    body('gender')
        .optional()
        .isIn(['male', 'female'])
        .withMessage('Gender must be male, female')
];

/**
 * @swagger
 * /api/patients:
 *   get:
 *     summary: Get all patients
 *     description: Retrieve paginated list of patients with optional search
 *     tags: [Patients]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of patients
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 patients:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Patient'
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 limit:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 */
router.get('/', authenticateToken, getPatients);

/**
 * @swagger
 * /api/patients:
 *   post:
 *     summary: Create new patient
 *     description: Register a new patient in the system
 *     tags: [Patients]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nationalId
 *               - firstName
 *               - lastName
 *               - dateOfBirth
 *               - gender
 *               - phone
 *             properties:
 *               nationalId:
 *                 type: string
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *                 enum: [male, female, other, unknown]
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: object
 *               emergencyContacts:
 *                 type: array
 *     responses:
 *       201:
 *         description: Patient created successfully
 *       409:
 *         description: Patient already exists
 */
router.post('/', authenticateToken, authorizeRoles('admin', 'clinician', 'data_manager'), patientValidation, createPatient);

/**
 * @swagger
 * /api/patients/{id}:
 *   get:
 *     summary: Get patient by ID
 *     description: Retrieve detailed patient information
 *     tags: [Patients]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Patient details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Patient'
 *       404:
 *         description: Patient not found
 */
router.get('/:id', authenticateToken, getPatientById);

/**
 * @swagger
 * /api/patients/{id}:
 *   put:
 *     summary: Update patient
 *     description: Update patient information
 *     tags: [Patients]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Patient updated successfully
 *       404:
 *         description: Patient not found
 */
router.put('/:id', authenticateToken, authorizeRoles('admin', 'clinician', 'data_manager'), patientUpdateValidation, updatePatient);

/**
 * @swagger
 * /api/patients/{id}/versions:
 *   get:
 *     summary: Get patient version history
 *     description: Retrieve audit trail of patient changes
 *     tags: [Patients]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Version history
 */
router.get('/:id/versions', authenticateToken, authorizeRoles('admin', 'data_manager'), getPatientVersions);

/**
 * @swagger
 * /api/patients/{id}/encounters:
 *   post:
 *     summary: Create encounter for patient
 *     description: Create a new medical encounter for a specific patient
 *     tags: [Encounters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Patient ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - type
 *             properties:
 *               dateTime:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-12-16T16:40:23.919Z"
 *               type:
 *                 type: string
 *                 enum: [routine, emergency, follow-up, initial, procedure]
 *                 example: routine
 *               status:
 *                 type: string
 *                 enum: [scheduled, in-progress, completed, cancelled]
 *                 default: scheduled
 *                 example: scheduled
 *               notes:
 *                 type: string
 *                 example: Patient presenting with symptoms
 *               vitals:
 *                 type: object
 *                 properties:
 *                   bloodPressureSystolic:
 *                     type: number
 *                     example: 120
 *                     minimum: 0
 *                   bloodPressureDiastolic:
 *                     type: number
 *                     example: 80
 *                     minimum: 0
 *                   heartRate:
 *                     type: number
 *                     example: 72
 *                     minimum: 0
 *                   temperature:
 *                     type: number
 *                     example: 36.6
 *                     minimum: 0
 *                   spO2:
 *                     type: number
 *                     example: 98
 *                     minimum: 0
 *                     maximum: 100
 *                   respiratoryRate:
 *                     type: number
 *                     example: 16
 *                     minimum: 0
 *                   weight:
 *                     type: number
 *                     example: 70
 *                     minimum: 0
 *                   height:
 *                     type: number
 *                     example: 175
 *                     minimum: 0
 *               diagnoses:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - code
 *                     - description
 *                   properties:
 *                     code:
 *                       type: string
 *                       example: J00
 *                       description: ICD-10 code
 *                     description:
 *                       type: string
 *                       example: Acute nasopharyngitis
 *                     status:
 *                       type: string
 *                       enum: [active, resolved, chronic]
 *                       default: active
 *                       example: active
 *               medications:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - name
 *                     - dosage
 *                     - frequency
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: Paracetamol
 *                     dosage:
 *                       type: string
 *                       example: 500mg
 *                     frequency:
 *                       type: string
 *                       example: 3 times daily
 *                     startDate:
 *                       type: string
 *                       format: date
 *                       example: "2025-12-16"
 *                     endDate:
 *                       type: string
 *                       format: date
 *                       example: "2025-12-23"
 *               procedures:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - name
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: Physical examination
 *                     description:
 *                       type: string
 *                       example: Full body checkup
 *     responses:
 *       201:
 *         description: Encounter created successfully
 *       404:
 *         description: Patient not found
 *   get:
 *     summary: Get patient encounters
 *     description: Retrieve all encounters for a specific patient
 *     tags: [Encounters]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Patient ID
 *     responses:
 *       200:
 *         description: List of encounters
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Encounter'
 *       404:
 *         description: Patient not found
 */

/**
 * @swagger
 * /api/patients/{id}/labs:
 *   post:
 *     summary: Create lab result for patient
 *     description: Add a new lab result for a specific patient
 *     tags: [Labs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Patient ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - testName
 *               - value
 *             properties:
 *               testName:
 *                 type: string
 *                 example: Complete Blood Count
 *                 minLength: 1
 *               value:
 *                 type: string
 *                 example: "5.2"
 *                 minLength: 1
 *                 description: Lab test result value
 *               unit:
 *                 type: string
 *                 example: cells/mcL
 *               referenceRange:
 *                 type: string
 *                 example: 4.5-11.0
 *               status:
 *                 type: string
 *                 enum: [normal, abnormal, critical]
 *                 default: normal
 *                 example: normal
 *               orderedDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-12-15T10:00:00Z"
 *               resultDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-12-16T14:30:00Z"
 *               notes:
 *                 type: string
 *                 example: Patient was fasting
 *     responses:
 *       201:
 *         description: Lab result created
 *       404:
 *         description: Patient not found
 *   get:
 *     summary: Get patient lab results
 *     description: Retrieve all lab results for a specific patient
 *     tags: [Labs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Patient ID
 *     responses:
 *       200:
 *         description: List of lab results
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *       404:
 *         description: Patient not found
 */

/**
 * @swagger
 * /api/patients/{id}/consents:
 *   get:
 *     summary: Get patient consents
 *     description: Retrieve all consent records for a specific patient
 *     tags: [Consents]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Patient ID
 *     responses:
 *       200:
 *         description: List of consents
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Consent'
 *       404:
 *         description: Patient not found
 */

export default router;
