const Project = require('../models/Project');
const Task = require('../models/Task');

async function getDashboard(req, res, next) {
  try {
    const owner = req.user._id;
    const now = new Date();
    const [
      projectCount,
      taskCount,
      completedTasks,
      pendingTasks,
      overdueTasks,
      recentProjects,
      recentTasks,
      statusCounts,
    ] = await Promise.all([
      Project.countDocuments({ owner }),
      Task.countDocuments({ owner }),
      Task.countDocuments({ owner, status: 'Completed' }),
      Task.countDocuments({ owner, status: 'Todo' }),
      Task.countDocuments({ owner, dueDate: { $lt: now }, status: { $ne: 'Completed' } }),
      Project.find({ owner }).sort({ updatedAt: -1 }).limit(5),
      Task.find({ owner }).sort({ updatedAt: -1 }).limit(5).populate('project', 'title'),
      Task.aggregate([
        { $match: { owner } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const taskStatusOverview = { Todo: 0, 'In Progress': 0, Completed: 0 };
    for (const { _id, count } of statusCounts) taskStatusOverview[_id] = count;

    return res.status(200).json({
      projectCount,
      taskCount,
      completedTasks,
      pendingTasks,
      overdueTasks,
      taskStatusOverview,
      recentProjects,
      recentTasks,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getDashboard };
