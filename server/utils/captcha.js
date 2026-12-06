const svgCaptcha = require('svg-captcha');
const crypto = require('crypto');

// In-memory token cache with auto-expiry (5 mins)
const captchaStore = new Map();

// Periodic cleanup
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of captchaStore.entries()) {
    if (value.expiresAt < now) {
      captchaStore.delete(key);
    }
  }
}, 60000);

const generateCaptcha = () => {
  const captcha = svgCaptcha.create({
    size: 5,
    noise: 2,
    color: true,
    background: '#f1f5f9',
    width: 130,
    height: 42,
    fontSize: 42
  });

  const captchaId = crypto.randomBytes(16).toString('hex');
  const textHash = crypto.createHash('sha256').update(captcha.text.toLowerCase()).digest('hex');

  captchaStore.set(captchaId, {
    hash: textHash,
    expiresAt: Date.now() + 5 * 60 * 1000 // 5 minutes validity
  });

  return {
    captchaId,
    data: captcha.data // SVG string
  };
};

const verifyCaptcha = (captchaId, userInput) => {
  if (!captchaId || !userInput) return false;

  const record = captchaStore.get(captchaId);
  if (!record) return false;

  // Immediately delete to prevent replay attacks
  captchaStore.delete(captchaId);

  if (Date.now() > record.expiresAt) return false;

  const inputHash = crypto.createHash('sha256').update(userInput.trim().toLowerCase()).digest('hex');
  return inputHash === record.hash;
};

module.exports = {
  generateCaptcha,
  verifyCaptcha
};
