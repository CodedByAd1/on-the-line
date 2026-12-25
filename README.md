# On the Line

A 3D site that teaches people to spot five common phone scams, in English and Hindi.

**Try it: https://on-the-line-beta.vercel.app**

![A phone frozen in snow with a red fishing line going down through its screen, beside the words On the Line](share.jpg)

You are the fish. A red line leads down from a phone frozen in snow, and every bait on it is a real kind of scam:

1. a delivery text that asks for a small fee
2. a QR code that takes money instead of paying you
3. a call from "your bank" that wants an OTP
4. a job offer that asks you to pay first
5. a cloned voice that sounds like family

Touch what looks wrong in each message to turn it over and read what it really means. Find everything, cut the bait loose, and copy the advice for your family.

Every message, name and number in the game is made up, and nothing you do is sent anywhere.

**Already lost money?** Call your bank now. In India, also call 1930 or report it at [cybercrime.gov.in](https://cybercrime.gov.in).

## Run it on your computer

There is nothing to install or build, but the page has to come from a local server. With Python:

```
python -m http.server 8000 --bind 127.0.0.1
```

Then open http://localhost:8000. To check the rules of the game and that both languages are complete (needs Node.js):

```
npm test
```

## What is in here

| File | What it does |
| --- | --- |
| `index.html` | The page, its styles and its English text |
| `en.js`, `hi.js` | The words of the five scams in each language. `hi.js` also has the Hindi text of the page |
| `rig.js` | The rules of the game, with no 3D |
| `rig.test.js` | The check that `npm test` runs |
| `models.js` | Every 3D object, built in code |
| `main.js` | The scenes, the scrolling, and touch, mouse and keyboard |
| `sound.js` | The music and sound effects, made in code |
| `share.jpg` | The picture shown when the link is shared |

If you change the words in one language, change them in the other too.

## Where the advice comes from

- [Reserve Bank of India: the BE(A)WARE booklet](https://www.rbi.org.in/commonperson/Upload/english/Content/PDFs/English%20BEAWARE.pdf)
- [Delhi Police: job fraud](https://cyber.delhipolice.gov.in/Jobfraudcallcentre.html)
- [FTC, United States: top text message scams](https://www.ftc.gov/news-events/news/press-releases/2025/04/new-ftc-data-show-top-text-message-scams-2024-overall-losses-text-scams-hit-470-million)
- [FTC, United States: cloned voices and family emergencies](https://consumer.ftc.gov/consumer-alerts/2023/03/scammers-use-ai-enhance-their-family-emergency-schemes)
- [The Quint: the secret family word](https://www.thequint.com/news/webqoof/ai-voice-cloning-scam-fraud-safety-and-awareness)

## Made with

- [Three.js](https://threejs.org) r180, [MIT licence](vendor/three-LICENSE.txt)
- [Anek](https://github.com/EkType/Anek) Latin and Devanagari, [SIL Open Font License](fonts/anek-LICENSE.txt)
