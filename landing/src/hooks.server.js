const CRAWLER_FILES = ['/robots.txt', '/sitemap.xml', '/llms.txt']
// Pages whose response depends on the visitor (cookies): never cached at the edge
const VISITOR_PAGES = []
const CACHE = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400'

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const response = await resolve(event, {
		preload: ({ type, path }) => ['js', 'css', 'font'].includes(type) || path.includes('/important/'),
	})

	// Pages, their __data.json and the crawler files are served from Vercel's edge
	const isHtml = response.headers.get('content-type')?.startsWith('text/html') && !response.headers.has('cache-control')
	const cacheable =
		event.request.method === 'GET' &&
		!VISITOR_PAGES.includes(event.url.pathname) &&
		response.status === 200 &&
		!response.headers.has('set-cookie') &&
		(isHtml || event.isDataRequest || CRAWLER_FILES.includes(event.url.pathname))
	if (cacheable) response.headers.set('Cache-Control', CACHE)

	return response
}
