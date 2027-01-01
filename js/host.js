// Nätverk på spelledarens skärm. Mobilerna når hit på två sätt, och båda är öppna samtidigt:
// via den egna förmedlingsservern (om RELAY är satt i relay.js) eller direkt med WebRTC (PeerJS).
// Resten av appen ser bara spelar-id:n och märker inte vilken väg en mobil kom.
import { RELAY, ICE } from './relay.js?v=20270101224353';

const HKEY = 'spelhubben-host-id', TKEY = 'spelhubben-host-token';
const BEAT = 2000; // så ofta hör mobilerna av sig
const QUIET = 7000; // tyst så länge = mobilen räknas som borta
const GONE = 45000; // då städas anslutningen bort

let handlers = null;
const phone = {}; // meddelandets namn -> funktion(spelar-id, meddelande)
const pipes = new Map(); // spelar-id -> mobilens anslutning { send, close, seen, alive, last, team }
let wanted = false; // false när en annan flik har tagit över

const rand = () => Math.random().toString(36).slice(2, 8);
function stored(key, make) {
  let v = null;
  try { v = localStorage.getItem(key); } catch (e) { /* privat läge */ }
  if (!v) { v = make(); try { localStorage.setItem(key, v); } catch (e) { /* gäller tills sidan stängs */ } }
  return v;
}
// Samma id varje gång, så att QR-koden fungerar även om sidan laddas om.
// Nyckeln visar att det är samma dator som kommer tillbaka, så att id:t inte är upptaget.
const id = stored(HKEY, () => 'spelhubben-' + rand() + rand());
const token = stored(TKEY, () => rand() + rand() + rand());

// game väljer vilket spel mobilen visar innan den har fått kontakt
export const joinUrl = (game = '') => new URL('play.html?h=' + encodeURIComponent(id) + (game && '&g=' + game), location.href).href;
export const onPhone = (type, fn) => { phone[type] = fn; };
export const isOnline = pid => !!pipes.get(pid)?.alive;
export const online = () => [...pipes].filter(([, p]) => p.alive).map(([pid, p]) => ({ pid, team: p.team }));
export const netStatus = () => (!handlers ? 'off' : relay?.up || peer?.open ? 'online' : navigator.onLine === false ? 'offline' : 'connecting');

let told = '';
function status() { const s = netStatus(); if (s !== told) { told = s; handlers.onStatus?.(); } }

/* ---------- Mobilerna ---------- */
// Varje väg in ger en "pipe" med send och close. Här tas meddelandena emot, oavsett väg.
function receive(pipe, msg) {
  if (!msg || typeof msg !== 'object') return;
  pipe.seen = Date.now();
  if (msg.t === 'hello' && typeof msg.id === 'string') {
    const pid = msg.id.slice(0, 40), old = pipes.get(pid);
    // Samma mobil från en annan flik, eller en gammal anslutning som hängt sig
    if (old && old !== pipe) { old.gone = true; raw(old, { t: 'replaced' }); setTimeout(() => old.close(), 300); }
    Object.assign(pipe, { pid, alive: true, last: '', gone: false, team: Number.isInteger(msg.team) ? msg.team : null });
    pipes.set(pid, pipe);
    handlers.onHello?.(pid, { name: String(msg.name || '').trim().slice(0, 20), face: String(msg.face || '').slice(0, 40), fresh: !!msg.fresh });
    return;
  }
  if (!pipe.pid || pipe.gone) return;
  if (!pipe.alive) { pipe.alive = true; pipe.last = ''; handlers.onStatus?.(pipe.pid); }
  if (msg.t === 'ping') raw(pipe, { t: 'pong' });
  else if (msg.t === 'team') { pipe.team = Number.isInteger(msg.team) ? msg.team : null; handlers.onStatus?.(pipe.pid); }
  else if (Object.hasOwn(phone, msg.t)) phone[msg.t](pipe.pid, msg);
}
function raw(pipe, obj) { try { pipe.send(obj); } catch (e) { /* anslutningen stängdes nyss */ } }
function lost(pipe) {
  if (pipes.get(pipe.pid) !== pipe) return;
  pipes.delete(pipe.pid);
  handlers.onStatus?.(pipe.pid);
}

