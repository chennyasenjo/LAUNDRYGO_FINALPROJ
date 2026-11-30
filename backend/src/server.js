import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { getPool } from './db.js';
import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import orderRoutes from './routes/orders.js';
import staffRoutes from './routes/staff.js';
import notificationRoutes from './routes/notifications.js';
import ownerRoutes from './routes/owner.js';
import { rateLimit } from './security.js';

const app = express();
const port = Number(process.env.PORT || 5155);
const origins = new Set([process.env.FRONTEND_ORIGIN || 'http://localhost:5173']);
const apiPaths = {
  '/api/health': { get: 'API health check' },
  '/api/services': { get: 'List active laundry services' },
  '/api/add-ons': { get: 'List active add-ons' },
  '/api/auth/register': { post: 'Register a customer account' },
  '/api/auth/login': { post: 'Sign in and issue an authentication cookie' },
  '/api/auth/me': { get: 'Get the signed-in account' },
  '/api/auth/logout': { post: 'Sign out and clear the authentication cookie' },
  '/api/auth/customer/profile': { get: 'Get the current customer profile', patch: 'Update the current customer profile' },
  '/api/auth/owner/setup': { post: 'Bootstrap the first owner account using the server key' },
  '/api/auth/password-reset/request': { post: 'Request a password-reset code' },
  '/api/auth/password-reset/complete': { post: 'Complete a password reset with the verification code' },
  '/api/orders': { post: 'Create a customer order' },
  '/api/orders/mine': { get: 'List the current customer orders' },
  '/api/orders/{orderCode}/pickup-qr': { post: 'Issue or retrieve the active one-time pickup QR token' },
  '/api/staff/orders': { get: 'List and filter staff orders' },
  '/api/staff/orders/{orderCode}': { get: 'Get staff order details and status history' },
  '/api/staff/orders/walk-in': { post: 'Create a counter walk-in order' },
  '/api/staff/orders/{orderCode}/accept': { post: 'Accept an order' },
  '/api/staff/orders/{orderCode}/reject': { post: 'Reject an order with a reason' },
  '/api/staff/orders/{orderCode}/weight': { post: 'Record actual order weight' },
  '/api/staff/orders/{orderCode}/confirm-payment': { post: 'Confirm order payment' },
  '/api/staff/orders/{orderCode}/advance': { post: 'Advance the order processing status' },
  '/api/staff/pickup/redeem': { post: 'Validate and consume a one-time pickup token' },
  '/api/notifications/mine': { get: 'List the current account notifications' },
  '/api/notifications/{id}/read': { patch: 'Mark an owned notification as read' },
  '/api/notifications/read-all': { post: 'Mark all current account notifications as read' },
  '/api/owner/accounts': { get: 'List managed staff and owner accounts' },
  '/api/owner/staff': { post: 'Create a staff account' },
  '/api/owner/accounts/{userId}/role': { patch: 'Change a managed account role' },
  '/api/owner/accounts/{userId}/active': { patch: 'Activate or deactivate an account' },
  '/api/owner/accounts/{userId}/reset-password': { post: 'Reset a managed account password' },
  '/api/owner/audit-logs': { get: 'Search and page through audit records' },
  '/api/owner/services': { get: 'List services including inactive services', post: 'Create a service' },
  '/api/owner/services/{id}': { patch: 'Update a service', delete: 'Delete a service without historical orders' },
  '/api/owner/services/{id}/active': { patch: 'Activate or deactivate a service' },
  '/api/owner/reports': { get: 'Get order and income reports for a date range' },
};
const paths = Object.fromEntries(Object.entries(apiPaths).map(([path, methods]) => [
  path,
  Object.fromEntries(Object.entries(methods).map(([method, summary]) => [method, {
    summary,
    responses: { '200': { description: 'Request completed successfully.' }, '400': { description: 'Invalid input.' }, '401': { description: 'Authentication required.' }, '403': { description: 'Insufficient role permissions.' } },
    ...(!['/api/health', '/api/services', '/api/add-ons', '/api/auth/register', '/api/auth/login', '/api/auth/owner/setup', '/api/auth/password-reset/request', '/api/auth/password-reset/complete'].includes(path)
      ? { security: [{ laundryGoCookie: [] }] } : {}),
  }])) ,
]));

app.disable('x-powered-by');
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
app.use(cors({ origin(origin, done) {
  if (!origin || origins.has(origin)) return done(null, true);
  return done(new Error('Origin is not allowed.'));
}, credentials: true }));
app.use(express.json({ limit: '32kb', strict: true }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin && !origins.has(origin)) return res.status(403).json({ error: 'Request origin is not allowed.' });
  }
  next();
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes, orderRoutes, staffRoutes, notificationRoutes, ownerRoutes);

if (process.env.NODE_ENV !== 'production') {
  app.use('/swagger', swaggerUi.serve, swaggerUi.setup({
    openapi: '3.0.3', info: { title: 'LaundryGo API', version: '1.0.0', description: 'LaundryGo Node.js/Express API. Protected endpoints use an HttpOnly authentication cookie; role requirements are described in the API reference.' },
    servers: [{ url: `http://localhost:${port}` }],
    components: { securitySchemes: { laundryGoCookie: { type: 'apiKey', in: 'cookie', name: 'LaundryGo.Auth' } } },
    paths,
  }));
}

app.use((req, res) => res.status(404).json({ error: 'The requested API route was not found.' }));
app.use((error, _req, res, _next) => {
  console.error('API request failed:', error);
  if (res.headersSent) return;
  res.status(error.status || 500).json({ error: error.status && error.status < 500 ? error.message : 'Something went wrong. Try again.' });
});

if (process.env.NODE_ENV !== 'test') {
  if (!process.env.AUTH_JWT_SECRET || Buffer.byteLength(process.env.AUTH_JWT_SECRET) < 32) {
    throw new Error('Set AUTH_JWT_SECRET to a random secret of at least 32 characters.');
  }
  getPool().then(() => app.listen(port, () => console.log(`LaundryGo Express API listening on ${port}`)))
    .catch((error) => { console.error('Could not connect to SQL Server:', error.message); process.exitCode = 1; });
}

export default app;
