// Lumivisa – muokattava luonnos. Oikea vastaus on 0 = A, 1 = B, 2 = C, 3 = D.
// arena: true tarkoittaa, että pelaajat liikkuvat vastauskulmiin.
export const questions = [
  {
    prompt: 'Mitä jouluruokaa näistä aineksista tehdään?',
    picture: { id: 'kitchen', alt: 'Leikkuulaudalla on punajuuri, porkkana, sipuli ja suolakurkku.' },
    explanation: 'Punajuuri, porkkana, sipuli ja suolakurkku ovat rosollin aineksia.',
    choices: ['Kalakeittoa', 'Rosollia', 'Sienisalaattia', 'Lipeäkalaa'],
    correct: 1,
  },
  {
    prompt: 'Missä kaupungissa joulurauha julistetaan Brinkkalan talon parvekkeelta?',
    seconds: 7,
    choices: ['Porvoossa', 'Raumalla', 'Turussa', 'Helsingissä'],
    correct: 2,
  },
  {
    arena: true,
    prompt: 'Mikä näistä on Suomen kansallislintu?',
    choices: ['Metso', 'Kuikka', 'Kyhmyjoutsen', 'Laulujoutsen'],
    correct: 3,
  },
  {
    prompt: 'Kuka on kuvassa?',
    picture: {
      id: 'photo-01',
      file: '01.jpg',
      alt: 'Silmälasipäinen mies, jolla on lyhyet hiukset, tumma paita ja kultaketju.',
    },
    explanation: 'Tony Halme tuli tunnetuksi Gladiaattoreista ja nousi eduskuntaan vuonna 2003.',
    choices: ['Juha Mieto', 'Tony Halme', 'Teuvo Hakkarainen', 'Timo Soini'],
    correct: 1,
  },
  {
    prompt: 'Minkä puun oksista perinteinen saunavihta yleensä tehdään?',
    seconds: 6,
    choices: ['Koivun', 'Haavan', 'Pihlajan', 'Lepän'],
    correct: 0,
  },
  {
    arena: true,
    prompt: 'Mökkisauna lämpenee 45 minuutissa. Milloin sytytät kiukaan, jos löylyyn mennään klo 17.15?',
    choices: ['Klo 16.15', 'Klo 16.30', 'Klo 16.45', 'Klo 17.00'],
    correct: 1,
  },
  {
    prompt: 'Missä kaupungissa tämä tori on?',
    picture: {
      id: 'photo-02',
      file: '02.jpg',
      alt: 'Kivetyn torin laidalla on matalia rakennuksia. Taustalla näkyy raatihuoneen torni.',
    },
    explanation: 'Kuvassa on Vanhan Rauman Kauppatori Isokirkkokadulta nähtynä.',
    choices: ['Raumalla', 'Porvoossa', 'Naantalissa', 'Raahessa'],
    correct: 0,
  },
  {
    prompt: 'Mikä joululaatikko tunnetaan Hämeessä nimellä tuuvinki?',
    choices: ['Lanttulaatikko', 'Maksalaatikko', 'Porkkanalaatikko', 'Perunalaatikko'],
    correct: 3,
  },
  {
    prompt: 'Minkä Suomen kaupungin nimi kuvista muodostuu?',
    seconds: 8,
    picture: {
      id: 'town',
      alt: 'Vasemmalla on tiilistä muurattu seinä, keskellä plusmerkki ja oikealla metsässä virtaava joki.',
    },
    explanation: 'Seinä + joki = Seinäjoki.',
    choices: ['Seinäjoki', 'Joensuu', 'Savonlinna', 'Järvenpää'],
    correct: 0,
  },
  {
    prompt: 'Kuka puhuu mikrofoniin?',
    picture: {
      id: 'photo-03',
      file: '03.jpg',
      alt: 'Tummaan neuleeseen pukeutunut harmaantuva mies puhuu kädessään olevaan mikrofoniin.',
    },
    explanation: 'Kalastaja ja kirjailija Pentti Linkola Helsingin kirjamessuilla vuonna 2010.',
    choices: ['Hannu Hautala', 'Eero Paloheimo', 'Pentti Linkola', 'Ilkka Hanski'],
    correct: 2,
  },
  {
    arena: true,
    prompt: 'Mikä on Suomen kansalliskukka?',
    choices: ['Kissankello', 'Valkovuokko', 'Kielo', 'Sinivuokko'],
    correct: 2,
  },
  {
    prompt: 'Missä kaupungissa tämä rakennus on?',
    picture: {
      id: 'photo-04',
      file: '04.jpg',
      alt: 'Vaalea linnamainen rakennus, jossa on useita torneja. Edessä kaartuu tie.',
    },
    explanation: 'Kuvassa on Imatran Valtionhotelli Imatrankosken vieressä.',
    choices: ['Savonlinnassa', 'Lappeenrannassa', 'Kajaanissa', 'Imatralla'],
    correct: 3,
  },
  {
    prompt: 'Montako paria saat, kun yhdistät samanlaiset sukat?',
    picture: {
      id: 'laundry',
      alt: 'Ylärivin kuvioina ovat tähti, raidat, vinoneliö ja pilkut. Alarivillä ovat raidat, sydän, pilkut ja tähti.',
    },
    explanation: 'Tähti-, raita- ja pilkkusukilla on pari. Sydän ja vinoneliö jäävät yksin.',
    choices: ['Yksi', 'Kaksi', 'Kolme', 'Neljä'],
    correct: 2,
  },
  {
    prompt: 'Kuka puhuu vanhassa valokuvassa?',
    picture: {
      id: 'photo-05',
      file: '05.jpg',
      alt: 'Mustavalkoisessa valokuvassa pukuun pukeutunut mies seisoo puhujakorokkeella.',
    },
    explanation: 'Lapuan liikkeen johtohahmo Vihtori Kosola puhuu Lapuan päivillä vuonna 1930.',
    choices: ['Vihtori Kosola', 'P. E. Svinhufvud', 'Väinö Tanner', 'K. J. Ståhlberg'],
    correct: 0,
  },
  {
    arena: true,
    prompt: 'Jos jouluaatto on torstai, mikä viikonpäivä on uudenvuodenpäivä?',
    choices: ['Perjantai', 'Lauantai', 'Keskiviikko', 'Torstai'],
    correct: 0,
  },
]
