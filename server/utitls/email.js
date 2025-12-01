import nodemailer from "nodemailer";

// Validate SMTP configuration
const validateSMTPConfig = () => {
  const required = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.warn(`Missing SMTP environment variables: ${missing.join(", ")}`);
    return false;
  }
  return true;
};

// Create transporter only if config is valid
let transporter = null;
if (validateSMTPConfig()) {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === "true", // true for 465
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } catch (error) {
    console.error("Failed to create email transporter:", error);
  }
}

export const sendPasswordResetEmail = async (to, resetLink) => {
  // Check if transporter is configured
  if (!transporter) {
    throw new Error("Email service is not configured. Please check SMTP environment variables.");
  }

  // Get frontend URL with fallback
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const appName = process.env.APP_NAME || "CONVO App";

  // Enhanced HTML email template with better styling
  const htmlTemplate = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset Request</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f4;">
        <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f4f4f4;">
          <tr>
            <td style="padding: 40px 20px;">
              <table role="presentation" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <tr>
                  <td style="padding: 40px 40px 20px; text-align: center; background-color: #1C1E21; border-radius: 8px 8px 0 0;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: bold;">${appName}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin: 0 0 20px; color: #1C1E21; font-size: 20px; font-weight: 600;">Password Reset Request</h2>
                    <p style="margin: 0 0 20px; color: #666666; font-size: 16px; line-height: 1.5;">
                      You requested to reset your password. Click the button below to create a new password:
                    </p>
                    <table role="presentation" style="margin: 30px 0;">
                      <tr>
                        <td style="text-align: center;">
                          <a href="${resetLink}" style="display: inline-block; padding: 14px 32px; background-color: #00A3FF; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Reset Password</a>
                        </td>
                      </tr>
                    </table>
                    <p style="margin: 20px 0 0; color: #999999; font-size: 14px; line-height: 1.5;">
                      Or copy and paste this link into your browser:<br>
                      <a href="${resetLink}" style="color: #00A3FF; word-break: break-all;">${resetLink}</a>
                    </p>
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e0e0e0;">
                    <p style="margin: 0; color: #999999; font-size: 12px; line-height: 1.5;">
                      <strong>Important:</strong> This link will expire in 1 hour. If you didn't request this password reset, please ignore this email.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 40px; background-color: #f9f9f9; border-radius: 0 0 8px 8px; text-align: center;">
                    <p style="margin: 0; color: #999999; font-size: 12px;">
                      © ${new Date().getFullYear()} ${appName}. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: `"${appName}" <${process.env.SMTP_USER}>`,
      to,
      subject: "Password Reset Request - " + appName,
      html: htmlTemplate,
    });
  } catch (error) {
    console.error("Failed to send password reset email:", error);
    throw new Error("Failed to send email. Please try again later.");
  }
};
