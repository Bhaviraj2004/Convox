import mongoose from 'mongoose';
import { logger } from './server.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/composer';

export const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    if (logger && logger.info) {
      logger.info('MongoDB connected successfully');
    } else {
      console.log('MongoDB connected successfully');
    }
  } catch (error) {
    if (logger && logger.error) {
      logger.error(error, 'MongoDB connection failed:');
    } else {
      console.error('MongoDB connection failed:', error);
    }
    process.exit(1);
  }
};
