// Turns common Mongoose errors into a friendly message; returns null for unknown errors.
module.exports = function friendlyError(err, duplicateMessage) {
  if (err && err.code === 11000) return duplicateMessage || 'That record already exists.';
  if (err && err.name === 'ValidationError') return Object.values(err.errors).map((e) => e.message).join(' ');
  if (err && err.name === 'CastError') return 'Invalid value supplied.';
  return null;
};
