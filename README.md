# AnkiLite

AnkiLite is a local flashcard app for studying system design, coding interviews, and technical topics. It serves a browser-based deck viewer and includes a command-line tool for managing cards and importing Anki `.apkg` decks.

## Features

- Study the bundled System Design, System Design Exercises, and Object-Oriented Design decks.
- Flip cards with the keyboard, mark a card for another review, or mark it as known.
- Switch between dark and light themes; the preference is saved in the browser.
- View deck images and diagrams alongside card content.
- Start and check the local web server, list decks, add cards, remove decks, and import `.apkg` files from the CLI.

## Run from source

Requirements: Node.js 22.12 or newer and npm.

Get the source from GitHub with the repository's **Code** menu. Run these commands from the extracted or cloned repository directory:

```sh
npm ci
npm start
```

Open <http://localhost:3000>. To use the CLI from this checkout, run `node bin/ankilite.js --help`.

```sh
node bin/ankilite.js list
node bin/ankilite.js import ./my-deck.apkg
node bin/ankilite.js add --deck "Interview Prep" --question "What is a load balancer?" --answer "It distributes requests across multiple targets."
```

CLI deck changes are saved to `public/decks.json`. The app runs locally; it does not require an account or a hosted service.

## How it works

```mermaid
flowchart LR
  Browser[Browser study UI] -->|HTTP| Server[Local Express server]
  Server --> Pages[public/index.html, decks, images]
  CLI[AnkiLite CLI] -->|reads and updates| Decks[public/decks.json]
  CLI -->|starts and checks| Server
```

The browser UI is served from `public/`. The CLI imports Anki `.apkg` note fields into the app's JSON deck file; importing requires Python 3 on `PATH`.

## Tests

```sh
npm ci
npm test
```

The CI workflow runs these tests on Linux, macOS, and Windows with supported Node.js versions. See [Testing](docs/TESTING.md) for details.

## License

MIT. See [LICENSE](LICENSE).
