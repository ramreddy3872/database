const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const VALID_ROLES = new Set(['admin', 'manager', 'staff', 'customer']);
const VALID_USER_STATUSES = new Set(['active', 'inactive']);
const VALID_PRODUCT_STATUSES = new Set(['active', 'archived']);
const VALID_ORDER_STATUSES = new Set(['pending', 'processing', 'shipped', 'delivered', 'cancelled']);

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function parseNonNegativeInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

function parsePositiveDecimal(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
}

function sanitizeString(value, maxLength = 255) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

module.exports = {
  VALID_ROLES,
  VALID_USER_STATUSES,
  VALID_PRODUCT_STATUSES,
  VALID_ORDER_STATUSES,
  isValidEmail,
  parsePositiveInt,
  parseNonNegativeInt,
  parsePositiveDecimal,
  sanitizeString,
};
