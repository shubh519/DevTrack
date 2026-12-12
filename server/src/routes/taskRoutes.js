const express = require('express');
const { body, param, query } = require('express-validator');
const taskController = require('../controllers/taskController');
const allowFields = require('../middleware/allowFields');
const { requireAuth } = require('../middleware/requireAuth');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();
const validId = param('id').isMongoId().withMessage('Invalid task id');
const title = body('title')
  .trim()
  .isLength({ min: 2, max: 160 })
  .withMessage('Title must be between 2 and 160 characters');
const description = body('description')
  .optional()
  .trim()
  .isLength({ max: 2000 })
  .withMessage('Description must be at most 2000 characters');
const priority = body('priority')
  .optional()
  .isIn(['Low', 'Medium', 'High'])
  .withMessage('Invalid task priority');
const status = body('status')
  .optional()
  .isIn(['Todo', 'In Progress', 'Completed'])
  .withMessage('Invalid task status');
const dueDate = body('dueDate').optional({ nullable: true, checkFalsy: true }).isISO8601().toDate();
const projectId = body('projectId').isMongoId().withMessage('A valid project id is required');

router.use(requireAuth);
router.get(
  '/',
  query('projectId').optional().isMongoId().withMessage('Invalid project id'),
  query('priority').optional().isIn(['Low', 'Medium', 'High']).withMessage('Invalid task priority'),
  query('status').optional().isIn(['Todo', 'In Progress', 'Completed']).withMessage('Invalid task status'),
  query('search').optional().trim().isLength({ max: 120 }).withMessage('Search must be at most 120 characters'),
  query('sortBy').optional().isIn(['createdAt', 'dueDate']).withMessage('Invalid sort field'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('Invalid sort order'),
  validateRequest,
  taskController.listTasks,
);
router.post(
  '/',
  allowFields('projectId', 'title', 'description', 'priority', 'status', 'dueDate'),
  projectId,
  title,
  description,
  priority,
  status,
  dueDate,
  validateRequest,
  taskController.createTask,
);
router.get('/:id', validId, validateRequest, taskController.getTask);
router.patch(
  '/:id',
  validId,
  allowFields('projectId', 'title', 'description', 'priority', 'status', 'dueDate'),
  body().custom((_, { req }) => {
    if (Object.keys(req.body).length === 0) throw new Error('Provide at least one field to update');
    return true;
  }),
  body('projectId').optional().isMongoId().withMessage('Invalid project id'),
  title.optional(),
  description,
  priority,
  status,
  dueDate,
  validateRequest,
  taskController.updateTask,
);
router.delete('/:id', validId, validateRequest, taskController.deleteTask);

module.exports = router;
