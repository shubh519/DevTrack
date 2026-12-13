const cors = require('cors');
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');

const app = express();

app.use(cors({
  origin(origin, callback) {
    const configuredOrigin = process.env.CLIENT_URL
      || (process.env.NODE_ENV === 'production'
        ? 'https://dev-track-gules-rho.vercel.app'
        : 'http://localhost:5173');

    callback(null, configuredOrigin && origin === configuredOrigin ? configuredOrigin : false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  const knownStatus = err.statusCode || err.status;
  const statusCode = Number.isInteger(knownStatus) && knownStatus >= 400 && knownStatus < 600
    ? knownStatus
    : err.name === 'ValidationError' || err.name === 'CastError'
      ? 400
      : err.code === 11000
        ? 409
        : 500;
  const message = statusCode >= 500 ? 'Internal server error' : err.message;

  if (statusCode >= 500) {
    console.error(err);
  }

  return res.status(statusCode).json({ message });
});

module.exports = app;
