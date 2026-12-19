import { json } from '@sveltejs/kit'
import { createToken } from '$lib/formGuard.server.js'

// Fresh signed timestamp for the contact form; the page HTML itself is edge-cached, so it can't carry one
export function GET() {
	return json({ token: createToken() }, { headers: { 'cache-control': 'no-store' } })
}
