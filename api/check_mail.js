import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const client = new ImapFlow({
    host: 'imap.qq.com',
    port: 993,
    secure: true,
    auth: {
      user: process.env.TO_EMAIL,
      pass: process.env.QQ_AUTH_CODE
    }
  });
  try {
    await client.connect();
    await client.mailboxOpen('INBOX');
    const messages = [];
    for await (const msg of client.fetch('1:*', { source: true })) {
      const parsed = await simpleParser(msg.source);
      messages.push({
        from: parsed.from?.text,
        subject: parsed.subject,
        text: parsed.text
      });
    }
    await client.logout();
    res.status(200).json({ ok: true, list: messages });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
}
