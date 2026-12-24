# Joulukarkeloiden sisältökatsaus

Sisältö on luonnos yhteistä koepeliä varten. Muokkaa kysymyksiä ja kortteja alla linkitetyissä tiedostoissa. Pisteytys ja puhelinten ohjaus toimivat niistä erillään.

Katso myös [yleisötutkimus lähteineen](yleisotutkimus.md) ja [pelikohtaiset arviot ja vaihtoesitykset](sisaltoarvio.md).

## Lumivisa

[Muokkaa kysymyksiä ja vastausvaihtoehtoja](../games/questions.js). Numerointi alkaa nollasta, joten esimerkiksi kolmas vaihtoehto C merkitään `correct: 2`. Puhelinkysymyksen oletusaika on 16 sekuntia. Kentällä `seconds` voit asettaa lyhyemmän ajan yksittäiselle puhelinkysymykselle. Kulmakysymyksissä vastausaikaa on 20 sekuntia.

| Nro | Aihe | Oikea vastaus | Pelitapa | Tarkistus |
| --- | --- | --- | --- | --- |
| 1 | Leikkuulauta | B · Rosollia | Kuva | [Atria, rosollin ainekset](https://www.atria.fi/tuotteet/atria-rosolli-550g/) |
| 2 | Joulurauha | C · Turussa | Puhelin · 7 s | [Turun kaupunki](https://www.turku.fi/ajankohtaista/suomen-turku-julistaa-joulurauhan-2412) |
| 3 | Kansallislintu | D · Laulujoutsen | Kulmat | [Finland.fi, luontotunnukset](https://finland.fi/life-society/iconic-finnish-nature-symbols-stand-out/) |
| 4 | Henkilökuva | B · Tony Halme | Valokuva | [Yle Elävä arkisto](https://yle.fi/a/20-106295) |
| 5 | Saunavihta | A · Koivun | Puhelin · 6 s | [Finland.fi, saunaperinteet](https://finland.fi/life-society/finnish-sauna-healers-trust-tradition-and-the-restorative-powers-of-the-forest/) |
| 6 | Saunan lämmitys | B · Klo 16.30 | Kulmat | Klo 17.15 miinus 45 minuuttia |
| 7 | Kauppatori | A · Raumalla | Valokuva | [Rauman kaupungin kartta](https://www.rauma.fi/wp-content/uploads/2024/06/kauppatori-ilmakuvalla.pdf#page=3) |
| 8 | Tuuvinki | D · Perunalaatikko | Puhelin | [K-Ruoka, imelletty perunalaatikko](https://www.k-ruoka.fi/reseptit/imelletty-perunalaatikko) |
| 9 | Paikannimi | A · Seinäjoki | Kuva · 8 s | Seinä + joki = [Seinäjoki](https://www.seinajoki.fi/hallinto/seinajoki-tietoa/) |
| 10 | Henkilökuva | C · Pentti Linkola | Valokuva | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Pentti_Linkola.jpg) |
| 11 | Kansalliskukka | C · Kielo | Kulmat | [Finland.fi, luontotunnukset](https://finland.fi/life-society/iconic-finnish-nature-symbols-stand-out/) |
| 12 | Valtionhotelli | D · Imatralla | Valokuva | [Saimaa Geopark](https://saimaageopark.fi/imatran-valtionhotelli/) |
| 13 | Sukkien lajittelu | C · Kolme | Kuva | Tähti, raidat ja pilkut esiintyvät kahdesti. |
| 14 | Henkilökuva | A · Vihtori Kosola | Valokuva | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kosola_l%C3%A4hikuvassa.jpg) |
| 15 | Kalenteripulma | A · Perjantai | Kulmat | Jouluaatosta uudenvuodenpäivään on kahdeksan päivää |

**Valokuvien lähteet.** Halmeen kuva on käyttäjän lähettämä Ylen kuvakaappaus. Rauman ja Imatran kuvat ovat käyttäjän lähettämiä Google Street View -näkymiä. Linkolan kuva on Soppakanuunan [Pentti Linkola.jpg](https://commons.wikimedia.org/wiki/File:Pentti_Linkola.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Käyttäjän toimittama kuva on rajattu versio ja peliin tallennettu JPEG-tiedostona samalla lisenssillä. Kosolan kuva on Esaias Hillin valokuva, [lähikuva Wikimedia Commonsissa](https://commons.wikimedia.org/wiki/File:Kosola_l%C3%A4hikuvassa.jpg).

**Kuvavihjeen lisääminen.** Valitse napautuskysymys. Tallenna valokuva JPEG-tiedostona kansioon [public/assets/quiz](../public/assets/quiz) ja lisää kysymykseen `picture: { id: 'photo-06', file: '06.jpg', alt: '…' }`. Piirrettyyn vihjeeseen riittävät `id` ja `alt`, kun piirtofunktio löytyy [kuvatiedoston](../public/games/quiz-pictures.js) luettelosta `scenes`. Kuvaile tekstivastineessa vihjeen lähtötiedot. Lisää ratkaisun perustelu kenttään `explanation`. Se näkyy pisteitä jaettaessa.

**Koepelissä tarkistettavaa.** Erottaako kuviot sohvalta asti? Ehtiikö koko porukka lukea ja ratkaista saunakysymyksen ennen kuin pitää lähteä kulmaan?

## Tonttukuoro

[Muokkaa kysymyksiä](../games/wordlists.js) kohdassa `chorusPrompts`. Viisi kysymystä arvotaan 30 vaihtoehdosta. Jokaisessa pitäisi olla useita uskottavia vastauksia, jotka mahtuvat 24 merkkiin.

| Vastaukset | Käsittely |
| --- | --- |
| **JÄÄTELÖ!**, **jää telö**, **jäätelö** | Sama ryhmä automaattisesti. |
| **vihta**, **vasta**, **vihtaa** | Yhdistä, jos kysymys koskee samaa saunavälinettä. |
| **glögi**, **glögg** | Yhdistä, kun haetaan juomaa. |
| **glögi**, **terästetty glögi** | Sovi ennen pisteytystä, saako tarkennus muuttaa vastausta. Käytä samaa linjaa kaikilla kierroksilla. |
| **sää**, **saa** | Eri sanoja. Ääkköset säilyvät vertailussa. |

**Koepelissä tarkistettavaa.** Kokeilkaa erityisesti poron nimeä ja myöhäisillan jouluruokaa. Jos nimikysymykseen tulee lähinnä yksittäisiä vastauksia, rajatkaa se tuttuihin joulutarinoihin. Kahdella pelaajalla vastaukset joko täsmäävät tai jäävät yksittäisiksi. Pienempien ryhmien pisteytyksen näkee parhaiten vähintään viidellä pelaajalla, kun ryhmien koot ovat kolme ja kaksi.

## Rekiposti

[Muokkaa kysymyskortteja ja vastauksia](../games/wordlists.js) kohdissa `cardPrompts` ja `cardReplies`. Pakassa on 16 aloitusta ja 96 vastausta. Jokaisen vastauksen pitää toimia itsenäisenä ilmauksena. Esimerkiksi kysymys ”Mikä rikkoi joulurauhan?” sallii vastauksen ”Anopin oma vara-avain”. Aloitus ”Pukki kompastui ___” vaatisi muodon ”avaimeen” ja rikkoisi saman kortin muissa yhteyksissä.

| Kokeiltava yhdistelmä | Mitä arvioida |
| --- | --- |
| Mikä rikkoi joulurauhan jo kello 12.01? — Pieni mutta päättäväinen pieru | Toimiiko lyhyt vastaus ääneen luettuna? |
| Mikä oli tätini joulupuheen ainoa painokelpoinen kohta? — Kaksi suomalaista katsekontaktissa | Tuntuuko absurdi yhdistelmä hauskalta vai sattumanvaraiselta? |
| Mikä on pitkän suomalaisen avioliiton salaisuus? — Pelkkä pefletti ja hyvä itsetunto | Sopiiko saunahuumorin sävy koko porukalle? |
| Mikä sai koko suvun WhatsApp-ryhmän hiljenemään? — Isän poistetut valokuvat | Onko vitsi liian lähellä jonkun omaa elämää? |

**Koepelissä tarkistettavaa.** Käykää ensin läpi kolmannen glögin kysymys sekä turvasanaan, exiin ja parisuhteisiin liittyvät vastaukset. Jokainen niistä voi päätyä yhteen minkä tahansa muun teeman kanssa. Jos jokin vitsi toimii vain tietyn kysymyksen parina, vaihtakaa se yleiskäyttöisempään.

Kahdellatoista pelaajalla jaetaan 48 korttia kerralla. Neljännellä kierroksella jopa 36 aiempaa vastausta on jo käytetty, joten pakkaan tarvitaan vähintään 84 erilaista vastausta. Nykyisestä pakasta voi poistaa 12 ennen kuin pitää kirjoittaa korvaavia kortteja.

Kahdestaan pelatessa kummallakin on vain yksi sallittu äänestyskohde. Kun molemmat pelaavat ja äänestävät, molemmat saavat 120 pistettä. Arvioikaa kilpailullisuutta vähintään kolmella pelaajalla.

## Muutosten tarkistus

Aja `npm test`. Testit tarkistavat muun muassa sanalistojen kaksoiskappaleet, korttien riittävyyden, aukot, ääkköset, ryhmittelyn ja pisteet. Ne eivät arvioi huumoria. Käynnistä peli uudelleen ja valitse **Yksittäispeli**, jotta kokeilu ei kirjaudu tulostaululle.
