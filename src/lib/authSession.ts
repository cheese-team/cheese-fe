// 인증 정보가 아닌 캐시 무효화용 표식이다.
export const AUTH_SESSION_COOKIE = 'cheese_session_revision';
export const AUTH_SESSION_EVENT = 'cheese:session-changed';

export function getAuthSessionRevision(cookie = document.cookie) {
  return (
    cookie
      .split(';')
      .map((value) => value.trim())
      .find((value) => value.startsWith(`${AUTH_SESSION_COOKIE}=`)) ?? ''
  );
}

export function notifyAuthSessionChanged() {
  document.cookie = `${AUTH_SESSION_COOKIE}=${crypto.randomUUID()}; Path=/; SameSite=Lax`;
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(AUTH_SESSION_EVENT);
    channel.postMessage('changed');
    channel.close();
  }
}
