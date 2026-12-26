const Notification = require('../models/Notification');

/**
 * Create in-app notification and dispatch simulated Email/SMS/Push channels.
 */
async function sendNotification({ userId, type, title, message, channels = ['IN_APP', 'EMAIL'] }) {
  const docs = channels.map((channel) => ({
    userId,
    channel,
    type,
    title,
    message,
  }));
  return Notification.insertMany(docs);
}

module.exports = { sendNotification };
