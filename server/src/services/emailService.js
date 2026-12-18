
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

export const sendEnquiryNotification = async (enquiry) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not configured.');
  }

  const to = process.env.ENQUIRY_TO_EMAIL;
  const from = process.env.ENQUIRY_FROM_EMAIL;

  if (!to || !from) {
    throw new Error('Enquiry email configuration is incomplete.');
  }

  const name = escapeHtml(enquiry.name);
  const email = escapeHtml(enquiry.email);
  const phone = escapeHtml(enquiry.phone || 'Not provided');
  const service = escapeHtml(enquiry.service);
  const budget = escapeHtml(enquiry.budget);
  const message = escapeHtml(enquiry.message).replace(/\n/g, '<br/>');

  const { data, error } = await resend.emails.send({
    from,
    to: [to],
    replyTo: enquiry.email,
    subject: `New MORAIS enquiry — ${enquiry.name}`,
    html: `
      <div style="font-family:Arial,sans-serif;color:#1a1916;max-width:640px;margin:auto">
        <h2 style="color:#233B78">New Website Enquiry</h2>
        <p>A new enquiry has been submitted through the MORAIS website.</p>

        <table cellpadding="10" cellspacing="0"
          style="width:100%;border-collapse:collapse">
          <tr><td><strong>Name</strong></td><td>${name}</td></tr>
          <tr><td><strong>Email</strong></td><td>${email}</td></tr>
          <tr><td><strong>Phone</strong></td><td>${phone}</td></tr>
          <tr><td><strong>Service</strong></td><td>${service}</td></tr>
          <tr><td><strong>Budget</strong></td><td>${budget}</td></tr>
        </table>

        <h3>Project Description</h3>
        <p style="line-height:1.7">${message}</p>

        <hr/>
        <p style="color:#777;font-size:12px">
          MORAIS Architecture | Interior | Construction
        </p>
      </div>
    `,
  });

  if (error) {
    throw new Error(error.message || 'Resend could not send the notification.');
  }

  return data;
};
