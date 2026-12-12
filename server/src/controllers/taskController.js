const Project = require('../models/Project');
const Task = require('../models/Task');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listTasks(req, res, next) {
  try {
    const filter = { owner: req.user._id };
    if (req.query.projectId) filter.project = req.query.projectId;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' };

    const sortField = req.query.sortBy === 'dueDate' ? 'dueDate' : 'createdAt';
    const sortDirection = req.query.sortOrder === 'asc' ? 1 : -1;
    const tasks = await Task.find(filter)
      .sort({ [sortField]: sortDirection })
      .populate('project', 'title');

    return res.status(200).json({ tasks });
  } catch (error) {
    return next(error);
  }
}

async function getTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id })
      .populate('project', 'title');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    return res.status(200).json({ task });
  } catch (error) {
    return next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.body.projectId, owner: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const { projectId, ...taskData } = req.body;
    const task = await Task.create({
      ...taskData,
      project: project._id,
      owner: req.user._id,
    });
    return res.status(201).json({ task });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const updates = { ...req.body };
    if (updates.projectId) {
      const project = await Project.findOne({ _id: updates.projectId, owner: req.user._id });
      if (!project) return res.status(404).json({ message: 'Project not found' });
      updates.project = project._id;
      delete updates.projectId;
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    ).populate('project', 'title');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    return res.status(200).json({ task });
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    return res.status(200).json({ message: 'Task deleted' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createTask, deleteTask, getTask, listTasks, updateTask };
