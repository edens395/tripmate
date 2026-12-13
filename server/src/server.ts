import fs from 'fs';
import http from 'http';
import https from 'https';
import dotenv from 'dotenv';
import { createApp } from './app';
import { connectDb } from './config/db';

dotenv.config();

const port = Number(process.env.PORT) || 3000;
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/tripmate';

async function main() {
  await connectDb(mongoUri);
  const app = createApp();

  if (process.env.NODE_ENV === 'production') {
    const options = {
      key: fs.readFileSync(process.env.HTTPS_KEY_PATH as string),
      cert: fs.readFileSync(process.env.HTTPS_CERT_PATH as string),
    };
    https.createServer(options, app).listen(port, () => console.log(`HTTPS server on port ${port}`));
  } else {
    http.createServer(app).listen(port, () => console.log(`HTTP server on http://localhost:${port}`));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
