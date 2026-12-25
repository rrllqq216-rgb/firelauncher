const crypto = require('crypto');
const { Authflow } = require('prismarine-auth');
const { cacheFactory, removeCache } = require('./secure-cache');

const CLIENT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function offlineUuid(name) {
  const h = crypto.createHash('md5').update(`OfflinePlayer:${name}`, 'utf8').digest();
  h[6] = (h[6] & 0x0f) | 0x30;
  h[8] = (h[8] & 0x3f) | 0x80;
  return [...h]
    .map((b, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + b.toString(16).padStart(2, '0'))
    .join('');
}

function loginOffline(username) {
  const name = String(username || '').trim();
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(name)) {
    throw new Error('Имя игрока: 3-16 символов, латиница, цифры и _');
  }
  return {
    id: 'offline:' + name.toLowerCase(),
    type: 'offline',
    uuid: offlineUuid(name),
    username: name
  };
}

async function loginMicrosoft(accountId, clientId, onDeviceCode) {
  if (!CLIENT_ID_RE.test(String(clientId || ''))) {
    throw new Error('Укажите корректный Azure Client ID в настройках, чтобы включить вход через Microsoft');
  }
  const flow = new Authflow(
    accountId,
    cacheFactory,
    { flow: 'msal', authTitle: clientId },
    (code) =>
      onDeviceCode({
        message: code.message,
        userCode: code.user_code,
        verificationUri: code.verification_uri,
        expiresIn: code.expires_in
      })
  );
  const result = await flow.getMinecraftJavaToken({ fetchProfile: true });
  if (!result?.profile?.id || !result?.profile?.name || !result?.token) {
    throw new Error('Не удалось получить профиль Java Edition для этого аккаунта');
  }
  return {
    id: accountId,
    type: 'microsoft',
    uuid: result.profile.id,
    username: result.profile.name,
    accessToken: result.token
  };
}

function forgetMicrosoft(accountId) {
  for (const name of ['msa-cache', 'xbl-cache', 'mca-cache', accountId]) removeCache(name);
}

module.exports = { offlineUuid, loginOffline, loginMicrosoft, forgetMicrosoft };
