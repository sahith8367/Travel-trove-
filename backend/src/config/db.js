import mongoose from 'mongoose';
import config from './index.js';

const connectDB = async () => {
  if (!config.mongoUri) {
    throw new Error('MONGO_URI is not set. Add it to your .env file.');
  }

  const conn = await mongoose.connect(config.mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host} / ${conn.connection.name}`);
};

export default connectDB;