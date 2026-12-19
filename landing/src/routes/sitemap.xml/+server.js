// Static site: every page route is listed, so the sitemap never goes stale.
// Pattern: hou-yi/patterns/seo-files
export const prerender = false

const ROUTES = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
	.map((file) => file.replace('/src/routes', '').replace('/+page.svelte', '').replace(/\/\([^)]+\)/g, '') || '/')
	.filter((route) => !route.includes('['))

/** @param {{ url: URL }} event */
export function GET({ url }) {
	const urls = ROUTES.map((route) => `	<url><loc>${url.origin}${route === '/' ? '/' : route}</loc></url>`).join('\n')
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' }
	})
}
