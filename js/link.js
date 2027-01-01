// Mobilens kontakt med spelledarens skärm. Håller koll på att kontakten lever och ansluter igen av sig själv.
// Två vägar provas: den egna förmedlingsservern (om RELAY är satt) och direkt till datorn med WebRTC.
import { RELAY, ICE } from './relay.js?v=20270101220656';

const BEAT = 1500; // så ofta hör mobilen av sig
const QUIET = 4500; // inget svar så länge = kontakten är borta
const rand = () => Math.random().toString(36).slice(2, 10);

let host, hello, onMessage, onState;
let pipe = null; // { send, close } för det pågående försöket
let on = false, heard = 0, tries = 0, timer = null, started = 0, stopped = true;
let count = 0;
export const linked = () => on;
export const session = () => count; // ny siffra varje gång kontakten har varit borta

// state: 'on' | 'off' (ansluter) | 'nohost' (spelledarens skärm är inte öppen) | 'taken' (öppen i en annan flik)
export function startLink(o) { ({ host, hello, onMessage, onState } = o); resume(); }
export function resume() { stopped = false; tries = 0; dial(); }

export function send(m) {
  if (!on) return false;
  try { pipe.send(m); return true; } catch (e) { drop(); return false; }
}

function dial() {
  clearTimeout(timer);
  if (stopped) return;
  pipe?.close();
  const viaRelay = RELAY && tries % 4 !== 3; // var fjärde gång provas den direkta vägen
  started = Date.now();
  let dead = false;
  const me = {
    limit: viaRelay ? 4000 : 7000,
    up: p => { if (pipe === me) { me.send = p; p(hello()); } },
    in: m => {
      if (pipe !== me || !m || typeof m !== 'object') return;
      heard = Date.now();
      if (m.t === 'replaced') { stopped = true; on = false; me.close(); onState('taken'); return; }
      if (!on) { on = true; tries = 0; count++; onState('on'); }
      if (m.t !== 'pong') onMessage(m);
    },
    fail: why => { if (pipe === me && !dead) { dead = true; drop(why); } },
    close: () => { dead = true; me.end?.(); },
  };
  pipe = me;
  (viaRelay ? relay : direct)(me);
}

function drop(why) {
  if (stopped) return;
  on = false;
  pipe?.close(); pipe = null;
  onState(why === 'nohost' ? 'nohost' : 'off');
  tries++;
  // Lite slump, så att inte alla mobiler försöker i exakt samma ögonblick
  clearTimeout(timer);
  timer = setTimeout(dial, tries < 2 ? 200 + Math.random() * 300 : 1000 + Math.random() * 1000);
}

function relay(me) {
  const ws = new WebSocket(`${RELAY}/${encodeURIComponent(host)}?phone=${rand()}`);
  me.end = () => { ws.onclose = ws.onerror = ws.onmessage = null; ws.close(); };
  ws.onmessage = e => {
    let d;
    try { d = JSON.parse(e.data); } catch (err) { return; }
    if (d.host === 0) me.fail('nohost');
    else if (d.host === 1) me.up(m => ws.send(JSON.stringify(m)));
    else me.in(d);
  };
  ws.onclose = ws.onerror = () => me.fail();
}

function direct(me) {
  if (!window.Peer) { setTimeout(() => me.fail(), 1500); return; }
  const peer = new window.Peer('m-' + rand() + rand(), { config: ICE, debug: 0 });
  let c = null;
  me.end = () => peer.destroy();
  peer.on('open', () => {
    if (c) return;
    c = peer.connect(host, { reliable: true });
    c.on('open', () => me.up(m => c.send(m)));
    c.on('data', me.in);
    c.on('close', () => me.fail());
    c.on('error', () => me.fail());
  });
  // Tjänsten som kopplar ihop oss behövs inte längre när kontakten väl är öppen
  const gone = e => { if (!c?.open) me.fail(e?.type === 'peer-unavailable' ? 'nohost' : ''); };
  peer.on('error', gone);
  peer.on('disconnected', gone);
}

setInterval(() => {
  if (stopped || !pipe) return;
  const now = Date.now();
  if (on && now - heard > QUIET) drop();
  else if (on) send({ t: 'ping' });
  else if (now - started > pipe.limit) drop();
}, BEAT);

// Mobilen väcks, eller nätet kommer tillbaka: kolla direkt om kontakten lever
function check() {
  if (stopped || document.visibilityState !== 'visible') return;
  if (!on) { tries = 0; dial(); return; }
  const asked = Date.now(), p = pipe;
  heard = asked; // tiden mobilen sov räknas inte
  send({ t: 'ping' });
  setTimeout(() => { if (on && pipe === p && heard === asked) drop(); }, 2000);
}
document.addEventListener('visibilitychange', check);
addEventListener('online', check);
addEventListener('pageshow', e => { if (e.persisted) check(); });
