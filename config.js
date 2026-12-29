'use strict';
const path = require('node:path');

function getConfig(env, rootDir) {
  const cloud = Boolean(env.RAILWAY_ENVIRONMENT || env.RAILWAY_ENVIRONMENT_NAME || env.RAILWAY_PROJECT_ID);
  const mount = env.RAILWAY_VOLUME_MOUNT_PATH;
  if (cloud && mount !== '/data') {
    throw new Error('Attach Railway persistent volume at /data before starting this bot.');
  }
  const dataDir = path.resolve(mount || env.BOT_DATA_DIR || path.join(rootDir, 'data'));
  const args = [];
  // Railway containers may not provide browser sandbox privileges.
  // Keep this opt-in for local runs; Docker sets it only for the isolated container.
  if (env.CHROMIUM_NO_SANDBOX === '1') args.push('--no-sandbox', '--disable-setuid-sandbox');
  if (env.CONTAINER_MODE === '1') args.push('--disable-dev-shm-usage');
  return {
    cloud,
    dataDir,
    privateQR: cloud || env.PRIVATE_QR === '1',
    browser: {
      headless: true,
      args,
      ...(env.CHROMIUM_PATH ? { executablePath: env.CHROMIUM_PATH } : {})
    }
  };
}
module.exports = { getConfig };
