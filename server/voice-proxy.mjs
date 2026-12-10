import http from 'node:http';

// Fixed loopback upstream. Never accepts a browser-selected host or forwards secrets.
export function voiceProxy(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (!url.pathname.startsWith('/api/voice/')) return false;
  if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '')) {
    res.writeHead(403,{'Content-Type':'application/json'});res.end(JSON.stringify({error:{code:'LOCAL_ONLY',message:'Use the local application address.'}}));return true;
  }
  const headers = {};
  for (const name of ['content-type','content-length','origin','cookie','authorization','x-voice-client','x-voice-csrf','sec-fetch-site']) {
    if (req.headers[name]) headers[name] = req.headers[name];
  }
  headers.host = '127.0.0.1:8010';
  const upstream = http.request({hostname:'127.0.0.1',port:8010,path:url.pathname.slice('/api/voice'.length)+url.search,method:req.method,headers,timeout:15000}, reply => {
    const output = {'Content-Type':reply.headers['content-type'] || 'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if (reply.headers['set-cookie']) output['Set-Cookie'] = reply.headers['set-cookie'];
    if (reply.headers['x-request-id']) output['X-Request-ID'] = reply.headers['x-request-id'];
    res.writeHead(reply.statusCode,output);
    reply.pipe(res);
  });
  upstream.on('timeout',()=>upstream.destroy());
  upstream.on('error',()=>{
    if (!res.headersSent) {res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:{code:'VOICE_API_OFFLINE',message:'The local voice API is offline. Start the backend services, then reconnect.'}}));}
    else res.destroy();
  });
  req.on('aborted',()=>upstream.destroy());
  const profileSave = req.method === 'PUT' && /^\/api\/voice\/v1\/client-workspaces\/[^/]+$/.test(url.pathname);
  const bodyLimit = profileSave ? 128000 : 32000;
  let bytes=0;
  req.on('data',chunk=>{bytes+=chunk.length;if(bytes>bodyLimit){upstream.destroy();if(!res.headersSent){res.writeHead(413,{'Content-Type':'application/json'});res.end(JSON.stringify({error:{code:'TOO_LARGE',message:'Request exceeds the permitted size.'}}));}}});
  req.pipe(upstream);
  return true;
}
