const express = require('express');
const nodemailer = require('nodemailer');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

const transporter = nodemailer.createTransport({
  host: 'smtp.qq.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.QQ_EMAIL,
    pass: process.env.QQ_EMAIL_PASS
  }
});

app.post('/api/send_mail', async (req, res) => {
  console.log("【调试】收到发邮件请求，进入接口");
  try {
    const { sender_name, subject, content, to } = req.body;
    console.log("【调试】收件人：", to, "发件昵称：", sender_name, "主题：", subject);

    const info = await transporter.sendMail({
      from: `"${sender_name}" <${process.env.QQ_EMAIL}>`,
      to,
      subject,
      text: content
    });

    console.log("【调试】邮件发送成功：", info.messageId);
    return res.json({ ok: true, msg: "发送成功", messageId: info.messageId });
  } catch (err) {
    console.error("【调试】发送失败：", err);
    return res.json({ ok: false, msg: "发送失败", error: err.message });
  }
});

app.listen(port, () => {
  console.log(`服务启动，监听端口 ${port}`);
});
