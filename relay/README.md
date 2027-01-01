# Förmedlingsservern

Skickar meddelanden mellan mobilerna och spelledarens skärm, så att Spelhubben fungerar på alla nät. Körs på Cloudflare Workers med Durable Objects och ryms i gratisplanen. Inget av det som skickas sparas.

## Lägga upp den

Cloudflare-kontot kopplas till det här repot och publicerar servern vid varje ändring på `main`:

- Root directory: `relay`
- Build command: tomt
- Deploy command: `npx wrangler deploy`
- Projektets namn måste vara `relay`, samma som `name` i `wrangler.jsonc`

Öppna serverns adress i webbläsaren. Den svarar "Spelhubbens server är igång." Skriv sedan adressen, med `wss://` i stället för `https://`, i `js/relay.js` och kör `./bump-version.sh`.

Byter Spelhubben adress måste den nya läggas till i `ALLOWED` i `src/index.js`.

## Köra lokalt

```bash
npm install
npm run dev
```
