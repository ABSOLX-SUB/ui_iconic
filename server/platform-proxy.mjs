import http from 'node:http';

const allowedRoutes = [
  ['GET', /^\/v1\/admin\/(session|overview|organizations|users|agents|conversations|knowledge|api-logs|usage)$/],
  ['GET', /^\/v1\/(tickets|leads|product-sheets|campaigns)$/],
  ['POST', /^\/v1\/(tickets|leads|product-sheets|campaigns)$/],
  ['GET', /^\/v1\/(tickets|leads|product-sheets|campaigns)\/[a-zA-Z0-9-]+$/],
  ['PATCH', /^\/v1\/(tickets|leads|product-sheets|campaigns)\/[a-zA-Z0-9-]+$/],
  ['DELETE', /^\/v1\/(tickets|leads|product-sheets|campaigns)\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/workspace\/(settings|members|invitations)$/],
  ['PATCH', /^\/v1\/workspace\/settings$/],
  ['PATCH', /^\/v1\/workspace\/members\/[a-zA-Z0-9-]+$/],
  ['DELETE', /^\/v1\/workspace\/members\/[a-zA-Z0-9-]+$/],
  ['POST', /^\/v1\/workspace\/invitations$/],
  ['DELETE', /^\/v1\/workspace\/invitations\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/support\/tickets$/],
  ['POST', /^\/v1\/support\/tickets$/],
  ['GET', /^\/v1\/support\/tickets\/[a-zA-Z0-9-]+$/],
  ['PATCH', /^\/v1\/support\/tickets\/[a-zA-Z0-9-]+$/],
  ['POST', /^\/v1\/(contact|sales)\/requests$/],
  ['GET', /^\/v1\/voices(\/capabilities)?$/],
  ['GET', /^\/v1\/admin\/(buyers|contact\/requests|support\/tickets|pricing|token-packs)$/],
  ['PATCH', /^\/v1\/admin\/(buyers|contact\/requests)\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/admin\/(users|support\/tickets)\/[a-zA-Z0-9-]+$/],
  ['PATCH', /^\/v1\/admin\/(users|support\/tickets)\/[a-zA-Z0-9-]+$/],
  ['PATCH', /^\/v1\/admin\/users\/[a-zA-Z0-9-]+\/role$/],
  ['POST', /^\/v1\/admin\/(pricing|token-packs)$/],
  ['PATCH', /^\/v1\/admin\/token-packs\/[a-zA-Z0-9_-]+$/],
  ['GET', /^\/v1\/analytics\/overview$/],
  ['GET', /^\/v1\/knowledge$/],
  ['POST', /^\/v1\/knowledge$/],
  ['GET', /^\/v1\/knowledge\/[a-zA-Z0-9-]+$/],
  ['PUT', /^\/v1\/knowledge\/[a-zA-Z0-9-]+$/],
  ['DELETE', /^\/v1\/knowledge\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/conversations$/],
  ['GET', /^\/v1\/conversations\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/agents$/],
  ['POST', /^\/v1\/agents$/],
  ['GET', /^\/v1\/agents\/[a-zA-Z0-9-]+$/],
  ['PUT', /^\/v1\/agents\/[a-zA-Z0-9-]+$/],
  ['DELETE', /^\/v1\/agents\/[a-zA-Z0-9-]+$/],
  ['GET', /^\/v1\/agents\/[a-zA-Z0-9-]+\/llm$/],
  ['PUT', /^\/v1\/agents\/[a-zA-Z0-9-]+\/llm$/],
  ['DELETE', /^\/v1\/agents\/[a-zA-Z0-9-]+\/llm$/],
  ['POST', /^\/v1\/auth\/(sign-up|sign-in|sign-out)$/],
  ['POST', /^\/v1\/session-tokens$/],
  ['GET', /^\/ready$/],
  ['GET', /^\/v1\/account$/],
  ['GET', /^\/v1\/tokens\/(balance|usage)$/],
  ['GET', /^\/v1\/api-logs$/],
  ['GET', /^\/v1\/api-keys$/],
  ['POST', /^\/v1\/api-keys$/],
  ['DELETE', /^\/v1\/api-keys\/[a-zA-Z0-9-]+$/],
  ['POST', /^\/v1\/text-to-speech$/],
  ['POST', /^\/v1\/speech-to-text$/],
  ['POST', /^\/v1\/voice-agent\/sessions$/],
  ['POST', /^\/v1\/voice-agent\/sessions\/[a-zA-Z0-9-]+\/end$/],
  ['GET', /^\/v1\/voice-agent\/sessions\/[a-zA-Z0-9-]+\/result$/]
];

