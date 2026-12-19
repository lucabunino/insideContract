// llms.txt: a plain summary for AI crawlers, built from the home page's title/description
// and the sitemap, so it follows the content without its own queries. Cached at the edge
// by hooks.server.js (crawler files). Pattern: hou-yi/patterns/seo-files
export const prerender = false

function decode(text) {
	return text
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&#x27;/g, "'")
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
}

/** @param {{ url: URL, fetch: typeof fetch }} event */
export async function GET({ url, fetch }) {
	const [home, sitemap] = await Promise.all([
		fetch('/').then((r) => (r.ok ? r.text() : '')).catch(() => ''),
		fetch('/sitemap.xml').then((r) => (r.ok ? r.text() : '')).catch(() => '')
	])
	const title = decode(home.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() || url.host)
	const description = decode(home.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim() || '')
	const pages = [...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])

	const lines = [`# ${title}`, '']
	if (description) lines.push(`> ${description}`, '')
	if (pages.length) lines.push('## Pages', '', ...pages.map((page) => `- [${page.replace(/^https?:\/\/[^/]+/, '') || '/'}](${page})`), '')
	lines.push(`Sitemap: ${url.origin}/sitemap.xml`, '')

	return new Response(lines.join('\n'), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	})
}
