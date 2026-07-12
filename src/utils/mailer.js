'use strict';

const config = require('../config');

// Pluggable mailer hook. In dev it logs the message to the server console so
// verification / reset codes are visible without a real provider. Drop in a
// real transport (SES, SendGrid, ...) later behind this same sendMail(...)
// interface — callers don't change.
async function sendMail({ to, subject, text }) {
  if (config.env === 'production') {
    // Fail loudly rather than silently dropping real mail in production.
    throw new Error('No production mail transport configured');
  }

  // eslint-disable-next-line no-console
  console.log(
    `\n========== [DEV MAILER] ==========\n` +
      `to:      ${to}\n` +
      `subject: ${subject}\n` +
      `${text}\n` +
      `==================================\n`
  );
}

module.exports = { sendMail };
