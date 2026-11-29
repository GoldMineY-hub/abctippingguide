// Send the old Cloudflare Pages address to the real domain (301),
// so Google only indexes abctippingguide.com.
// Preview deploys (e.g. abc123.abctippingguide.pages.dev) are not affected.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'abctippingguide.pages.dev') {
    url.hostname = 'abctippingguide.com';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