// Läget på skärmen skickas bara om det har ändrats sedan sist
export function sync(pid, obj) {
  const p = pipes.get(pid);
  if (!p?.alive) return;
  const s = JSON.stringify(obj);
  if (s === p.last) return;
  p.last = s;
  raw(p, obj);
}
export function send(pid, obj) { const p = pipes.get(pid); if (p) raw(p, obj); }
export const teamOf = pid => pipes.get(pid)?.team ?? null;

/* ---------- Väg 1: förmedlingsservern ---------- */
let relay = null;
function openRelay() {
  const ws = new WebSocket(`${RELAY}/${encodeURIComponent(id)}?host=${encodeURIComponent(token)}`);
  const r = relay = { ws, up: false, at: Date.now(), pipes: new Map() };
  const out = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  ws.onmessage = e => {
    if (relay !== r) return;
    r.at = Date.now();
    let d;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    if (!r.up) { r.up = true; status(); }
    if (!d.from) return; // svar på våra egna livstecken
    let pipe = r.pipes.get(d.from);
    if (!pipe) r.pipes.set(d.from, pipe = { send: m => out({ to: d.from, m }), close: () => { r.pipes.delete(d.from); out({ cut: d.from }); } });
    if (d.out) { r.pipes.delete(d.from); lost(pipe); } else receive(pipe, d.m);
  };
  ws.onclose = () => { if (relay === r) { r.up = false; r.closed = Date.now(); status(); } };
  r.beat = () => out({ ping: 1 });
}

/* ---------- Väg 2: direkt från mobilen med WebRTC ---------- */
// Tjänsten som kopplar ihop mobil och dator behövs bara när någon ansluter. Faller den bort
// ligger alla som redan är inne kvar, så peer förstörs aldrig i onödan.
let peer = null, peerAt = 0;
function openPeer() {
  peerAt = Date.now();
  peer = new window.Peer(id, { token, config: ICE, debug: 0 });
  const p = peer;
  p.on('open', status);
  p.on('disconnected', status);
  p.on('close', status);
  p.on('error', status);
  p.on('connection', c => {
    const pipe = { send: m => { if (c.open) c.send(m); }, close: () => c.close() };
    c.on('data', m => receive(pipe, m));
    c.on('close', () => lost(pipe));
    c.on('error', () => lost(pipe));
  });
}

// En gång i sekunden: är vägarna in öppna, och hör mobilerna av sig?
function watch() {
  if (!wanted) return;
  const now = Date.now();
  if (RELAY) {
    if (!relay || relay.closed && now - relay.closed > 1000) openRelay();
    else if (!relay.closed && now - relay.at > QUIET) { relay.ws.close(); relay.up = false; relay.closed = now - 1000; status(); }
    else if (now - (relay.pinged || 0) >= BEAT) { relay.pinged = now; relay.beat(); }
  }
  if (window.Peer && !peer?.open && now - peerAt > 4000) {
    peerAt = now;
    if (!peer || peer.destroyed) openPeer();
    else if (peer.disconnected) { try { peer.reconnect(); } catch (e) { /* nytt försök om en stund */ } }
  }
  for (const p of pipes.values()) {
    if (p.alive && now - p.seen > QUIET) { p.alive = false; handlers.onStatus?.(p.pid); }
    if (now - p.seen > GONE) { p.close(); lost(p); }
  }
}

export function startHost(h) {
  if (handlers) return;
  handlers = h;
  takeOver();
  setInterval(watch, 1000);
  addEventListener('online', status);
  addEventListener('offline', status);
  // Mobilerna ser direkt att sidan laddas om, i stället för att vänta ut tystnaden
  addEventListener('pagehide', () => { wanted = false; peer?.destroy(); relay?.ws.close(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

// Är Spelhubben öppen i två flikar tar den senaste över, annars slåss de om mobilerna
export function takeOver() {
  const go = () => { wanted = true; peerAt = 0; watch(); };
  if (!navigator.locks) { go(); return; }
  navigator.locks.request('spelhubben-host', { steal: true }, () => { go(); return new Promise(() => {}); }).catch(() => {
    wanted = false;
    peer?.destroy(); relay?.ws.close();
    peer = relay = null;
    pipes.clear();
    handlers.onTaken?.();
  });
}

export function kick(pid) {
  const p = pipes.get(pid);
  if (!p) return;
  raw(p, { t: 'removed' });
  p.last = '';
}
