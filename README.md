<div align="center">

<img src="public/assets/portraits/santa.png" width="56" alt="">
<img src="public/assets/portraits/elf.png" width="56" alt="">
<img src="public/assets/portraits/deer.png" width="56" alt="">

# Christmas Funtime 🎄

**One TV, up to 12 phones, and one very suspicious relative with an axe.**

[Gather round](#-gather-round) · [The games](#-the-games) · [Host controls](#-host-controls) · [Make it yours](#-make-it-yours)

</div>

Put the glögi on, pass around the gingerbread, and give everyone a seat on the sofa. Start a game and watch the slot machine draw **four different games**. Two come from the party games and two from the winter sports, in random order. Scores carry across all four games and tied winners share the podium.

![Nine players below the cabin in Summit Showdown](docs/raid.png)

## ☕ Gather round

You’ll need a laptop with **Node.js 24+** and npm, a shared screen, and a phone browser for each player. On home Wi-Fi, guests can join straight from the camera app. The laptop runs the game and sends each phone its own view. Phones with WebGL 2 draw the 3D races locally.

```sh
git clone https://github.com/eastyardg/christmas-funtime.git
cd christmas-funtime
npm ci
npm start
```

1. Connect the laptop and phones to the same trusted Wi-Fi. Mirror the laptop to the TV.
2. Open **[the TV lobby](http://localhost:2412/tv)** on the laptop. Press F11 for full screen.
3. Have everyone scan the QR code on the TV, pick a name and find their coloured player number. The host can play on a phone too.
4. Choose **Start Game** and let the reels spin. Read the first briefing together and hit **Let’s Play**. The phones switch controls automatically.

> **Trying it before the guests arrive?** Open [a controller](http://localhost:2412/play) in another tab. A private window gives you a second player. You can rehearse solo, even if the only vote you get is from an elf.

## 🎁 The games

### Summit Showdown

Steer with the stick. Run over gifts to heal or equip the pictured weapon. The large button targets your nearest rival in range. Dodge snowballs and gunfire, or close in for a two-hit axe knockout. **Kick** sends a nearby rival tumbling downhill. Playing alone adds two computer opponents.

Hold the summit alone for 5 points per second (up to 150), plus 40 per knockout. The storm closes in as the fight progresses. If several players survive 80 seconds, summit time decides who gets the key hunt, followed by health and distance to the summit.

The last survivor has 35 seconds to search the gold gifts with **Open**. Find the key, return to the cabin door and tap **Enter** for 350 points.

### Polar Quiz

Six questions let you tap an answer. For the other four, look up and steer your character into the right corner. You can still change your mind until the clock hits zero. Each correct answer earns 100 points.

![A four-corner quiz arena with the players gathered in the centre](docs/arena.png)

### Sleigh Mail

Four rounds of anonymous punchlines. Pick one of four replies on your phone, then vote for someone else’s. Earn 80 points per vote and a 40-point bonus if you vote for each other. Expect mild adult humour and the occasional awkward sauna story.

### Snow Chorus ❄️

For five prompts, guess what the others will type. The largest matching groups get 100 points each, smaller matches get 40, and lone answers get zero. If everyone agrees, you each get 150. Spaces, punctuation and capitalisation don’t matter.

When there are different answers, **the host judges on the TV**. The answers are anonymous until scoring. Select similar answers and click **Group** to count them together. Repeat for other groups, or click **Undo** to reverse the last merge. Click **Score Round** when ready, even if no answers match. Identical replies score automatically. The host can submit an answer on their own phone like everyone else.

<div align="center">
<img src="docs/phone.png" width="25%" alt="Phone join screen with a glowing Christmas tree">
<img src="docs/controller.png" width="25%" alt="Movement stick, weapon and kick buttons">
<img src="docs/hand.png" width="25%" alt="A private hand of four punchlines">
</div>

### Snowmobile Rally

Race two laps. Line up with the green gates to build speed. Turn the phone sideways for a full-screen view and steer with the arrows or enable tilt over HTTPS.

### Ski Jumping

One player jumps at a time. Watch the hill on the TV. **Hold** to tuck into the tracks, then **release on green** just before the edge. Gently tilt forward, back or sideways to balance in the air. Hold steady for landing. Each player gets one attempt under the same conditions. Distance earns the most points, with extra credit for takeoff, stability and landing.

Enable tilt on the phone and hold it at a comfortable angle as you start. You can also drag on the balance pad in flight. On a desktop controller use Space and the arrow keys.

### Team Bobsleigh

Combine crew inputs on a 1.4 km course. Turn the phone sideways and drag toward the inside edge of either arrow for a gentler lean. Tap the camera name to switch views. On a desktop controller use the arrow keys to lean and D to toggle physics data.

## 🔔 Host controls

| On the laptop | What happens |
| --- | --- |
| Click a lobby portrait | Remove a duplicate or abandoned player after confirmation |
| Enter | Advance the lobby, draw, briefing or standings |
| M | Toggle the TV’s sound effects |
| D during Ski Jumping | Toggle live physics data on the TV |
| Escape | Ask to reset the match and scores |
| End Fight / Skip Timer | Keep fight points earned so far or advance the current timed step. In Ski Jumping this skips the active attempt |
| Play Again | Keep connected players and start fresh |

Players can tap **Ready** between games. The host decides when to continue, so there’s time for a refill. If a phone goes to sleep, reopen the same link in the same browser. Refreshing the TV preserves the match. Stopping the server clears it.

## 🧣 Playing off Wi-Fi

**For phone tilt over HTTPS**, connect both devices to the same private Tailscale network. Run `tailscale serve --https=8443 http://127.0.0.1:2413` and keep it open. Run `npm run winter` in a second terminal and open [the TV](http://localhost:2413/tv). This launches the same mixed game with a private HTTPS link for phones.

For a private test over mobile data without tilt, connect both devices to the same Tailscale network. With the Tailscale CLI installed on the laptop, stop any previous game and run `npm run tailscale`. Open the same localhost TV link and scan the new QR code.

- **Tailscale mode** listens on loopback and the laptop’s Tailscale IPv4 address. The controller uses HTTP inside the [encrypted Tailscale connection](https://tailscale.com/security). Devices allowed to reach port 2412 can watch or join an open lobby. Host controls stay on the laptop.
- **Wi-Fi mode** uses `npm start` and listens on all IPv4 interfaces by default. If a phone can’t connect, check guest-network isolation, the laptop firewall and the address shown on the TV. Restart after changing networks.
- **Keep the party private.** This is a trusted-group game with no player passwords. Avoid forwarding port 2412 to the public internet. Keep live QR codes, host links and playtest screenshots out of public posts.

<details>
<summary>Custom ports and reverse proxies</summary>

Use `PORT` to change the default 2412. In standard mode, `BIND` controls the listening address and `PUBLIC_URL` supplies the origin for the QR code. For a private HTTPS reverse proxy, serve the game at the origin root, forward WebSocket upgrades on `/ws`, and set `PUBLIC_URL` to the external origin. Run a single server instance. When you set `PUBLIC_URL` or `HOST_KEY`, use the private Host link printed in the terminal. Leave all three settings unset for Tailscale mode.

</details>

## 🛠 Make it yours

Swap in a family in-joke in [the quiz](games/questions.js). Give each question four choices, use a zero-based correct index, and set `arena: true` for movement. You can also edit [the punchlines](games/cards.js), [the consensus prompts](games/chorus.js) and [the summit map](public/games/raid-map.js). Restart the server before guests join.

The Node.js server runs a single in-memory room at 30 ticks per second. It resolves movement, loot, votes and scores. WebSockets carry separate TV and phone views. The browser uses Canvas 2D and Three.js. Ski jumping runs at a fixed 120 Hz on the server. Tune the [athlete and scoring](games/winter/jump/config.js) or the [shared hill geometry](public/winter/jump-hill.js) independently of the TV renderer.

| Command | What it does |
| --- | --- |
| `npm test` | Check gameplay, private views, reconnection and scoring across all seven games |
| `npx playwright install chromium` | Install the browser for the end-to-end test |
| `npm run test:browser` | Run an isolated TV, two touch browsers and seven simulated clients. Captures go to the ignored `screenshots/` directory |
| `npm run art` | Rebuild 34 PNG sprites from [editable artwork](source/export.js) and [sprite dimensions](source/sprites.json) |

The bundled [Pixelify Sans](public/fonts/LICENSE) typeface is distributed under the SIL Open Font License.

<div align="center">

<img src="public/assets/lobby/parcel-tall.png" width="48" alt="">

**Hyvää joulua!** May there be room on the sleigh for everyone.

</div>
