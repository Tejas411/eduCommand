import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = 'EduCommand <no-reply@educommand.app>'

export async function sendInviteEmail({
  to,
  inviteUrl,
  schoolName,
  role,
}: {
  to: string
  inviteUrl: string
  schoolName: string
  role: string
}) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `You've been invited to join ${schoolName} on EduCommand`,
    html: `
      <h2>You're invited!</h2>
      <p>You have been invited to join <strong>${schoolName}</strong> on EduCommand as a <strong>${role}</strong>.</p>
      <p><a href="${inviteUrl}" style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block">Accept Invitation</a></p>
      <p style="color:#6b7280;font-size:14px">This link expires in 24 hours.</p>
    `,
  })
}

export async function sendNoticeEmail({
  to,
  noticeTitle,
  noticeBody,
  schoolName,
}: {
  to: string[]
  noticeTitle: string
  noticeBody: string
  schoolName: string
}) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: `[${schoolName}] ${noticeTitle}`,
    html: `
      <h2>${noticeTitle}</h2>
      <div>${noticeBody.replace(/\n/g, '<br/>')}</div>
      <hr style="margin:24px 0"/>
      <p style="color:#6b7280;font-size:12px">Sent via EduCommand — ${schoolName}</p>
    `,
  })
}
