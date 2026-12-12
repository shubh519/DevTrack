const express = require('express');
const { body, param } = require('express-validator');
const projectController = require('../controllers/projectController');
const allowFields = require('../middleware/allowFields');
const { requireAuth } = require('../middleware/requireAuth');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();
const validId = param('id').isMongoId().withMessage('Invalid project id');
const title = body('title')
  .trim()
  .isLength({ min: 2, max: 120 })
  .withMessage('Title must be between 2 and 120 characters');
const description = body('description')
  .optional()
  .trim()
  .isLength({ max: 2000 })
  .withMessage('Description must be at most 2000 characters');
const status = body('status')
  .optional()
  .isIn(['Planned', 'In Progress', 'Completed'])
  .withMessage('Invalid project status');
const startDate = body('startDate').optional({ nullable: true, checkFalsy: true }).isISO8601().toDate();
const endDate = body('endDate').optional({ nullable: true, checkFalsy: true }).isISO8601().toDate();

router.use(requireAuth);
router.get('/', projectController.listProjects);
router.post(
  '/',
  allowFields('title', 'description', 'status', 'startDate', 'endDate'),
  title,
  description,
  status,
  startDate,
  endDate,
  validateRequest,
  projectController.createProject,
);
router.get('/:id', validId, validateRequest, projectController.getProject);
router.patch(
  '/:id',
  validId,
  allowFields('title', 'description', 'status', 'startDate', 'endDate'),
  body().custom((_, { req }) => {
    if (Object.keys(req.body).length === 0) throw new Error('Provide at least one field to update');
    return true;
  }),
  title.optional(),
  description,
  status,
  startDate,
  endDate,
  validateRequest,
  projectController.updateProject,
);
router.delete('/:id', validId, validateRequest, projectController.deleteProject);

module.exports = router;
