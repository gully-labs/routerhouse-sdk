// Discord signs every interaction: X-Signature-Ed25519 = Ed25519(public key of your app, timestamp + raw body).
// Discord requires the check: an endpoint that answers an unsigned or wrongly signed request is switched off.
// node:crypto only (Node 18+).
import { createPublicKey, verify } from 'node:crypto';

const SPKI_ED25519 = Buffer.from('302a300506032b6570032100', 'hex'); // DER header of a raw 32-byte Ed25519 public key

/** `publicKeyHex`: the "Public Key" on your app's General Information page (64 hex characters). Never throws. */
export function verifyInteraction(rawBody, signatureHex, timestamp, publicKeyHex) {
  try {
    if (!/^[0-9a-f]{64}$/i.test(String(publicKeyHex)) || !/^[0-9a-f]{128}$/i.test(String(signatureHex)) || !/^\d{1,20}$/.test(String(timestamp))) return false;
    const key = createPublicKey({ key: Buffer.concat([SPKI_ED25519, Buffer.from(publicKeyHex, 'hex')]), format: 'der', type: 'spki' });
    return verify(null, Buffer.concat([Buffer.from(String(timestamp)), Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody))]), key, Buffer.from(signatureHex, 'hex'));
  } catch { return false; }
}
