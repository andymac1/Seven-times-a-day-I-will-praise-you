import { generateKeyPairSync } from 'node:crypto';

const { publicKey, privateKey } = generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
});

const pubJwk = publicKey.export({ format: 'jwk' });
const privJwk = privateKey.export({ format: 'jwk' });

if (!pubJwk.x || !pubJwk.y || !privJwk.d) {
  throw new Error('Failed to export P-256 JWK coordinates');
}

const xBuf = Buffer.from(pubJwk.x, 'base64url');
const yBuf = Buffer.from(pubJwk.y, 'base64url');
const uncompressedPublic = Buffer.concat([Buffer.from([0x04]), xBuf, yBuf]);

const vapidPublicKey = uncompressedPublic.toString('base64url');
const vapidPrivateKey = privJwk.d;

console.log('\nGenerated VAPID keys (keep PRIVATE key secret):\n');
console.log(`VAPID_PUBLIC_KEY=${vapidPublicKey}`);
console.log(`VAPID_PRIVATE_KEY=${vapidPrivateKey}`);
console.log('\nNext steps:');
console.log('  1. Put VAPID_PUBLIC_KEY in Cloudflare Pages env vars as VITE_VAPID_PUBLIC_KEY');
console.log('  2. Store both keys as Worker secrets:');
console.log('     npx wrangler secret put VAPID_PUBLIC_KEY');
console.log('     npx wrangler secret put VAPID_PRIVATE_KEY\n');
