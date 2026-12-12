const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 160,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000,
    default: '',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
  status: {
    type: String,
    enum: ['Todo', 'In Progress', 'Completed'],
    default: 'Todo',
  },
  dueDate: { type: Date },
}, { timestamps: true });

taskSchema.index({ owner: 1, createdAt: -1 });
taskSchema.index({ owner: 1, project: 1, status: 1 });

module.exports = mongoose.models.Task || mongoose.model('Task', taskSchema);
