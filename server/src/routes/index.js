import { Router } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import authRoutes from './authRoutes.js';
import academicRoutes from './academicRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import hostelRoutes from './hostelRoutes.js';
import studentAcademicRoutes from './studentAcademicRoutes.js';

const router = Router();

router.get('/health', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const dbStatus = dbStates[mongoose.connection.readyState] || 'unknown';
  const isHealthy = mongoose.connection.readyState === 1;

  res.status(isHealthy ? 200 : 503).json(
    new ApiResponse('University CMS API health status', {
      status: isHealthy ? 'healthy' : 'degraded',
      environment: env.nodeEnv,
      database: dbStatus,
      databaseName: mongoose.connection.name || null,
      currency: env.currency,
      timestamp: new Date().toISOString(),
    })
  );
});

router.use('/auth', authRoutes);
router.use('/', academicRoutes);
router.use('/notifications', notificationRoutes);
router.use('/', hostelRoutes);
router.use('/', studentAcademicRoutes);

export default router;