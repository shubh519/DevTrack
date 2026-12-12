const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/requireAuth');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

const nameValidation = body('name')
  .trim()
  .isLength({ min: 2, max: 80 })
  .withMessage('Name must be between 2 and 80 characters');
const emailValidation = body('email')
  .trim()
  .isEmail()
  .withMessage('Enter a valid email address')
  .normalizeEmail();
const passwordValidation = body('password')
  .isString()
  .isLength({ min: 8, max: 128 })
  .withMessage('Password must be between 8 and 128 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must include a letter')
  .matches(/[0-9]/)
  .withMessage('Password must include a number');

router.post('/register', nameValidation, emailValidation, passwordValidation, validateRequest, authController.register);
router.post('/login', emailValidation, body('password').isString().notEmpty(), validateRequest, authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.currentUser);

module.exports = router;
