# BabelBots

**Four robots. Zero words. Watch them invent a language, with a grammar, in your browser.**

### [▶ Try it live](https://moustafa55-6.github.io/babelbots/)

![After learning: robots talking, learning curve and grammar detector](docs/after.png)

One robot sees a fruit somewhere on an island. It can only say two syllables. Another robot, which saw nothing, must walk to the right place and pick the right fruit. At birth every syllable is noise. Nobody gives them a dictionary.

After a few tens of thousands of games, a shared language appears:

![The invented dictionary](docs/dictionary.png)

In this tribe the first syllable names the **place** and the second names the **fruit**. Another tribe invents different words, and may swap the order.

## How it works

![One game](docs/how-it-works.png)

- Each robot has a small "mouth" (meaning to syllables) and "ear" (syllables to meaning), written from scratch in JavaScript.
- The only teaching signal is whether the fruit was right and whether the place was right (REINFORCE).
- 5 of the 25 fruit and place combinations are **never practised**. They are the exam for whether the robots learned a rule or just memorised a list.

## Measured results

100 separate tribes, 100,000 games each (`src/lang.js`):

| | average |
|---|---|
| Understanding of practised combinations | 99% |
| Understanding of never-practised combinations | 95% |
| Tribes scoring 90% or more on never-practised ones | 93 of 100 |

![The learning curve](docs/curve.png)

## Play with it

- **Let them talk**: start learning, at three speeds.
- **Speak their language**: choose two syllables and see where a robot goes.
- **Newborn**: replace one robot with a blank one and watch it pick up the language.
- **New tribe**: a new language from nothing.
- **Sound**: hear them.

[Watch the demo video](docs/babelbots-demo.mp4)

## Honest notes

- Emergent communication through signalling games is an established research area (going back to David Lewis, 1969). BabelBots is a small, interactive way to see it, not a new discovery.
- The world is tiny, and the model is built so that "fruit" and "place" signals add together. That design makes a grammar much easier to find. Which syllable means what is not programmed.
- Some tribes end with an imperfect language.

## Run locally

```
npm start   # then open http://localhost:8000
npm test
```

Built by **Mostafa Alshikh Ali**. MIT licence.
