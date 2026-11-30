// 1. Send the old Cloudflare Pages address to the real domain (301),
//    so Google only indexes abctippingguide.com.
//    Preview deploys (e.g. abc123.abctippingguide.pages.dev) are not affected.
// 2. Bots probing for secret files (.env, .git, wp-login, .php) get a bare 404
//    straight away instead of the homepage.
const SCAN = /^\/(?!\.well-known\/)\.|\.(php|env|ini|sql|bak|log|ya?ml)$|^\/(wp-|wordpress|phpmyadmin|cgi-bin|vendor\/|xmlrpc|assets\/index\/)/i;

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'abctippingguide.pages.dev') {
    url.hostname = 'abctippingguide.com';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  if (SCAN.test(url.pathname)) {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' }
    });
  }
  return context.next();
}
