# Notchling

A tiny creature that lives in your MacBook notch. It panics when you close the lid, holds a grudge if you slam it, and forgives you if you pet it.

![Notchling bracing its arms as a MacBook lid closes, getting squashed and sulking, then being petted, falling asleep, begging for power and eating a lightning bolt](docs/demo.gif)

*Recorded from the browser preview, which runs the same creature as the app.*

## Pick a character

![Ronin, a robot samurai: happy with cherry blossom, slicing a lightning bolt, and holding a lid up with a sword](docs/ronin.png)

Choose **Character** in the menu bar to switch. They all share the same memory of you.

- **Notchling**: the original soft coral creature.
- **Ronin**: a robot samurai in real 3D. It has no mouth, so its visor and horns show its mood.
- **Lintel**: a mossy stone giant in real 3D. His face is a doorway, with lantern eyes inside and two shutters that work like ears.
- **Sanba**: a wandering swordsman in real 3D. He carries three swords: two for his hands and one for his ponytail, which is a giant ink brush.

![Ronin watching the cursor, being petted, hanging upside down from the notch, holding a closing lid up with a bending sword, turning its back, slicing a lightning bolt and falling asleep](docs/ronin.gif)

*Recorded from the browser preview, with a larger notch so you can see the detail.*

| Moment | What Ronin does |
|---|---|
| Resting | Tucks its body into its helmet and turns its head to follow your cursor |
| Bored | Hangs upside down from a silk cord |
| Lid closing | Plants its sword on the bottom of the screen. The blade bends as you push |
| Lid reopened | Turns its back on you, then glances over its shoulder |
| Petted | Smiles in a drift of cherry blossom |
| Low battery | Droops its horns and shows a red battery on its visor |
| Plugged in | Cuts the lightning bolt in half and charges from both pieces |

| Moment | What Lintel does |
|---|---|
| Resting | Tucks his body away and watches your cursor from his doorway |
| Bored | Swings on two vines |
| Lid closing | Raises a stone pillar under each hand. They bow and crack as you push |
| Lid reopened | Shuts his shutters, then peeks out |
| Petted | Grows daisies on his moss, surrounded by fireflies |
| Low battery | His eyes and keystone turn red |
| Plugged in | Swallows the lightning bolt, shuts the shutters, then opens them glowing green |

| Moment | What Sanba does |
|---|---|
| Resting | Chews a straw and watches your cursor, three swords crossed on his back |
| Bored | Does one-handed pull-ups on the notch, counting from 9,990 |
| Lid closing | Plants all three swords and grins. The blades bend as you push |
| Lid reopened | Turns his back, then glances over his shoulder |
| Petted | Looks away and blushes. His ponytail wags anyway |
| Low battery | His stomach growls. The gems on his swords go out one by one as the battery drains |
| Plugged in | Cuts the lightning bolt three times at once. It falls apart when he sheathes his swords, then he eats the slices |

The tables below describe Notchling. Ronin, Lintel and Sanba follow the same triggers.

## The lid

It reads the real angle of your screen hinge, so it reacts to the lid as you move it.

| Lid angle | What happens |
|---|---|
| Open | Peeks out, watches your cursor, sometimes dangles by one arm |
| Below 88° | Grips the edge of the notch and gets nervous |
| Below 74° | Shoots its arms to the bottom of the screen to hold the lid up |
| Below 40° | Gets squashed |
| Reopened | Folds its arms and sulks |

## The rest of its life

| What you do | What happens |
|---|---|
| Rub the cursor back and forth over it | Purrs, floats hearts and trusts you more. This also ends a sulk early |
| Slam the lid | Trusts you a lot less, and says so |
| Lose its trust | Hides deeper in the notch and sulks for longer |
| Leave the cursor still for 90 seconds | Falls asleep, then denies it when you come back |
| Let the battery drop to 15% | Turns pale and begs for a charger |
| Plug in the charger | Eats a lightning bolt |
| Visit in December | Wears a hat (Ronin, Lintel and Sanba get snow) |

It remembers you between launches. The eyes icon in the menu bar shows its trust in hearts and how often you have squashed, slammed and petted it. Lost trust slowly comes back to neutral on its own.

## Install

