import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pkg from 'pg';
const { Client } = pkg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envLines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of envLines) {
    const [k, ...v] = line.split('=');
    if (k && v.length) process.env[k.trim()] = v.join('=').trim().replace(/^["']|["']$/g, '');
  }
}

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

async function migrate() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  console.log('Connecting to database...');
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  console.log('Connected! Adding column aksesibilitas to table wilayah if not exists...');
  await client.query(`ALTER TABLE "wilayah" ADD COLUMN IF NOT EXISTS "aksesibilitas" DOUBLE PRECISION;`);
  console.log('Column added successfully!');
  await client.end();
}

migrate().catch((e) => {
  console.error(e);
  process.exit(1);
});
