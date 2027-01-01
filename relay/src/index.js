// Spelhubbens förmedlingsserver (Cloudflare Workers, gratisplanen).
// Mobilerna och spelledarens skärm ansluter hit och servern skickar meddelandena vidare mellan dem.
// Inget innehåll sparas. Det enda som lagras är en nyckel per spelledarskärm,
// så att ingen annan kan utge sig för att vara den skärmen.
import { DurableObject } from 'cloudflare:workers';

const ALLOWED = /^(https:\/\/oliverbjorland\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const MAX_PHONES = 60;
const MAX_SIZE = 200000; // tecken per meddelande, räcker till en selfie

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = decodeURIComponent(url.pathname.slice(1));
    if (!room) return new Response('Spelhubbens server är igång.', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Bara för Spelhubben', { status: 426 });
    if (!ALLOWED.test(req.headers.get('Origin') || '')) return new Response('Fel adress', { status: 403 });
    if (!/^spelhubben-[a-z0-9]{6,20}$/.test(room)) return new Response('Okänt spel', { status: 404 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
  },
};

// Ett rum per spelledarskärm. Rummet får sova mellan meddelandena (hibernation),
// därför hämtas anslutningarna alltid med getWebSockets i stället för att sparas i minnet.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Skärmens livstecken besvaras utan att rummet väcks, så att en bortglömd flik inte drar av gratiskvoten
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"ping":1}', '{"pong":1}'));
  }

  host() { return this.ctx.getWebSockets('host').find(ws => ws.readyState === 1 && !ws.deserializeAttachment()?.old); }
  phones() { return this.ctx.getWebSockets('phone').filter(ws => ws.readyState === 1); }

  async fetch(req) {
    const q = new URL(req.url).searchParams, key = q.get('host');
    const [client, server] = Object.values(new WebSocketPair());
    if (key) {
      const known = await this.ctx.storage.get('key');
      if (known && known !== key) return new Response('Fel nyckel', { status: 403 });
      if (!known) await this.ctx.storage.put('key', key.slice(0, 64));
      for (const ws of this.ctx.getWebSockets('host')) { ws.serializeAttachment({ old: 1 }); ws.close(1000, 'ny skärm'); }
      this.ctx.acceptWebSocket(server, ['host']);
      put(server, { ready: 1 });
      // Mobiler som redan är här får säga hej igen
      for (const ws of this.phones()) put(ws, { host: 1 });
    } else {
      const id = (q.get('phone') || '').slice(0, 20);
      if (!id || this.phones().length >= MAX_PHONES) return new Response('Fullt', { status: 429 });
      this.ctx.acceptWebSocket(server, ['phone', 'p:' + id]);
      server.serializeAttachment({ id });
      put(server, { host: this.host() ? 1 : 0 });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX_SIZE) return;
    const me = ws.deserializeAttachment();
    if (me?.old) return;
    let d;
    try { d = JSON.parse(text); } catch (e) { return; }
    if (!d || typeof d !== 'object') return;
    if (me?.id) { const h = this.host(); if (h) put(h, { from: me.id, m: d }); return; }
    if (d.to) for (const p of this.ctx.getWebSockets('p:' + d.to)) put(p, d.m);
    else if (d.cut) for (const p of this.ctx.getWebSockets('p:' + d.cut)) p.close(1000, 'klar');
  }

  webSocketClose(ws) { this.left(ws); }
  webSocketError(ws) { this.left(ws); }
  left(ws) {
    const me = ws.deserializeAttachment();
    if (me?.id) { const h = this.host(); if (h) put(h, { from: me.id, out: 1 }); }
    // Spelledarens skärm stängdes eller laddas om: mobilerna försöker igen tills den är tillbaka
    else if (!me?.old) for (const p of this.phones()) put(p, { host: 0 });
  }
}

function put(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (e) { /* den stängdes nyss */ } }
