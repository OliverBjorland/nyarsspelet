// Nätverk för tv-sidan (spelledaren). Telefonerna ansluter direkt hit via WebRTC (PeerJS).
// Inget konto behövs: PeerJS gratis molntjänst används bara för att hitta varandra.

const HKEY = 'spelhubben-host-id';
let peer = null;
let handlers = {};
let buzzers = {}; // Jeopardys egna: onJoin och onBuzz
const phone = {}; // övriga spel: meddelandets namn -> funktion(spelar-id, meddelande)
let status = 'off'; // off | connecting | online | offline
const conns = new Map(); // spelar-id -> anslutning

const rand = () => Math.random().toString(36).slice(2, 8);

// Samma id varje gång, så att QR-koden fungerar även om tv-sidan laddas om
export function hostId() {
  let id = localStorage.getItem(HKEY);
  if (!id) { id = 'spelhubben-' + rand() + rand(); localStorage.setItem(HKEY, id); }
  return id;
}

// game väljer vilket spel mobilen visar innan den har fått kontakt
export const joinUrl = (game = '') => new URL('play.html?h=' + encodeURIComponent(hostId()) + (game && '&g=' + game), location.href).href;
export const buzzerUrl = () => new URL('buzzer.html?h=' + encodeURIComponent(hostId()), location.href).href;
export const onBuzzers = h => { buzzers = h; };
export const onPhone = (type, fn) => { phone[type] = fn; };
export const buzzerConns = () => [...conns.values()].filter(c => c.jeopardy && c.open);
export const netStatus = () => status;
export const isOnline = pid => !!conns.get(pid)?.open;

function setStatus(s) { status = s; handlers.onStatus?.(); }

export function startHost(h) {
  handlers = h;
  if (peer) return;
  if (!window.Peer) { setStatus('offline'); return; }
  connect();
}

function connect() {
  setStatus('connecting');
  peer = new window.Peer(hostId());
  peer.on('open', () => setStatus('online'));
  peer.on('disconnected', () => {
    setStatus('connecting');
    setTimeout(() => { if (peer && !peer.destroyed) peer.reconnect(); }, 1500);
  });
  peer.on('error', err => {
    // unavailable-id: förra sessionen hänger kvar en kort stund efter omladdning
    if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
      setStatus('connecting');
      peer.destroy(); peer = null;
      setTimeout(connect, 3000);
    }
  });
  peer.on('connection', conn => {
    conn.on('data', msg => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'join' && typeof msg.id === 'string') {
        conn.pid = msg.id.slice(0, 40);
        const old = conns.get(conn.pid);
        if (old && old !== conn) old.close();
        conns.set(conn.pid, conn);
        // Selfien: en liten JPEG som data-URL, eller null för tecknad figur
        const face = typeof msg.face === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(msg.face) && msg.face.length < 120000 ? msg.face : null;
        handlers.onJoin?.(conn.pid, String(msg.name || '').trim().slice(0, 20), face);
      } else if (msg.t === 'jeopardy-join' && typeof msg.id === 'string') {
        // Lagens mobiler i Jeopardy (buzzer.html)
        conn.pid = 'jeopardy-' + msg.id.slice(0, 40);
        const old = conns.get(conn.pid);
        if (old && old !== conn) old.close();
        conns.set(conn.pid, conn);
        conn.jeopardy = true;
        conn.team = Number.isInteger(msg.team) ? msg.team : null;
        buzzers.onJoin?.();
      } else if (msg.t === 'jeopardy-buzz' && conn.jeopardy) {
        buzzers.onBuzz?.(conn.team);
      } else if (msg.t === 'buzz' && conn.pid && !conn.jeopardy) {
        handlers.onBuzz?.(conn.pid);
      } else if (conn.pid && !conn.jeopardy && Object.hasOwn(phone, msg.t)) {
        phone[msg.t](conn.pid, msg);
      }
    });
    conn.on('close', () => {
      if (conns.get(conn.pid) === conn) conns.delete(conn.pid);
      handlers.onStatus?.();
    });
  });
}

export function send(pid, obj) {
  const c = conns.get(pid);
  if (c?.open) { try { c.send(obj); } catch (e) { /* anslutningen stängdes nyss */ } }
}

export function kick(pid) {
  send(pid, { t: 'removed' });
  const c = conns.get(pid);
  conns.delete(pid);
  setTimeout(() => c?.close(), 300);
}
