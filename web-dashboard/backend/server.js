/**
 * Automation Tester Dashboard - Backend API
 * Express.js server for test management and analytics
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const compression = require('compression');
const { Server } = require('socket.io');
const http = require('http');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// In-memory storage (replace with database in production)
let tests = [];
let executions = [];

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all tests
app.get('/api/tests', (req, res) => {
  res.json({ success: true, tests });
});

// Get single test
app.get('/api/tests/:id', (req, res) => {
  const test = tests.find(t => t.id === req.params.id);

  if (!test) {
    return res.status(404).json({ success: false, error: 'Test not found' });
  }

  res.json({ success: true, test });
});

// Create test
app.post('/api/tests', (req, res) => {
  const test = {
    id: Date.now().toString(),
    ...req.body,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  tests.push(test);

  // Emit to all connected clients
  io.emit('test-created', test);

  res.json({ success: true, test });
});

// Update test
app.put('/api/tests/:id', (req, res) => {
  const index = tests.findIndex(t => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Test not found' });
  }

  tests[index] = {
    ...tests[index],
    ...req.body,
    updatedAt: Date.now()
  };

  io.emit('test-updated', tests[index]);

  res.json({ success: true, test: tests[index] });
});

// Delete test
app.delete('/api/tests/:id', (req, res) => {
  const index = tests.findIndex(t => t.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Test not found' });
  }

  tests.splice(index, 1);

  io.emit('test-deleted', req.params.id);

  res.json({ success: true });
});

// Run test
app.post('/api/tests/:id/run', (req, res) => {
  const test = tests.find(t => t.id === req.params.id);

  if (!test) {
    return res.status(404).json({ success: false, error: 'Test not found' });
  }

  const execution = {
    id: Date.now().toString(),
    testId: test.id,
    testName: test.name,
    status: 'running',
    startedAt: Date.now(),
    results: []
  };

  executions.push(execution);

  // Emit execution started
  io.emit('execution-started', execution);

  // Simulate test execution (replace with actual test runner)
  setTimeout(() => {
    execution.status = 'completed';
    execution.completedAt = Date.now();
    execution.results = {
      passed: test.steps?.length || 0,
      failed: 0,
      total: test.steps?.length || 0
    };

    io.emit('execution-completed', execution);
  }, 2000);

  res.json({ success: true, execution });
});

// Get all executions
app.get('/api/executions', (req, res) => {
  res.json({ success: true, executions });
});

// Get execution by ID
app.get('/api/executions/:id', (req, res) => {
  const execution = executions.find(e => e.id === req.params.id);

  if (!execution) {
    return res.status(404).json({ success: false, error: 'Execution not found' });
  }

  res.json({ success: true, execution });
});

// Get reports/analytics
app.get('/api/reports', (req, res) => {
  const analytics = {
    totalTests: tests.length,
    totalExecutions: executions.length,
    passRate: executions.length > 0 ?
      executions.filter(e => e.status === 'completed').length / executions.length * 100 : 0,
    recentExecutions: executions.slice(-10).reverse(),
    testsByStatus: {
      active: tests.filter(t => t.status === 'active').length,
      inactive: tests.filter(t => t.status === 'inactive').length
    }
  };

  res.json({ success: true, analytics });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });

  socket.on('subscribe-test', (testId) => {
    socket.join(`test-${testId}`);
  });

  socket.on('unsubscribe-test', (testId) => {
    socket.leave(`test-${testId}`);
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found'
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║  Automation Tester Dashboard API          ║
║  Server running on port ${PORT}            ║
╚═══════════════════════════════════════════╝
  `);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API endpoint: http://localhost:${PORT}/api`);
});

module.exports = { app, io };
