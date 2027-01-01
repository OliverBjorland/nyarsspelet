# Spelhubben

Partylekar att visa på tv:n och styra från mobilen eller datorn.

Sju spel:

- **Poängtavla** – en enkel tavla för vilken lek som helst. 2–6 lag, +1 och −1, ångra och slutställning. Siffrorna är vändblad som på en gammal poängtavla och faller ner när poängen ändras. Laget som leder får spelets färg och en krona.
- **Musikquiz** – var och en för sig. Spelarna skannar en QR-kod, skriver sitt namn och får en stor röd knapp i mobilen. Den som trycker först svarar. Spelledaren ger +1 för titel, +1 för artist eller +3 för båda, eller skickar frågan vidare till nästa i turordningen. Knappen **Rätt på följdfråga** ger +1 till den spelare man väljer, hur många gånger som helst innan nästa låt (för extrafrågor om låten). Alla ser i vilken ordning de tryckte och efter hur många sekunder (räknat från att spelledaren tryckte Nästa låt).
- **Randomizer** – ett lyckohjul med alla 29 svenska bokstäver. Tryck på Starta i mitten, sedan Snurra. Bokstäverna göms medan hjulet snurrar, och bokstaven visas först efter nedräkningen 3, 2, 1. Samma bokstav kommer aldrig två gånger i samma spel, och dragen sprids så att två grannar på hjulet inte kommer direkt efter varandra (reglerna ligger i `pickLetter` i `js/wheel.js`). Man kan välja en timer innan man snurrar. Den startar 1 sekund efter att bokstaven visats, och skärmen blinkar rött när tiden är slut. Timern och **Avsluta spelet**, som nollställer bokstäverna, finns under kugghjulet.
- **Hur många i rummet** – en kortlek med påståenden. Lagen gissar hur många i rummet påståendet stämmer in på, och sedan räcker de det gäller upp handen. Spelledaren bläddrar med **Nästa** och **Föregående** eller med piltangenterna. Leken blandas för varje nytt spel, och varje kort kommer en gång. **Blanda om** finns under kugghjulet. Korten ligger i `js/cards.js`, ett per rad.
- **Jeopardy** – sex kategorier om året 2026 med fem rutor var, 100–500 poäng, för 2–6 lag. Lagen skannar en QR-kod och får en röd knapp i mobilen. Klicka på en ruta för att visa ledtråden. Laget som trycker först svarar. **Rätt** ger laget poängen och visar svaret, **Fel** drar av poängen och de andra lagen får försöka. Laget som svarade rätt väljer nästa ruta. En ruta som öppnats av misstag går att stänga och spela senare. Frågorna ligger i `js/clues.js`. Spelledaren öppnar `facit.html` i sin egen mobil för att se alla svar.
- **Snillen spekulerar** – alla får samma tema och skriver i mobilen det de tror att flest andra skriver. Vid avslöjandet samlas de som tänkt lika under samma tankebubbla, och var och en får 1 poäng för varje annan med samma svar. Spelledaren trycker på bubblor som betyder samma sak för att slå ihop dem, eller stryker ett svar. Klockan pausas med ett tryck. Det som är skrivet men inte skickat när tiden är slut följer med. Färdiga teman ligger i `js/themes.js` i två högar, Vardag och Fest, och ett tema kommer inte tillbaka förrän alla har använts. Spelarna kan önska teman i mobilen när som helst, och ett önsketema kommer högst varannan gång. Resultatet kan läggas till på Poängtavlan om alla får plats. Spelarna är desamma som i Musikquiz, så ingen behöver gå med två gånger.
- **Udda fågel** – 2–6 lag får samma kategori och skriver så många svar de kan på 45 sekunder, högst 12. Spelarna väljer lag i mobilen, och alla i laget fyller på samma lista. På tv:n är svaren tomma lappar tills spelledaren trycker **Avslöja**. Allt som två lag har skrivit stryks, och varje svar som laget är ensamt om ger 1 poäng. Spelledaren trycker på ett svar för att underkänna det, eller på två som betyder samma sak för att stryka båda. Färdiga kategorier ligger i `js/words.js`, och spelarna kan önska egna i mobilen. I koden heter spelet `solo`.

