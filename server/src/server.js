require('dotenv').config();

const app = require('./app');
const connectDatabase = require('./config/db');

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();

  app.listen(port, '0.0.0.0', () => {
    console.log(`DevTrack API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start DevTrack API:', error.message);
  process.exitCode = 1;
});