function fail(res, status, code, message) {
  if (res.headersSent) {
    res.destroy();
    return;
  }

  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });

  res.end(JSON.stringify({ error: { code, message } }));
}

export function platformProxy(req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (!url.pathname.startsWith('/api/platform/')) {
    return false;
  }

  const origin = 'http://localhost:5173';

  if (
    !['127.0.0.1', '::1', '::ffff:127.0.0.1']
      .includes(req.socket.remoteAddress) ||
    req.headers.host !== 'localhost:5173'
  ) {
    fail(res, 403, 'LOCAL_ONLY', 'Use the local application address.');
    return true;
  }

  if (req.headers.origin && req.headers.origin !== origin) {
    fail(res, 403, 'INVALID_ORIGIN', 'Request origin is not allowed.');
    return true;
  }

  if (req.headers['sec-fetch-site'] === 'cross-site') {
    fail(res, 403, 'INVALID_ORIGIN', 'Cross-site requests are not allowed.');
    return true;
  }

  if (!['GET', 'HEAD'].includes(req.method) &&
      req.headers.origin !== origin) {
    fail(res, 403, 'INVALID_ORIGIN', 'A trusted request origin is required.');
    return true;
  }

  const target = url.pathname.slice('/api/platform'.length);

  const permitted = allowedRoutes.some(
    ([method, pattern]) =>
      req.method === method && pattern.test(target)
  );

  if (!permitted) {
    fail(res, 404, 'NOT_FOUND', 'Platform route unavailable.');
    return true;
  }

  const limit = target === '/v1/speech-to-text'
    ? 7100000
    : /^\/v1\/knowledge(?:\/[a-zA-Z0-9-]+)?$/.test(target)
      ? 2097152
      : /^\/v1\/agents(?:\/[a-zA-Z0-9-]+)?$/.test(target)
        ? 524288
        : 65536;

  const length = req.headers['content-length'];

  if (length !== undefined &&
      (!/^\d+$/.test(length) || Number(length) > limit)) {
    fail(res, 413, 'TOO_LARGE', 'Request exceeds the permitted size.');
    return true;
  }

  const headers = {};

  for (const name of [
    'content-type',
    'content-length',
    'origin',
    'cookie',
    'authorization',
    'sec-fetch-site'
  ]) {
    if (req.headers[name]) {
      headers[name] = req.headers[name];
    }
  }

  headers.host = 'localhost:5173';

  const upstream = http.request({
    hostname: '127.0.0.1',
    port: 3005,
    path: target + url.search,
    method: req.method,
    headers,
    timeout: 180000
  }, reply => {
    const output = {
      'Content-Type': reply.headers['content-type'] || 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    };

    for (const name of [
      'set-cookie',
      'retry-after',
      'x-request-id'
    ]) {
      if (reply.headers[name]) {
        output[name] = reply.headers[name];
      }
    }

    res.writeHead(reply.statusCode, output);
    reply.pipe(res);
  });

  upstream.on('timeout', () => {
    upstream.destroy();
    fail(res, 504, 'PLATFORM_TIMEOUT', 'Platform request timed out.');
  });

  upstream.on('error', () => {
    if (!res.writableEnded) {
      fail(res, 503, 'PLATFORM_OFFLINE', 'Platform backend is unavailable.');
    }
  });

  req.on('aborted', () => upstream.destroy());

  res.on('close', () => {
    if (!res.writableEnded) upstream.destroy();
  });

  let bytes = 0;

  req.on('data', chunk => {
    bytes += chunk.length;

    if (bytes > limit) {
      req.unpipe(upstream);
      upstream.destroy();
      fail(res, 413, 'TOO_LARGE', 'Request exceeds the permitted size.');
    }
  });

  req.pipe(upstream);

  return true;
}