I musikquizet tar varje spelare en selfie när de går med. Ansiktet klipps ut i mobilen (Googles MediaPipe, körs lokalt i webbläsaren) och blir huvudet på en egenritad figur. Bilden skickas bara till spelledarens dator, sparas aldrig på någon server och raderas vid Nollställ. Nekar man kameran får man en tecknad figur. Spelledarens skärm visar ett stapeldiagram där topp 3 står med sina figurer, med animationer. Den som kommer ikapp eller går om ledaren ger sig på ledaren med en slumpad attack (gummiarm med klubba, atombomb, bulldozer, rivningskula, städ, UFO, blixt, jättefinger, kanon, bananskal eller gräddtårta), och den som får poäng firar med en slumpad vinnaranimation (skutt, volt, dab, muskler, solglasögon, tornado, diskokula, gitarrsolo, raketryggsäck, breakdance, champagne eller fyrverkeri). Dessutom: krona, strålkastare, regnmoln, knuffar vid delad ledning, dans vid ny låt, ökenbuske för den som ligger sist och prispall på slutet.

Allt sparas i webbläsaren, så inget försvinner om sidan laddas om. Även telefonerna ansluter igen av sig själva.

## Så fungerar realtiden

Mobilerna når spelledarens skärm på två sätt, och appen väljer själv:

