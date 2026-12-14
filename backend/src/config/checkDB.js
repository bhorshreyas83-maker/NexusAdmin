import './env.js';
import { connectDB, disconnectDB, testDatabaseConnection } from './db.js';

async function verifyDatabaseConnection() {
  console.log('Testing AWS RDS MySQL connection...');
  try {
    await connectDB();
    const status = await testDatabaseConnection();
    console.log('Database connection verified successfully:', status);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Database connection test failed:', err.message);
    process.exit(1);
  }
}

verifyDatabaseConnection();
