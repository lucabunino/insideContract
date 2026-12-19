import nodemailer from 'nodemailer'
import { dev } from '$app/environment'
import { env } from '$env/dynamic/private'
import { EMAIL, EMAIL_PASSWORD } from '$env/static/private'

// Local testing only: CONTACT_DRY_RUN=1 npm run dev logs the mail instead of sending it
const dryRun = dev && env.CONTACT_DRY_RUN === '1'

const transporter = dryRun
	? nodemailer.createTransport({ jsonTransport: true })
	: nodemailer.createTransport({
			host: 'smtp.gmail.com',
			port: 465,
			secure: true,
			auth: {
				user: EMAIL,
				pass: EMAIL_PASSWORD,
			},
		})

if (dryRun) {
	const send = transporter.sendMail.bind(transporter)
	transporter.sendMail = async (mail) => {
		const info = await send(mail)
		console.log('contact: DRY RUN, would send', info.message)
		return info
	}
} else {
	transporter.verify((error) => {
		if (error) console.error(error)
		else console.log('Server is ready to take our messages')
	})
}

export default transporter
