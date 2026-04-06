import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import * as Sentry from '@sentry/node';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 49000;

// Sentry initialization (if DSN provided)
if (process.env.SENTRY_DSN) {
  Sentry.init({ dsn: process.env.SENTRY_DSN });
}

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sentry setup for Express (must be before routes)
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Note: .NET backend đang dùng snake_case (ví dụ: user_id thay vì userId)
// Bạn có thể dùng middleware để convert tự động hoặc định nghĩa class/interface theo snake_case.

// Basic Health Check Route
app.get('/health', (req, res) => {
  res.json({ status: 'OK', uptime: process.uptime() });
});

// Import and use routes here

// Example Route
app.get('/', (req, res) => {
  res.send('Lyspa Node.js API is running...');
});

// Global Error Handler (Custom)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
