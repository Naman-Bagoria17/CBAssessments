require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { errorHandler } = require('./middlewares/errorMiddleware');
const initAdmin = require('./utils/initAdmin');

const fs = require('fs');
const path = require('path');
const env = require('./config/env');

// Ensure upload directory exists safely and portably
const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Connect to Database
connectDB().then(() => {
  initAdmin();
});

const app = express();

app.set('trust proxy', 1);

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

// Global Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per `window`
  message: 'Too many requests from this IP, please try again later.',
});
app.use(limiter);

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/candidates', require('./routes/candidateRoutes'));
app.use('/api/tests', require('./routes/testRoutes'));
app.use('/api/questions', require('./routes/questionRoutes'));
app.use('/api/attempts', require('./routes/attemptRoutes'));
app.use('/api/roles', require('./routes/roleRoutes'));
app.use('/api/test-types', require('./routes/testTypeRoutes'));

// Error Handler Middleware
app.use(errorHandler);

const PORT = env.PORT;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
