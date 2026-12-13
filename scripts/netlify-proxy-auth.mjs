import { createHmac, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';

const { NETLIFY_PROXY_SECRET, NETLIFY_SITE_ID, NETLIFY_SITE_URL } = process.env;

if (!NETLIFY_PROXY_SECRET || Buffer.byteLength(NETLIFY_PROXY_SECRET) < 32) {
  throw new Error('NETLIFY_PROXY_SECRET must contain at least 32 bytes.');
}

if (!NETLIFY_SITE_ID || !NETLIFY_SITE_URL) {
  throw new Error('NETLIFY_SITE_ID and NETLIFY_SITE_URL are required.');
}

const siteUrl = new URL(NETLIFY_SITE_URL);
if (
  siteUrl.protocol !== 'https:' ||
  !/^[a-z0-9-]+\.netlify\.app$/.test(siteUrl.host) ||
  ![siteUrl.origin, `${siteUrl.origin}/`].includes(NETLIFY_SITE_URL)
) {
  throw new Error('NETLIFY_SITE_URL must be the project’s HTTPS netlify.app address.');
}

function isSignedProxyRequest(token) {
  if (typeof token !== 'string' || token.length > 4096) return false;
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) return false;

  const [encodedHeader, encodedClaims, encodedSignature] = token.split('.');
  const signature = createHmac('sha256', NETLIFY_PROXY_SECRET)
    .update(`${encodedHeader}.${encodedClaims}`)
    .digest('base64url');

  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(encodedSignature))) return false;

  try {
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    const claims = JSON.parse(Buffer.from(encodedClaims, 'base64url').toString('utf8'));
    return (
      header?.alg === 'HS256' &&
      header.crit === undefined &&
      claims?.iss === 'netlify' &&
      claims.deploy_context === 'production' &&
      claims.netlify_id === NETLIFY_SITE_ID &&
      [siteUrl.origin, `${siteUrl.origin}/`].includes(claims.site_url) &&
      Number.isSafeInteger(claims.exp) &&
      claims.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

// Caddy's forward_auth sends a local GET to this endpoint before forwarding the request.
const server = createServer((request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  const [pathname] = (request.url ?? '').split('?', 1);
  if (request.method !== 'GET' || pathname !== '/verify') {
    response.writeHead(404).end();
    return;
  }

  const verified = isSignedProxyRequest(request.headers['x-nf-sign']);
  response.writeHead(verified ? 204 : 401).end();
});

server.listen(3102, '127.0.0.1');
