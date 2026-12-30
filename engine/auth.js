/* Logowanie Microsoft → Xbox → Minecraft. Hasło widzi tylko strona Microsoftu; launcher dostaje tokeny. */
const crypto = require('crypto');
const { net, Cancelled } = require('./net');

/* Bez własnej aplikacji Azure używamy publicznego identyfikatora klienta Minecrafta. Docelowo wpisz swój w config.json (msClientId). */
const LEGACY = '00000000402b5328', LEGACY_REDIRECT = 'https://login.live.com/oauth20_desktop.srf', SCOPE = 'XboxLive.signin offline_access';
class AuthError extends Error { constructor(code, message, relogin = false) { super(message); this.auth = code; this.relogin = relogin; } }
const T = {
  expired: () => new AuthError('expired', 'Sesja wygasła. Zaloguj się ponownie, żeby grać.', true),
  offline: () => Object.assign(new AuthError('offline', 'Brak połączenia z serwerami logowania. Sprawdź internet i spróbuj ponownie.'), { offline: true }),
  busy: () => new AuthError('busy', 'Za dużo prób logowania. Odczekaj kilka minut i spróbuj ponownie.'),
  down: () => new AuthError('down', 'Serwery logowania mają teraz problem. Spróbuj za kilka minut.'),
  app: () => new AuthError('app', 'Microsoft nie zatwierdził jeszcze identyfikatora tego launchera do logowania w Minecrafcie.'),
  noGame: () => new AuthError('noGame', 'To konto nie ma Minecraft Java Edition. Sprawdź, czy to na pewno to konto, na którym kupiono grę.'),
  noName: () => new AuthError('noName', 'Masz grę, ale konto nie ma jeszcze nicku. Ustaw go na minecraft.net i zaloguj się ponownie.')
};
const XERR = { 2148916233: 'To konto Microsoft nie ma jeszcze profilu Xbox. Załóż go na xbox.com i spróbuj ponownie.', 2148916235: 'Xbox Live nie działa w kraju tego konta.', 2148916236: 'Konto wymaga potwierdzenia wieku na xbox.com.', 2148916237: 'Konto wymaga potwierdzenia wieku na xbox.com.', 2148916238: 'To konto dziecka. Dorosły musi dodać je do rodziny Microsoft.', 2148916227: 'Konto Xbox jest zablokowane.' };

