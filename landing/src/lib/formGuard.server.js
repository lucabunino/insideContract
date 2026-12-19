import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '$env/dynamic/private'

// Contact form anti-spam: signed render timestamp (time trap) + content checks.
// FORM_SECRET should be set on Vercel; until then a key derived from EMAIL_PASSWORD keeps it working.
const MIN_AGE = 3 * 1000
const MAX_AGE = 24 * 60 * 60 * 1000

function key() {
	if (env.FORM_SECRET) return env.FORM_SECRET
	return createHash('sha256').update(`form-token:${env.EMAIL_PASSWORD ?? ''}`).digest('hex')
}

function sign(ts) {
	return createHmac('sha256', key()).update(String(ts)).digest('base64url')
}

export function createToken() {
	const ts = Date.now()
	return `${ts}.${sign(ts)}`
}

/** @returns {'ok' | 'missing' | 'invalid' | 'fast' | 'expired'} */
export function checkToken(token) {
	if (!token || typeof token !== 'string') return 'missing'
	const [ts, sig] = token.split('.')
	if (!/^\d{10,16}$/.test(ts ?? '') || !sig) return 'invalid'
	const expected = Buffer.from(sign(ts))
	const given = Buffer.from(sig)
	if (expected.length !== given.length || !timingSafeEqual(expected, given)) return 'invalid'
	const age = Date.now() - Number(ts)
	if (age < MIN_AGE) return 'fast'
	if (age > MAX_AGE) return 'expired'
	return 'ok'
}

const URL_RE = /(https?:\/\/|www\.|\[url=|<a\s)/gi

export function countLinks(text) {
	return (text.match(URL_RE) ?? []).length
}

// Strip CR/LF and other control chars from anything that may end up in a mail header
export function headerSafe(value) {
	return value.replace(/[\r\n\t\0\u2028\u2029]+/g, ' ').trim()
}

export function escapeHtml(value) {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}
