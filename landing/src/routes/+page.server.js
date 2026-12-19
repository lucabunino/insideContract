import { EMAIL } from '$env/static/private'
import transporter from '$lib/emailSetup.server.js'
import { checkToken, countLinks, escapeHtml, headerSafe } from '$lib/formGuard.server.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX = { name: 100, company: 150, email: 254, message: 5000 }
const MAX_LINKS = 2

const field = (formData, name) => String(formData.get(name) ?? '').trim()

// Bots get the same answer as a real send, so they have no signal to adapt to
function fakeSuccess(reason) {
	console.warn(`contact: dropped (${reason})`)
	return { success: true }
}

export const actions = {
	create: async ({ request }) => {
		try {
			const formData = await request.formData()

			// Honeypot: invisible to humans, bots fill it
			if (field(formData, 'website')) return fakeSuccess('honeypot')

			// Time trap: signed timestamp from /api/form-token
			const token = checkToken(formData.get('token'))
			if (token === 'invalid') return fakeSuccess('bad token')
			if (token === 'fast') return fakeSuccess('too fast')
			if (token === 'missing' || token === 'expired') return { success: false, retry: true }

			let name = field(formData, 'name')
			let company = field(formData, 'company')
			const email = field(formData, 'email')
			const message = field(formData, 'message')

			const emptyFields = []
			if (!email || email.length > MAX.email || !EMAIL_RE.test(email)) emptyFields.push('email')
			if (!message) emptyFields.push('message')
			if (emptyFields.length) return { success: false, empty: true, emptyFields }

			if (name.length > MAX.name || company.length > MAX.company || message.length > MAX.message) {
				return { success: false }
			}

			// Content checks: links in name/company or a link-stuffed message are spam
			if (countLinks(name) || countLinks(company)) return fakeSuccess('link in name/company')
			if (countLinks(message) > MAX_LINKS) return fakeSuccess('too many links')

			name = headerSafe(name) || 'non specificato'
			company = headerSafe(company) || 'non specificato'
			const replyTo = headerSafe(email)

			const text = `insidecontract.com | Nuovo messaggio da: ${name}, azienda: ${company}, email: ${replyTo}, messaggio: ${message}`
			const html = `
			<p>Hai ricevuto un nuovo messaggio da: ${escapeHtml(name)}, azienda: ${escapeHtml(company)}, email: <a href="mailto:${escapeHtml(replyTo)}">${escapeHtml(replyTo)}</a></p>
			<p>${escapeHtml(message).replace(/\r?\n/g, '<br>')}</p>
			`

			await transporter.sendMail({
				from: EMAIL,
				to: 'info@insidecontract.it',
				replyTo,
				subject: `insidecontract.com | Messaggio da ${replyTo}`,
				text,
				html,
			})
			return { success: true }
		} catch (error) {
			console.error(error)
		}
		return { success: false }
	},
}
