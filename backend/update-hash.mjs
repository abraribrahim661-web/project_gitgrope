import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const envText = fs.readFileSync('.env', 'utf8');
const match = envText.match(/^DATABASE_URL=(.+)$/m);
if (!match) throw new Error('DATABASE_URL not found');
const connectionString = match[1].trim().replace(/^["']|["']$/g, '');

const hash = '$2a$12$nw51dCoyJMX9RdQHuJYAOuwe3LQHgJHAHFW.GK168ci318EuMiRzy';

const { Client } = require('pg');
const client = new Client({ connectionString });
await client.connect();

const res = await client.query(
    'UPDATE "Account" SET "passwordHash" = $1 WHERE phone = $2 RETURNING id, phone, email',
    [hash, '778823456']
);

console.log('UPDATED_ROWS:', res.rows);
await client.end();