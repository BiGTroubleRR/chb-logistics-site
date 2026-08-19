// Vercel serverless function: POST /api/contact
// Sends the contact-form submission to CONTACT_TO_EMAIL via the Resend API.
// Requires the RESEND_API_KEY environment variable to be set in the Vercel project.

const TO_EMAIL = process.env.CONTACT_TO_EMAIL || 'info@chb-prague.com';
const FROM_EMAIL = process.env.CONTACT_FROM_EMAIL || 'CHB Logistics website <onboarding@resend.dev>';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const { fname, lname, email, message, company, lang } = body;

  // Honeypot: real visitors never fill this hidden field.
  if (company) {
    return res.status(200).json({ ok: true });
  }

  if (!fname || !lname || !email || !message) {
    return res.status(400).json({ ok: false, error: 'missing_fields' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, error: 'invalid_email' });
  }

  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not configured');
    return res.status(500).json({ ok: false, error: 'not_configured' });
  }

  const subject = `CHB Logistics — nová zpráva z webu / new website message — ${fname} ${lname}`;
  const html = `
    <p><strong>Jméno / Name:</strong> ${escapeHtml(fname)} ${escapeHtml(lname)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Jazyk / Language:</strong> ${escapeHtml(lang || 'cs')}</p>
    <p><strong>Zpráva / Message:</strong></p>
    <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
  `;

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [TO_EMAIL],
        reply_to: email,
        subject,
        html,
      }),
    });

    if (!resendRes.ok) {
      const detail = await resendRes.text();
      console.error('Resend API error', resendRes.status, detail);
      return res.status(502).json({ ok: false, error: 'send_failed' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Contact form send failed', err);
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
};