/* Jedno zapytanie z limitem czasu i ponowieniem przy chwilowych błędach */
async function call(url, { body, form, token, signal } = {}) {
  for (let i = 0; ; i++) {
    if (signal && signal.aborted) throw new Cancelled(); let r;
    try {
      const t = AbortSignal.timeout(20000);
      r = await fetch(net.rewrite(url), { method: body || form ? 'POST' : 'GET', signal: signal ? AbortSignal.any([signal, t]) : t, headers: { Accept: 'application/json', 'User-Agent': net.agent, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : form ? new URLSearchParams(form).toString() : undefined });
    } catch { if (signal && signal.aborted) throw new Cancelled(); if (i < 2) { await new Promise((ok) => setTimeout(ok, net.delay * 2 ** i)); continue; } throw T.offline(); }
    if (r.status >= 500 && i < 2) { await new Promise((ok) => setTimeout(ok, net.delay * 2 ** i)); continue; }
    if (r.status === 429) throw T.busy(); if (r.status >= 500) throw T.down(); let data = {}; try { data = await r.json(); } catch { /* pusta odpowiedź */ } return { ok: r.ok, status: r.status, data };
  }
}
const own = (cid) => cid && cid !== LEGACY;
const tokenUrl = (cid) => (own(cid) ? 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token' : 'https://login.live.com/oauth20_token.srf');
const b64 = (b) => b.toString('base64url');
/* Adres oficjalnej strony logowania. state i PKCE chronią przed podmianą odpowiedzi. */
function begin(cid, redirect) {
  const state = b64(crypto.randomBytes(24)), verifier = b64(crypto.randomBytes(48)), id = cid || LEGACY, to = redirect || LEGACY_REDIRECT;
  const q = new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: to, scope: SCOPE, prompt: 'select_account', state, ...(own(id) ? { code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256' } : {}) });
  return { url: `${own(id) ? 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize' : 'https://login.live.com/oauth20_authorize.srf'}?${q}`, state, verifier, redirect: to, cid: id };
}
/* Wyciąga kod z adresu powrotnego i sprawdza, że to odpowiedź na nasze pytanie */
function codeFrom(url, flow) { const q = new URL(url).searchParams; if (q.get('error')) throw q.get('error') === 'access_denied' ? new Cancelled() : new AuthError('ms', 'Microsoft odrzucił logowanie. Spróbuj ponownie.'); if (q.get('state') !== flow.state) throw new AuthError('state', 'Odpowiedź logowania nie pasuje do zapytania. Dla bezpieczeństwa zaczynamy od nowa.'); const c = q.get('code'); if (!c) throw new AuthError('ms', 'Microsoft nie zwrócił kodu logowania. Spróbuj ponownie.'); return c; }
async function tokens(cid, form, signal) { const r = await call(tokenUrl(cid), { form: { client_id: cid, ...form }, signal }); if (!r.ok) { if (form.grant_type === 'refresh_token') throw T.expired(); throw new AuthError('ms', 'Microsoft odrzucił logowanie. Spróbuj ponownie.'); } return r.data; }
const exchange = (flow, code, signal) => tokens(flow.cid, { grant_type: 'authorization_code', code, redirect_uri: flow.redirect, ...(own(flow.cid) ? { code_verifier: flow.verifier, scope: SCOPE } : {}) }, signal).then((ms) => chain(ms, flow.cid, signal));
const refresh = (rt, cid, signal) => tokens(cid || LEGACY, { grant_type: 'refresh_token', refresh_token: rt, ...(own(cid) ? { scope: SCOPE } : {}) }, signal).then((ms) => chain({ refresh_token: rt, ...ms }, cid || LEGACY, signal));
async function chain(ms, cid, signal) {
  const xbl = await call('https://user.auth.xboxlive.com/user/authenticate', { signal, body: { Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${ms.access_token}` }, RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT' } }); if (!xbl.ok) throw new AuthError('xbox', 'Xbox Live odrzucił logowanie. Spróbuj ponownie.', true);
  const x = await call('https://xsts.auth.xboxlive.com/xsts/authorize', { signal, body: { Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.data.Token] }, RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT' } }); if (!x.ok) throw new AuthError('xsts', XERR[x.data.XErr] || 'Xbox Live nie wpuścił tego konta. Zaloguj się na xbox.com i sprawdź komunikaty.');
  const m = await call('https://api.minecraftservices.com/authentication/login_with_xbox', { signal, body: { identityToken: `XBL3.0 x=${x.data.DisplayClaims.xui[0].uhs};${x.data.Token}` } }); if (m.status === 403) throw T.app(); if (!m.ok || !m.data.access_token) throw new AuthError('mc', 'Serwer Minecrafta odrzucił logowanie. Spróbuj ponownie.');
  const token = m.data.access_token, p = await profile(token, signal); let xuid = ''; try { xuid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).xuid || ''; } catch { /* token bez danych */ }
  return { uuid: p.id, name: p.name, skin: (p.skins || []).find((s) => s.state === 'ACTIVE') || null, token, xuid, exp: Date.now() + (m.data.expires_in || 86400) * 1000, refresh: ms.refresh_token, cid };
}
async function profile(token, signal) {
  const p = await call('https://api.minecraftservices.com/minecraft/profile', { token, signal }); if (p.ok && p.data.id) return p.data; if (p.status === 401) throw T.expired(); if (p.status !== 404) throw T.down();
  const e = await call('https://api.minecraftservices.com/entitlements/mcstore', { token, signal }); throw ((e.data.items || []).some((i) => /^(product|game)_minecraft$/.test(i.name)) ? T.noName : T.noGame)();
}
module.exports = { begin, codeFrom, exchange, refresh, profile, AuthError, LEGACY, own, T };
