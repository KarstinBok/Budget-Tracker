// Web Push with the Web Crypto API, in place of the web-push package (which needs Node's
// https module). Same calls and the same key format, so keys saved earlier keep working:
//
//   generateVAPIDKeys()  -> { publicKey, privateKey }   URL-safe base64, as web-push makes them
//   sendNotification(subscription, payload, { vapidDetails, TTL, timeout })
//                        rejects with err.statusCode when the push service says no
//
// The payload is encrypted as "aes128gcm" (RFC 8291 / RFC 8188) and the request signed
// with a VAPID JWT (RFC 8292).

const enc = new TextEncoder();
const subtle = crypto.subtle;

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function unb64url(text) {
  const s = String(text).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
async function hmac(key, data) {
  const k = await subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await subtle.sign("HMAC", k, data));
}

export async function generateVAPIDKeys() {
  const pair = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const raw = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  const { d } = await subtle.exportKey("jwk", pair.privateKey);
  return { publicKey: b64url(raw), privateKey: d };
}

// The VAPID signing key from the saved pair (65-byte public point + 32-byte private scalar).
function vapidSigningKey(publicKey, privateKey) {
  const pub = unb64url(publicKey);
  return subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: b64url(pub.slice(1, 33)), y: b64url(pub.slice(33, 65)), d: privateKey, ext: true },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
}

async function vapidAuthorization(endpoint, { subject, publicKey, privateKey }) {
  const header = b64url(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject };
  const body = b64url(enc.encode(JSON.stringify(claims)));
  const key = await vapidSigningKey(publicKey, privateKey);
  const sig = await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${header}.${body}`));
  return `vapid t=${header}.${body}.${b64url(sig)}, k=${publicKey}`;
}

// Encrypts payload for one subscription: salt | record size | key id (our public key) | ciphertext.
export async function encrypt(keys, payload) {
  const uaPublic = unb64url(keys.p256dh);
  const authSecret = unb64url(keys.auth);
  const ours = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await subtle.exportKey("raw", ours.publicKey));
  const uaKey = await subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: uaKey }, ours.privateKey, 256));

  // HKDF steps written out with HMAC, as in RFC 8291 section 3.4.
  const prkKey = await hmac(authSecret, shared);
  const ikm = await hmac(prkKey, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic, [1]));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm\0"), [1]))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode("Content-Encoding: nonce\0"), [1]))).slice(0, 12);

  const aes = await subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = concat(typeof payload === "string" ? enc.encode(payload) : new Uint8Array(payload), [2]); // 2: last record
  const cipher = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, plain));

  const recordSize = new Uint8Array(4);
  new DataView(recordSize.buffer).setUint32(0, 4096);
  return concat(salt, recordSize, [asPublic.length], asPublic, cipher);
}

export async function sendNotification(subscription, payload, { vapidDetails, TTL = 24 * 3600, timeout = 8000 } = {}) {
  const body = await encrypt(subscription.keys, payload);
  const res = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/octet-stream",
      "content-encoding": "aes128gcm",
      ttl: String(TTL),
      authorization: await vapidAuthorization(subscription.endpoint, vapidDetails),
    },
    body,
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) {
    const err = new Error(`Push service answered ${res.status}: ${await res.text().catch(() => "")}`.slice(0, 300));
    err.statusCode = res.status;
    throw err;
  }
  return { statusCode: res.status };
}