You need macOS 13 or later and the Xcode command line tools (`xcode-select --install`).

```bash
git clone https://github.com/madhukoseke/notchling.git
cd notchling
bash build.sh run
```

This builds `dist/Notchling.app` and opens it. There is no Dock icon. Use the eyes icon in the menu bar to see the lid angle and its trust in you, switch character, fake a lid close, give it a snack, make it forget everything, or quit.

## Quit

Any of these closes Notchling:

- Click the eyes icon in the menu bar and choose **Quit Notchling**.
- Can't see the icon? A full menu bar can hide it. Open `Notchling.app` again and choose **Quit Notchling** in the dialog.
- From the project folder, run:

```bash
bash build.sh quit
```

## Will it work on my Mac?

Check that your lid sensor is readable. This prints the live angle for 10 seconds:

```bash
bash build.sh check
```

| Mac | Lid sensor |
|---|---|
| MacBook Pro 14" and 16" (2021 and later) | Expected to work |
| MacBook Air (M2 and later) | Expected to work |
| MacBook Pro 16" (2019) | Expected to work, with a drawn notch |
| MacBook Pro 13", MacBook Air M1, MacBook Neo, desktop Macs | No sensor |

This list is based on the compatibility data in [LidAngleSensor](https://github.com/samhenrigold/LidAngleSensor), not on testing every model. Without a sensor, **Fake a Lid Close** in the menu bar still plays the whole routine.

## Try it without building

Clone the repo and open `preview.html` in a browser. Drag the slider to close a pretend MacBook, or press **Slam it**. You can also pet it, drain its battery, plug it in, or bore it to sleep. Ronin, Lintel and Sanba need a browser with WebGL 2.

## Make it yours

Everything about the creature is in [`Resources/creature.js`](Resources/creature.js):

- `TUNE` holds the trigger angles, timings, battery level and colors.
- `LINES` holds everything it says.

Ronin's colors, lines and 3D model are in [`Resources/ronin.js`](Resources/ronin.js), under `RONIN`, `RONIN_LINES` and `buildRonin`. Lintel's are in [`Resources/lintel.js`](Resources/lintel.js), under `LINTEL`, `LINTEL_LINES` and `buildLintel`. Sanba's are in [`Resources/sanba.js`](Resources/sanba.js), under `SANBA`, `SANBA_LINES` and `buildSanba`. The triggers in `TUNE` apply to all four.

If your screen turns off before the squash, raise `squashAt`. Refresh `preview.html` to see a change, then run `bash build.sh run` to rebuild the app. It replaces the running copy.

## How it works

```
Lid sensor ──> LidSensor.swift ──> AppDelegate.swift ──> NotchOverlay.swift ──> creature.js
 (IOKit HID)    angle in degrees     30 times a second     transparent window     draws on a canvas
```

| File | Job |
|---|---|
| `Sources/Notchling/LidSensor.swift` | Reads the hinge angle |
| `Sources/Notchling/NotchOverlay.swift` | Finds the notch and hosts a transparent, click-through window |
| `Sources/Notchling/AppDelegate.swift` | Menu bar item and the update loop |
| `Sources/Notchling/Memory.swift` | Saves what it remembers about you |
| `Sources/Notchling/Power.swift` | Reads the battery level and charger |
| `Sources/Notchling/Creature.swift` | Remembers which character you picked |
| `Resources/creature.js` | Moods, springs and Notchling's drawing |
| `Resources/ronin.js` | The 3D renderer, and Ronin's model, poses and drawing |
| `Resources/lintel.js` | Lintel's model, poses and drawing |
| `Resources/sanba.js` | Sanba's model, poses and drawing |
| `preview.html` | The same creatures on a pretend laptop |

The overlay never takes focus or blocks clicks. The app makes no network requests. Its memory is four numbers and your choice of character, stored on your Mac. **Make It Forget Everything** resets the numbers.

## Known limits

- Apple has no public API for the lid sensor, so a macOS update could break it.
- The app is signed only for local use, so build it yourself rather than sharing the `.app`.
- When the Mac goes to sleep, the show is over.

## Credits

The method for reading the lid sensor comes from [LidAngleSensor](https://github.com/samhenrigold/LidAngleSensor) by Sam Henri Gold (Apache-2.0).
