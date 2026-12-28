# BloodHack

NetHack 5.0, rewritten in the [Blood](https://github.com/anomalyco/blood) programming language. It keeps
the look of a character grid, in Blood's red, and adds a mouse, touch, menus, a searchable list of
commands, automatic exploring and automatic saving.

It runs in two ways from the same code:

- **On a web page.** One HTML file with everything in it. It works from any web server, or opened
  straight from the disk. There is no server side: games, scores and options stay in the browser.
- **In a terminal**, as a native program.

## Playing

Arrow keys, `hjklyubn` or the keypad move. `Tab` explores, `<` and `>` walk to the stairs and take
them, `Z` rests until healed, `i` opens your bag, `#` lists every command, `?` explains the game. A
click or tap walks, attacks or opens; a right click or long press shows what can be done there. On a
phone, swiping moves.

The game saves by itself. On the web page, **Saved games** on the title screen can save a game to a
file and load it again, also into the terminal program and back. Clearing the browser's data for
the page deletes the games in it.

## Building

You need Blood 0.0.26 and Clang/LLD 21 (with `wasm-ld` for the web page).

```sh
./build-web.sh      # dist/bloodhack.html
./build-native.sh   # dist/bloodhack, for the system you are on
```

To publish the web page, put `dist/bloodhack.html` on any static host.

`./build-native.sh TARGET` builds for another system: `linux-x64`, `linux-arm64`, `macos-arm64` or
`windows-x64`. That needs the other system's libraries for linking, so it is easiest to build on the
system itself.

| System | State |
| --- | --- |
| Web page, Chrome and Firefox on Linux | played and tested |
| Linux x86-64, terminal | played and tested |
| Linux arm64, macOS arm64, Windows x64 | the code compiles; never linked or run |
| Safari, real phones | not tried; touch was tested in Chrome's phone emulation |

The terminal program keeps its files in `~/.local/share/bloodhack` (Linux),
`~/Library/Application Support/BloodHack` (macOS) or `%APPDATA%\BloodHack` (Windows).
`bloodhack --help` lists its options.

## How it is laid out

| Folder | What is in it |
| --- | --- |
| `core` | the game itself: rules, levels, monsters. It does no input or output |
| `core/data` | tables, level scripts and texts, made from NetHack's own by `tools/gen` |
| `face` | what the player sees: the character grid, menus, keys, clicks, saved games |
| `web` | the exports and the page around them |
| `term` | the terminal program |
| `tools/peek` | a developer tool that draws levels and plays test games |

NetHack's Lua level scripts run unchanged, in Blood's own Lua.

## Tests

```sh
blood test core
blood test face
```

Among them, a scripted hero of every role goes down all the stairs, passes the quest leader and Vlad's
Tower, performs the ritual, takes the Amulet, climbs back, crosses the planes and ascends. These heroes
are set down on the squares that matter and kept healthy, so the tests show that the way is open, not
that the game is balanced. `tools/peek` plays random games and checks after every command that nothing
has come apart:

```sh
blood build tools/peek -o peek
./peek play 1 20 800 10     # seed, games, commands, percent of random commands
./peek ui 1 20 4000         # random keys and clicks through the whole interface
```

## What differs from NetHack

- Left out: bones levels, the tutorial, explore mode, the chronicle, most debugging commands, the
  text of novels, and NetHack's own save files and configuration files.
- The ball and chain of a punished hero is carried, not dragged.
- Vault guards dig a simpler corridor.
- The quest leader speaks once per approach.
- The odds of the sounds a level makes are approximate.
- There is no `--More--`. Every message is kept, and `Ctrl-P` shows them again.
- Added: exploring, resting, walking to stairs, and travel by click.

The rules were rewritten by reading NetHack's C code, not translated by a machine, so there will be
other differences nobody has noticed yet.

## Licence

NetHack is copyright 1985-2026 by Stichting Mathematisch Centrum, M. Stephenson and the NetHack
DevTeam. BloodHack is a modified version of it, made in December 2026, and is distributed under the
NetHack General Public License in [LICENSE](LICENSE). It comes with no warranty. It is not the
DevTeam's work: please don't send them its bugs.
