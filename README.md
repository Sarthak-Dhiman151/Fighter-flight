# Akash Rakshak

**An Indian Air Force inspired arcade missile-dodge flight game.** Outfly the swarm, chain explosions, collect coins, and unlock legendary fighters.

Akash Rakshak ("Sky Guardian") drops you into the cockpit of an IAF jet with an ever-growing swarm of homing missiles on your tail. Survive as long as you can, burn flares to confuse the missiles, trigger chain explosions, and spend your earnings in the hangar.

## Features

### Game modes
| Mode | Description |
| --- | --- |
| **Endless** | Survive as long as possible |
| **Time Attack** | Survive 60 seconds |
| **Hardcore** | Higher speed, double coins |
| **Training** | Invincible practice mode |

### Fleet
Six unlockable aircraft, each with its own handling, armor and special ability:

| Aircraft | Role | Special ability |
| --- | --- | --- |
| **Tejas** (LCA Mk-1) | Light Combat | Afterburner Surge: doubled boost power for 3 seconds |
| **Su-30MKI** | Air Superiority | BrahMos Barrage: destroys up to 6 nearby missiles |
| **Rafale** | Multirole | Spectra Jammer: missiles lose their lock for 4 seconds |
| **MiG-29** | Interceptor | Raptor Fuel: boost meter regenerates 60% faster |
| **Mirage 2000** | Interceptor | Delta Dash: top speed permanently +18% |
| **Jaguar** | Strike | Flare Screen: heavy armor plus flares to confuse missiles |

### Progression
- **Hangar:** spend coins to unlock aircraft and buy permanent upgrades (Engine, Agility, Boost Cells, Armor Plating, Salvage).
- **Skins:** Squadron Standard, Desert Storm, Night Hawk, Jungle Camo and Digital Blue.
- **Achievements** that unlock from your run and lifetime stats.
- **Persistent save data:** coins, best scores, unlocks and settings are stored locally in the browser.

### Gameplay systems
- Difficulty ramps up the longer you survive, with periodic missile salvos.
- Flares draw missiles away, on a cooldown.
- Boost meter that drains and regenerates.
- Coin drops with a magnet pull, and rare health pickups.
- Chain explosions and particle effects.
- Procedural audio and a scrolling background.

## Controls

**Desktop**

| Key | Action |
| --- | --- |
| `W` / `↑` / `Space` | Boost |
| `A` `D` / `←` `→` | Steer |
| `S` / `↓` | Brake |
| `E` | Special ability |
| `F` / `X` | Deploy flares |
| `P` / `Esc` | Pause |

**Mobile & Android:**
- Always-visible **Fixed Analog Flight Stick** on one side with compass bezel & spring-centered puck, and an ergonomic radial **Action Deck** (**Boost** with live fuel ring, **Flare**, **Aircraft Special Ability**, and **Airbrake**) on the opposite side (left/right mirrorable in **Config**).
- Native tactile haptics for hits, flares, abilities, near-misses, and chain explosions.


## Releases

| Release | Description |
| --- | --- |
| [v1.1.0](https://github.com/Sarthak-Dhiman151/Fighter-flight/releases/tag/v1.1.0) | UI redesign, new gameplay systems, and Squadron Ops and progression updates for Android and Web. |
| [v1.0.0](https://github.com/Sarthak-Dhiman151/Fighter-flight/releases/tag/v1.0.0) | First Android and Web release, introducing the installable APK, mobile controls, native haptics, and offline support. |

## Project structure

```
src/
├── App.tsx              # Screen routing (menu, hangar, game, achievements, settings)
├── components/          # UI screens and overlays
└── game/
    ├── engine/          # Game loop, player, missiles, particles, background
    ├── GameCanvas.tsx   # Canvas host
    ├── constants.ts     # Aircraft, upgrades, skins, achievements, tuning values
    ├── input.ts         # Keyboard and joystick input
    ├── audio.ts         # Sound
    └── storage.ts       # Save data
```



## Disclaimer

This is a fan-made, non-commercial project. It is not affiliated with or endorsed by the Indian Air Force or any aircraft manufacturer.
