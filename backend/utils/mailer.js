const nodemailer = require('nodemailer');
const env = require('../config/env');

const transporterConfig = env.EMAIL_HOST
  ? {
      host: env.EMAIL_HOST,
      port: env.EMAIL_PORT,
      secure: env.EMAIL_SECURE,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
    }
  : {
      service: env.EMAIL_SERVICE,
      auth: {
        user: env.EMAIL_USER,
        pass: env.EMAIL_PASS,
      },
    };

const transporter = nodemailer.createTransport(transporterConfig);

const sendInviteEmail = async (to, name, inviteLink, deadlineText, exactExpiry) => {
  const mailOptions = {
    from: `"${env.EMAIL_FROM_NAME}" <${env.EMAIL_USER}>`,
    to,
    subject: `Your ${env.COMPANY_NAME} Hiring Assessment Invitation`,
    html: `
      <h2>Hello ${name},</h2>
      <p>You have been invited to take a hiring assessment for ${env.COMPANY_NAME}.</p>
      <p><strong>Deadline:</strong> ${deadlineText} (Expires on: ${exactExpiry})</p>
      <p>Please click the link below to access your test:</p>
      <a href="${inviteLink}" style="padding: 10px 20px; background-color: #d32f2f; color: white; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px; margin-bottom: 10px;">Start Assessment</a>
      <p>This link is unique to you. Do not share it with anyone.</p>
      <br />
      <p>Best Regards,</p>
      <p>${env.COMPANY_NAME} Hiring Team</p>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error(`Email could not be sent to ${to}:`, error.message);
  }
};

module.exports = { sendInviteEmail };