1. **Egen förmedlingsserver** (mappen `relay/`, gratis på Cloudflare). Mobil och dator ansluter båda till servern, som skickar meddelandena vidare. Det fungerar på alla nät, även mobildata. Adressen står i `js/relay.js`. Är den tom används bara väg 2.
2. **Direkt** via WebRTC med biblioteket [PeerJS](https://peerjs.com). PeerJS gratis molntjänst används för att mobilen ska hitta datorn. Det fungerar oftast på samma wifi, men ofta inte på mobildata.

Mobilen hör av sig var 1,5:e sekund (`js/link.js`). Bryts kontakten visas ett band högst upp, och den ansluter igen av sig själv. Ett tryck eller svar som försvann just då skickas igen. Spelledarens sida (`js/host.js`) måste vara öppen under hela spelet, eftersom det är där alla poäng finns. Öppnas den i två flikar tar den senaste över.

Mobilerna använder en och samma sida, `play.html`, i alla spel och följer med när spelledaren byter spel. Spelledarens skärm skickar hela läget till varje mobil när något har ändrats (`syncPhones` i `js/ui.js`).

## Grafisk profil

- Typsnitt: Familjen Grotesk, i alla storlekar.
- Ytan är neutral (ljusgrå botten, vita paneler, nästan svart text). Varje spel har en egen färg: poängtavlan är blå, musikquizet rosa, Randomizer grön, Hur många i rummet gul, Jeopardy lila, Snillen spekulerar turkos och Udda fågel mintgrön.
- Färgen används för det som är viktigast just nu: laget som leder, den som svarar, kortet eller rutan. Gult betyder "din tur" och krona, rött är svarsknappen i mobilen.
- Färgerna ligger överst i `css/base.css`. `data-mode` på `body` väljer spelets färg, så samma knappar och dialogrutor får rätt färg i alla spel.

Menyraden är likadan i alla spel: kugghjulet till vänster och bara de knappar man spelar med i mitten. Allt annat ligger i kugghjulets panel (`js/settings.js`).

Nytt spel: lägg till en färgrad i `css/base.css`, en ruta i `index.html` namnet i `TITLES` i `js/ui.js` och raderna under kugghjulet i `js/settings.js`. Rutorna på startsidan fyller raderna själva.

## Filstruktur

```
index.html        Spelledarens skärm (skärmdelas till tv:n)
play.html         Spelarens mobil (öppnas via QR-koden)
buzzer.html       Gammal adress, skickar vidare till play.html
facit.html        Spelledarens facit till Jeopardy (öppnas i den egna mobilen)
favicon.svg       Ikon i fliken
css/
  base.css        Grafisk profil: färger, typsnitt, knappar
  layout.css      Sidhuvud, menyrad
  menu.css        Startskärm: en ruta per spel
  board.css       Poängtavla: lagens kort
  dialogs.css     Dialogrutor och slutskärm
  quiz.css        Musikquiz: QR-kod, svarsruta
  avatar.css      Avatarfiguren
  chart.css       Stapeldiagram och animationer
  show.css        Rekvisita och poser till attacker och vinnaranimationer
  wheel.css       Randomizer: hjul, nedräkning och bokstav
  deck.css        Hur många i rummet: kortleken
  jeopardy.css    Jeopardy: spelplan, ledtråd och poäng
  mind.css        Snillen spekulerar: tema, tankebubblor
  solo.css        Udda fågel: lagens lappar
  facit.css       Facit till Jeopardy
  play.css        Spelarens mobil
  play-mind.css   Snillen spekulerar i mobilen, och önskningar
  play-solo.css   Udda fågel i mobilen
js/
  settings.js     Kugghjulet: inställningar, resultat, nollställ och byt spel
  main.js         Startpunkt: knappar och tangentbord
  state.js        Speldata och sparande
  ui.js           Ritar om skärmen, dialogruta, slutskärm
  lek.js          Poängtavla
  quiz.js         Musikquiz: turordning och poäng
  wheel.js        Randomizer: bokstavshjulet
  flip.js         Poängtavla: vändbladen
  deck.js         Hur många i rummet: bläddra i kortleken
  cards.js        Hur många i rummet: texterna på korten
  jeopardy.js     Jeopardy: rutor, svar och poäng
  clues.js        Jeopardy: kategorierna och frågorna
  mind.js         Snillen spekulerar: teman, grupper och poäng
  themes.js       Snillen spekulerar: de färdiga temana
  solo.js         Udda fågel: lag, svar, rättning och poäng
  words.js        Udda fågel: de färdiga kategorierna
  playjeopardy.js Jeopardy i mobilen: välj lag och röda knappen
  facit.js        Jeopardy: spelledarens facit
  host.js         Nätverk på spelledarens dator
  link.js         Nätverk i mobilen: ansluter, märker avbrott och ansluter igen
  relay.js        Adressen till förmedlingsservern
  avatar.js       Avatarfiguren (selfie + egenritad kropp)
  chart.js        Stapeldiagrammet
  fx.js           Animationerna
  show.js         Slumpade attacker och vinnaranimationer
  props.js        Egenritad rekvisita (SVG)
  selfie.js       Kamera och ansiktsutklipp i mobilen
  play.js         Spelarens mobil
  playmind.js     Snillen spekulerar i mobilen: svaret
  playsolo.js     Udda fågel i mobilen: lag och lagets lista
  playwish.js     Önska teman och kategorier i mobilen
  utils.js        Små hjälpfunktioner
lib/              PeerJS, QR-koder och typsnittet, så att inget hämtas från andra sajter
relay/            Förmedlingsservern på Cloudflare, se relay/README.md
```

Ingen byggprocess behövs. Det är vanlig HTML, CSS och JavaScript.

## Köra lokalt

JavaScript-filerna är moduler, så sidan måste öppnas via en webbserver och inte genom att dubbelklicka på filen:

```bash
python3 -m http.server 8000
```

Öppna sedan http://localhost:8000. QR-koden pekar då på localhost och fungerar bara på samma dator. Testa riktiga telefoner på den publicerade adressen.

## Tangentbord (Poängtavla)

- `1`–`6`: +1 poäng till lag 1–6
- `Shift` + siffra: −1 poäng
- `U`: ångra
- `Esc`: stäng dialogruta

## Tangentbord (Hur många i rummet)

- `→` eller `Page Down`: nästa kort
- `←` eller `Page Up`: föregående kort

## Tangentbord (Jeopardy)

- `1`–`6`: rätt svar från lag 1–6
- `Shift` + siffra: fel svar
- `U`: ångra
- `Esc`: tillbaka till spelplanen

## Publicera en ändring

Sidan publiceras automatiskt med GitHub Pages när ändringar pushas till `main`. Kör först

```bash
./bump-version.sh
```

så får alla filer ett nytt versionsnummer och webbläsarna hämtar den nya koden direkt i stället för en sparad kopia.
