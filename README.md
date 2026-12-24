<div align="center">

<img src="public/assets/portraits/santa.png" width="56" alt="">
<img src="public/assets/portraits/elf.png" width="56" alt="">
<img src="public/assets/portraits/deer.png" width="56" alt="">

# Joulukarkelot 🎄

**Yksi televisio, jopa 12 puhelinta ja yksi epäilyttävän taitava kirveenheiluttaja.**

[Aloitus](#aloitus) · [Pelit](#pelit) · [Pelinvetäjän ohjeet](#pelinvetäjän-ohjeet) · [Sisällön muokkaaminen](#sisällön-muokkaaminen)

</div>

Laita glögi lämpiämään ja varaa kaikille paikka sohvalta. Pelinvetäjä valitsee pelit televisiosta, ja jokainen ohjaa omaa hahmoaan puhelimella. Myös pelinvetäjä voi osallistua.

![Kukkulan kuningas käynnissä yhdeksällä pelaajalla](docs/raid.png)

## Aloitus

Tarvitset tietokoneen, jossa on Node.js 24 tai uudempi sekä npm, yhteisen näytön ja jokaiselle pelaajalle puhelimen selaimineen. WebGL 2:ta tukevat puhelimet piirtävät kisojen 3D-näkymät itse.

```sh
git clone https://github.com/eastyardg/christmas-funtime.git
cd christmas-funtime
npm ci
npm run wifi:https
```

1. Yhdistä tietokone ja puhelimet samaan luotettuun langattomaan verkkoon. Yllä oleva käynnistyskomento tarvitsee Linuxin, OpenSSL:n ja langattoman verkkoliitännän, jonka nimi alkaa kirjaimilla `wl`.
2. Peilaa tietokoneen näyttö televisioon. Avaa [peliaula](http://localhost:2412/tv) ja siirry koko näytön tilaan F11-näppäimellä.
3. Jos käytät kallistusohjausta, katso [varmenteen asennusohje](#kallistusohjaus-ja-https). Pelkkään kosketusohjaukseen riittää [HTTP-koodi](http://localhost:2412/tv?http). Molemmat koodit vievät samaan peliin.
4. Skannaa koodi puhelimella, kirjoita nimesi ja valitse **Liity peliin**. Tarkista pelaajanumerosi ja värisi TV:stä.
5. Valitse pelimuoto hiirellä tai nuolinäppäimillä ja Enterillä. Lukekaa ohjeet yhdessä ja paina **Pelaamaan**.

Voit kokeilla peliä yksin avaamalla [ohjaimen](http://localhost:2412/play) toisessa välilehdessä. Toinen pelaaja voi liittyä yksityisessä selainikkunassa.

Jos haluat näyttää verkon nimen ja salasanan pelinvetäjän TV-aulassa, lisää projektin juureen tiedosto `.env.wifi`. Kirjoita omille riveilleen `WIFI_NAME` ja `WIFI_PASSWORD` sekä kummankin perään yhtäsuuruusmerkki ja arvo. Käynnistä peli komennolla `npm run wifi:https` tai `npm run wifi`. Tiedosto jää Gitin ulkopuolelle. Tiedot näkyvät kaikille TV:n katsojille, joten käytä vierasverkkoa, jossa laitteet saavat yhteyden pelipalvelimeen.

## Pelimuodot

- **Jouluhaaste** arpoo kaksi eri seurapeliä ja kaksi eri talvilajia satunnaiseen järjestykseen.
- **Talviolympialaiset** sisältää kelkkarallin, mäkihypyn ja rattikelkkailun tässä järjestyksessä.
- **Lumivisa** vie suoraan 15 kysymyksen tietovisaan.
- **Yksittäispeli** avaa kaikki seitsemän peliä harjoittelua varten. Pisteet eivät siirry tulostaululle. **Uudestaan** aloittaa uuden yrityksen ja **Valitse peli** palaa pelivalikkoon.
- **Tulostaulu** näyttää kunkin pelimuodon 12 parasta henkilökohtaista ennätystä. Vaihda välilehteä nuolilla ← ja →. Palaa aulaan Esc-näppäimellä.

Pisteet kertyvät saman pelikerran aikana. Tulos kirjataan viimeisen pelin päätyttyä. Moninpelin parhaat jakavat voiton tasapisteissä, kun voittotulos on yli nollan. Säilytä oma pelaajapaikkasi ennätysyritysten välillä. Palvelimen uudelleenkäynnistys tyhjentää aulan ja tulostaulun.

## Pelit

### Kukkulan kuningas

Liiku ohjaussauvalla ja kerää lahjoista elämää tai aseita. Iso painike tähtää lähimpään kantaman sisällä olevaan vastustajaan. Heitä lumipallo, ammu tai lyö kirveellä. Potkulla saat vastustajan vierimään rinnettä alas. Yksinpelissä vastassa on kaksi tietokonepelaajaa.

Yksin huipulla saat viisi pistettä sekunnissa, enintään 150 pistettä. Pudotuksesta saat 40 pistettä. Myrsky kiristyy 80 sekunnin ajan. Jos useampi pelaaja selviää, avainta pääsee etsimään pisimpään huippua hallinnut pelaaja. Tasatilanteessa ratkaisevat jäljellä oleva elämä ja etäisyys huipusta.

Viimeisellä pelaajalla on 35 sekuntia aikaa tutkia kultaiset lahjat **Avaa**-painikkeella. Etsi avain, palaa mökin ovelle ja paina **Sisään**, niin saat 350 pistettä.

### Lumivisa

Napauta vastausta puhelimella. Kahdeksassa kysymyksessä TV ja puhelin näyttävät kuvavihjeen. Mukana on henkilökuvia, kaupunkinäkymiä ja piirrettyjä pulmia. Neljässä kysymyksessä ohjaat hahmosi TV:ssä näkyvään vastauskulmaan. Voit vaihtaa kulmaa niin kauan kuin aikaa riittää. Jokainen oikea vastaus tuo 100 pistettä.

![Lumivisan kuvavihje](docs/kuvavihje.png)

![Lumivisan vastauskulmat](docs/arena.png)

### Rekiposti

Valitse neljästä kortista hauskin vastaus. TV näyttää vastaukset nimettöminä. Äänestä jonkun muun vastausta. Saat 80 pistettä jokaisesta saamastasi äänestä ja 40 lisäpistettä, jos äänestätte toisianne. Pelissä on neljä kierrosta. Mukana on myös aikuisille suunnattuja vitsejä.

### Tonttukuoro

Arvaa viidellä kierroksella, mitä muut vastaavat. Kirjoita enintään 24 merkkiä. Kirjainkoko, välilyönnit ja välimerkit eivät vaikuta vertailuun. Ä ja A sekä Ö ja O erotetaan toisistaan.

Pelinvetäjä näkee vastaukset ilman nimiä. Valitse samaa tarkoittavat vastaukset ja paina **Yhdistä**. **Kumoa** peruu viimeisimmän yhdistämisen. Paina **Pisteytä**, kun ryhmät ovat valmiit. Täysin yhtenevät vastaukset pisteytetään automaattisesti.

Suurimman ryhmän jäsenet saavat 100 pistettä, muiden vähintään kahden hengen ryhmien jäsenet 40 ja yksin jääneet nolla. Yhtä suuret kärkiryhmät saavat samat pisteet. Jos kaikki vastaavat samoin, kukin saa 150 pistettä.

<div align="center">
<img src="docs/phone.png" width="25%" alt="Peliin liittyminen">
<img src="docs/controller.png" width="25%" alt="Ohjaussauva ja toimintopainikkeet">
<img src="docs/hand.png" width="25%" alt="Rekipostin vastauskortit">
</div>

### Kelkkaralli

Aja kolme kierrosta. Pidä KAASU pohjassa kiihdyttäessä ja hellitä ennen jyrkkää mutkaa. Ohjaa nuolilla tai kallistamalla. Näppäimistöllä kaasu on W tai ylänuoli. Vihreistä porteista saat lisävauhtia ja 30 pistettä kustakin. Maaliintulosta saat 50 pistettä.

### Mäkihyppy

Jokainen hyppää kerran. Vuoron alussa on 30 sekuntia aikaa lähteä. Katso mäkeä TV:stä. Pidä painike pohjassa ja irrota sormi vihreällä. Tasapainoile lennossa kallistamalla tai vetämällä. Suorista puhelin alastuloon. Pisteitä saa pituudesta, ponnistuksesta, lennosta ja alastulosta. Tietokoneella voit käyttää välilyöntiä ja nuolinäppäimiä.

### Rattikelkkailu

Ohjatkaa yhdessä 1,4 kilometrin radalla. Kelkka seuraa joukkueen keskimääräistä kallistusta. Vältä seiniä ja aja vihreiden nuolten yli. Nuolipainikkeen sisäreunasta saat loivemman ohjausliikkeen. Vaihda kuvakulmaa napauttamalla kameran nimeä. Tietokoneella voit käyttää nuolinäppäimiä ja avata ajotiedot D-näppäimellä.

## Pelinvetäjän ohjeet

| Toiminto | Vaikutus |
| --- | --- |
| Pelaajan kuva aulassa | Poista ylimääräinen pelaaja vahvistuksen jälkeen |
| Enter | Valitse, ohita arvonta tai jatka seuraavaan vaiheeseen |
| M | Kytke TV:n äänet päälle tai pois |
| D mäkihypyssä | Näytä tai piilota hypyn mittaustiedot |
| Esc | Palaa valikossa taaksepäin tai keskeytä peli vahvistuksen jälkeen |
| Lopeta ottelu / Ohita | Säilytä ottelun pisteet tai siirry seuraavaan vaiheeseen. Mäkihypyssä ohitat nykyisen hypyn |
| Palaa aulaan | Palaa valikkoon yhdessä pelaajien kanssa |

Puhelimesta voi ilmoittautua valmiiksi pelien välissä. Pelinvetäjä päättää, milloin jatketaan. Jos puhelin nukahtaa, avaa sama linkki samassa selaimessa. TV:n sivun päivitys ei keskeytä peliä.

## Kallistusohjaus ja HTTPS

1. Salli luotetun lähiverkon yhteydet tietokoneen Wi-Fi-liitännän TCP-portteihin 2412 ja 2414. Jos sivu ei lataudu, tarkista palomuuri ja vierasverkon laite-eristys.
2. Siirrä omalle puhelimellesi luotettua reittiä vain julkinen `Christmas-WiFi.crt`. Tiedoston polku näkyy käynnistyksen yhteydessä. Tarkista SHA-256-sormenjälki ennen luottamuksen myöntämistä. Älä jaa tiedostoa `server.key` tai koko kansiota.
3. Asenna varmenne puhelimeen. Asennus vaikuttaa laitteen luottamusasetuksiin.
   - **Android ja Chrome** — Etsi asetuksista varmenteen asennus ja valitse CA-varmenne. Tarkista myös [Chromen liiketunnistimien käyttöoikeudet](https://support.google.com/chrome/answer/114662?co=GENIE.Platform%3DAndroid&hl=fi).
   - **iPhone ja Safari** — Avaa varmenne, [asenna ladattu profiili](https://support.apple.com/fi-fi/102400) ja [salli varmenteen täysi luottamus](https://support.apple.com/fi-fi/102390) asetusten kohdasta Yleiset → Tietoja → Varmenteiden luottamusasetukset.
4. Skannaa [HTTPS-koodi](http://localhost:2412/tv?https), liity peliin ja valitse **Ota kallistus käyttöön**. Salli liikkeentunnistus pyydettäessä. Vihreä merkki seuraa puhelimen kallistusta. Valinta säilyy talvilajien välillä, kunnes vaihdat kosketusohjaukseen, poistut pelistä tai lataat sivun uudelleen.
5. Jos selain varoittaa varmenteesta, käytä HTTP-koodia ja kosketusohjausta, kunnes luottamus on kunnossa. Poistu pelistä ennen osoitteen vaihtamista, sillä selain säilyttää HTTP- ja HTTPS-pelaajapaikat erillään.

Poista varmenne puhelimesta kokeilun jälkeen. Kullekin Wi-Fi-osoitteelle luodaan oma seitsemän päivän varmenne kansioon `.wifi-tls/`. Myöntäjän yksityinen avain poistetaan luonnin jälkeen. Uusi vanhentunut varmenne pysäyttämällä palvelin, siirtämällä kyseisen osoitteen kansio syrjään ja käynnistämällä peli uudelleen. Asenna uusi varmenne puhelimeen.

## Muut yhteystavat

- **Vain Wi-Fi ja paikallinen kone** — `npm run wifi` käyttää Linuxissa paikallista osoitetta ja ensimmäistä `wl`-alkuisen verkkoliitännän IPv4-osoitetta. Käynnistä peli uudelleen verkon vaihtuessa.
- **Tavallinen käynnistys** — `npm start` kuuntelee oletuksena kaikissa IPv4-liitännöissä.
- **Tailscale ja HTTPS** — Yhdistä laitteet samaan yksityiseen Tailscale-verkkoon. Jätä `tailscale serve --https=8443 http://127.0.0.1:2413` käyntiin. Suorita toisessa päätteessä `npm run winter` ja avaa [TV-näkymä](http://localhost:2413/tv).
- **Tailscale ilman kallistusta** — Pysäytä samalla portilla toimiva peli ja käynnistä `npm run tailscale`. Avaa [aula](http://localhost:2412/tv). Peli kuuntelee paikallista osoitetta ja Tailscalen IPv4-osoitetta. HTTP-liikenne kulkee [Tailscalen salatussa yhteydessä](https://tailscale.com/security).

Peli on tarkoitettu tutulle porukalle. Pelaajilla ei ole salasanoja. Älä ohjaa peliportteja julkiseen verkkoon tai julkaise toimivia QR-koodeja, pelinvetäjän linkkejä tai pelaajatietoja sisältäviä kuvakaappauksia.

<details>
<summary>Portit ja käänteinen välityspalvelin</summary>

Muuta portteja ympäristömuuttujilla `PORT` ja `HTTPS_PORT`. Tavallisessa käynnistyksessä `BIND` määrää kuunteluosoitteen ja `PUBLIC_URL` QR-koodin perusosoitteen. Julkaise peli HTTPS-välityspalvelimen juuripolussa, välitä WebSocket-yhteydet polusta `/ws` ja aseta `PUBLIC_URL` vastaamaan ulkoista osoitetta. Käytä yhtä pelipalvelinta. Jos määrität muuttujan `PUBLIC_URL` tai `HOST_KEY`, käytä päätteen tulostamaa yksityistä Host-linkkiä. Jätä `BIND`, `PUBLIC_URL` ja `HOST_KEY` asettamatta Wi-Fi- ja Tailscale-tiloissa.

</details>

## Sisällön muokkaaminen

- [Lumivisan kysymykset](games/questions.js) sisältävät neljä vaihtoehtoa. Oikean vastauksen numero alkaa nollasta. Lisää `arena: true`, jos pelaajat valitsevat vastauksensa liikkumalla.
- [Tonttukuoron ja Rekipostin sanalistat](games/wordlists.js) ovat erillään pelilogiikasta. [Tarkistusohje](docs/sisalto.md) auttaa vastausten ryhmittelyssä ja korttien yhteensopivuuden arvioinnissa.
- [Yleisötutkimus](docs/yleisotutkimus.md) kokoaa lähteet. [Sisältöarvio](docs/sisaltoarvio.md) vertaa aiheita nykyisiin kysymyksiin ja kortteihin ja ehdottaa vaihtoja koepeliin.
- [Kukkulan kuninkaan kartta](public/games/raid-map.js), [mäkihypyn fysiikka ja pisteytys](games/winter/jump/config.js) sekä [mäen profiili](public/winter/jump-hill.js) ovat erikseen muokattavissa.

Käynnistä palvelin uudelleen sisältömuutosten jälkeen ennen pelaajien liittymistä. Node.js-palvelin päivittää pelihuonetta 30 kertaa sekunnissa ja laskee mäkihypyn fysiikan 120 kertaa sekunnissa. TV ja puhelimet saavat omat näkymänsä WebSocket-yhteyden yli. Selain piirtää pelin Canvas 2D:n ja Three.js:n avulla.

| Komento | Tarkoitus |
| --- | --- |
| `npm test` | Pelilogiikka, pisteytys, sanalistat, yksityiset näkymät ja yhteyden palautuminen |
| `npx playwright install chromium` | Asenna selain selaintestiin |
| `npm run test:browser` | Kokeile kaikkia pelejä erillisellä palvelimella TV:n, kahden kosketusnäytön ja kymmenen testipelaajan voimin. Kuvakaappaukset tallentuvat kansioon `screenshots/` |
| `npm run art` | Luo PNG-kuvat uudelleen [piirtokoodista](source/export.js) ja [kuvamitoista](source/sprites.json). Aulan otsikko on [SVG-kuva](public/art.js) |

[Pixelify Sans](public/fonts/LICENSE) on mukana SIL Open Font License -lisenssillä.

**Hyvää joulua!**
