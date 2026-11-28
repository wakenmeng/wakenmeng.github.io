// Prints the signed link to the notes admin page (every note waiting, and the ones on the board).
//   MOD_SECRET=... npm run admin-url              (the secret you gave `wrangler secret put MOD_SECRET`)
//   MOD_SECRET=... npm run admin-url -- http://localhost:8787
import { createHmac } from 'node:crypto';
const secret = process.env.MOD_SECRET, origin = process.argv[2] || 'https://waken.dev';
if (!secret) { console.error('Set MOD_SECRET first: MOD_SECRET=... npm run admin-url'); process.exit(1); }
const sig = createHmac('sha256', secret).update('admin').digest().subarray(0, 18).toString('base64url');
console.log(`${origin}/api/notes/admin?sig=${sig}`);
