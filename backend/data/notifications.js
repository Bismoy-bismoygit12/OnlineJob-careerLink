const toNotification = (row) => ({
  _id: String(row.id),
  type: row.type,
  message: row.message,
  isRead: Boolean(row.is_read),
  createdAt: row.created_at,
});

const notify = (query, userId, type, message) =>
  query("INSERT INTO notifications (user_id, type, message, created_at) VALUES (?, ?, ?, ?)", [userId, type, message, new Date()]);

module.exports = { toNotification, notify };
