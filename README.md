# Notchling

A tiny creature that lives in your MacBook notch. It panics when you close the lid, holds a grudge if you slam it, and forgives you if you pet it.

![Notchling peeking out of a MacBook notch, bracing its arms as the lid closes, getting squashed, then sulking](docs/demo.gif)

*Recorded from the browser preview, which runs the same creature as the app.*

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
| Visit in December | Wears a hat |

It remembers you between launches. The eyes icon in the menu bar shows its trust in hearts and how often you have squashed, slammed and petted it. Lost trust slowly comes back to neutral on its own.

## Install

You need macOS 13 or later and the Xcode command line tools (`xcode-select --install`).

```bash
git clone https://github.com/madhukoseke/notchling.git
cd notchling
bash build.sh run
```

This builds `dist/Notchling.app` and opens it. There is no Dock icon. Use the eyes icon in the menu bar to see the lid angle and its trust in you, fake a lid close, give it a snack, make it forget everything, or quit.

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

Clone the repo and open `preview.html` in a browser. Drag the slider to close a pretend MacBook, or press **Slam it**. You can also pet it, drain its battery, plug it in, or bore it to sleep.

## Make it yours

Everything about the creature is in [`Resources/creature.js`](Resources/creature.js):

- `TUNE` holds the trigger angles, timings, battery level and colors.
- `LINES` holds everything it says.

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
| `Resources/creature.js` | Moods, springs and drawing |
| `preview.html` | The same creature on a pretend laptop |

The overlay never takes focus or blocks clicks. The app makes no network requests. Its memory is four numbers stored on your Mac, and **Make It Forget Everything** resets them.

## Known limits

- Apple has no public API for the lid sensor, so a macOS update could break it.
- The app is signed only for local use, so build it yourself rather than sharing the `.app`.
- When the Mac goes to sleep, the show is over.

## Credits

The method for reading the lid sensor comes from [LidAngleSensor](https://github.com/samhenrigold/LidAngleSensor) by Sam Henri Gold (Apache-2.0).
