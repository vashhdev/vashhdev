# Noddy's yard

Noddy is a brown doberman who lives on [my profile](https://github.com/vashhdev). Every day I write code, I leave him a treat in my contribution graph, and he learns to find them with reinforcement learning.

## How it works

- **The yard** is the last 26 weeks of contributions. Every day with a contribution has a treat.
- **What he knows:** the squares within three steps of him, roughly where he has just been, and which way the treats smell. He remembers not to walk straight back into something he just bumped. He has no map.
- **How he learns:** a small Double DQN in plain JavaScript, with no libraries. A treat is worth +1, bumping into something costs him, and dawdling costs a little.
- **Why it takes weeks:** he only gets 600 practice steps and 120 learning updates a day. At night he replays the last 14 days of walks.
- **The dotted "luck" line** is how much a dog walking at random finds.

## Add a puddle

[Open an issue](https://github.com/vashhdev/vashhdev/issues/new?title=puddle) titled `puddle`, or `puddle T3` to choose a square. He has to work out a way around it on his next walk.

- One puddle per person, and at most eight in the yard.
- They dry up after seven days.
- They cannot cover a contribution or block him in. If your square is not allowed, the nearest one that is gets wet.
- When nobody visits, it sometimes rains.

## Files

| File | What it does |
|---|---|
| `brain.mjs` | The neural network and the learning |
| `yard.mjs` | The yard, what Noddy senses, and his rewards |
| `train.mjs` | One day of practice, sleep and a walk |
| `puddles.mjs` | Visitor puddles and rain |
| `render.mjs` | Draws the animated SVG |
| `live.mjs` | The daily run |
| `reply.mjs` | Answers puddle issues |
| `cards.mjs`, `sources.mjs`, `api/` | The Spotify and Duolingo cards, hosted on Vercel |
| `page.mjs`, `assets/` | The hello banner, project cards and link signs |
| `prototype.mjs` | Local preview of 100 days |

Run the tests with `node --test noddy/test.mjs`.
