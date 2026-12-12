const Project = require('../models/Project');
const Task = require('../models/Task');

async function listProjects(req, res, next) {
  try {
    const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 });
    return res.status(200).json({ projects });
  } catch (error) {
    return next(error);
  }
}

async function getProject(req, res, next) {
  try {
    const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });
    return res.status(200).json({ project });
  } catch (error) {
    return next(error);
  }
}

async function createProject(req, res, next) {
  try {
    const project = await Project.create({ ...req.body, owner: req.user._id });
    return res.status(201).json({ project });
  } catch (error) {
    return next(error);
  }
}

async function updateProject(req, res, next) {
  try {
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true },
    );
    if (!project) return res.status(404).json({ message: 'Project not found' });
    return res.status(200).json({ project });
  } catch (error) {
    return next(error);
  }
}

async function deleteProject(req, res, next) {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    await Task.deleteMany({ project: project._id, owner: req.user._id });
    return res.status(200).json({ message: 'Project and its tasks deleted' });
  } catch (error) {
    return next(error);
  }
}

module.exports = { createProject, deleteProject, getProject, listProjects, updateProject };
