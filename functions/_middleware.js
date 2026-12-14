// 1. One address only: every request that is not https://abctippingguide.com
//    (www.abctippingguide.com, abctippingguide.pages.dev) gets a permanent
//    301 redirect to the same path on abctippingguide.com, so Google indexes
//    one copy of the site.
// 2. Preview deploys (e.g. abc123.abctippingguide.pages.dev) keep working for
//    testing, but send "noindex" so Google never indexes them.
// 3. Bots probing for secret files (.env, .git, wp-login, .php) get a bare 404
//    straight away instead of the homepage.
const MAIN_HOST = 'abctippingguide.com';
const REDIRECT_HOSTS = new Set(['www.abctippingguide.com', 'abctippingguide.pages.dev']);
const SCAN = /^\/(?!\.well-known\/)\.|\.(php|env|ini|sql|bak|log|ya?ml)$|^\/(wp-|wordpress|phpmyadmin|cgi-bin|vendor\/|xmlrpc|assets\/index\/)/i;

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  if (REDIRECT_HOSTS.has(host)) {
    const target = 'https://' + MAIN_HOST + url.pathname + url.search;
    return new Response(null, {
      status: 301,
      headers: {
        'location': target,
        'cache-control': 'public, max-age=86400',
        'x-robots-tag': 'noindex'
      }
    });
  }

  if (SCAN.test(url.pathname)) {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' }
    });
  }

  const response = await context.next();

  // Preview deploys and any other unexpected host: serve, but never index.
  if (host !== MAIN_HOST) {
    const copy = new Response(response.body, response);
    copy.headers.set('x-robots-tag', 'noindex, nofollow');
    return copy;
  }
  return response;
}
