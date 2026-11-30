import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { to, subject, text } = req.body;
  const transporter = nodemailer.createTransport({
    host: 'smtp.qq.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.QQ_EMAIL,
      pass: process.env.QQ_AUTH_CODE
    }
  });
  try {
    await transporter.sendMail({
      from: process.env.QQ_EMAIL,
      to,
      subject,
      text
    });
    res.status(200).json({ ok: true, msg: '发送成功' });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
}
