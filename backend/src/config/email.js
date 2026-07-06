import dotenv from "dotenv";
dotenv.config();

import nodemailer from "nodemailer";

// Create transporter lazily — only when sendOTPEmail is called
// This ensures process.env is loaded by then
const getTransporter = () => {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendOTPEmail = async (toEmail, firstName, otp) => {
  const transporter = getTransporter(); // created fresh each call

  console.log("Sending email with user:", process.env.EMAIL_USER);

  const mailOptions = {
    from: `"CodeArena" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: "Verify your CodeArena account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #0f0f0f; color: #e8e8e8; border-radius: 12px;">
        <h2 style="color: #4a9eff; margin-bottom: 8px;">CodeArena</h2>
        <h3 style="margin-bottom: 24px;">Verify your email address</h3>
        <p style="color: #a0a0a0; margin-bottom: 24px;">
          Hi ${firstName}, thanks for signing up! Use the OTP below to verify your account.
        </p>
        <div style="background: #1e1e1e; border: 1px solid #2a2a2a; border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
          <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #4a9eff;">
            ${otp}
          </span>
        </div>
        <p style="color: #606060; font-size: 13px;">
          This OTP expires in 10 minutes. If you did not create an account, ignore this email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};