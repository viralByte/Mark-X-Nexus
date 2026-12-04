import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set. Copy .env.example to .env');
if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set');

await connectDB(process.env.MONGO_URI);
const port = process.env.PORT || 5000;
createApp().listen(port, () => console.log(`NEXUS API on :${port} (AI: ${process.env.GEMINI_API_KEY ? 'Gemini' : 'fallback'})`));