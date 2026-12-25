import mongoose from 'mongoose';
import dns from 'dns';

// Explicitly set DNS servers to bypass Windows local DNS resolution issues with SRV records
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
  console.log('[DB Config] DNS servers explicitly set to Google DNS (8.8.8.8, 8.8.4.4)');
} catch (err) {
  console.warn('[DB Config] Failed to set DNS servers:', err.message);
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai-interview-coach');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
