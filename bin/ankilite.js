#!/usr/bin/env node
const { Command } = require('commander');
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

const program = new Command();
const PUBLIC_DIR = path.join(__dirname, '../public');
const DECKS_FILE = path.join(PUBLIC_DIR, 'decks.json');
const PID_FILE = path.join(__dirname, '../.ankilite.pid');

function getDecks() {
    if (!fs.existsSync(DECKS_FILE)) {
        return {};
    }
    try {
        return JSON.parse(fs.readFileSync(DECKS_FILE, 'utf8'));
    } catch {
        return {};
    }
}

function saveDecks(decks) {
    if (!fs.existsSync(PUBLIC_DIR)) {
        fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    }
    fs.writeFileSync(DECKS_FILE, JSON.stringify(decks, null, 2));
}

program
    .name('ankilite')
    .description('AnkiLite CLI: Manage decks, import/export cards, and control server')
    .version('1.0.0');

// 1. Server Start
program
    .command('start')
    .description('Start the AnkiLite web server background daemon')
    .option('-p, --port <number>', 'Port to listen on', '3000')
    .action((options) => {
        if (fs.existsSync(PID_FILE)) {
            const pid = fs.readFileSync(PID_FILE, 'utf8').strip();
            console.log(`AnkiLite server is already running (PID: ${pid}).`);
            return;
        }

        const serverScript = path.join(__dirname, 'server.js');
        const out = fs.openSync(path.join(__dirname, 'server.log'), 'a');
        const err = fs.openSync(path.join(__dirname, 'server.log'), 'a');

        const child = spawn(process.execPath, [serverScript], {
            detached: true,
            stdio: ['ignore', out, err],
            env: { ...process.env, PORT: options.port }
        });

        child.unref();
        fs.writeFileSync(PID_FILE, child.pid.toString());
        console.log(`⚡ AnkiLite server started on http://localhost:${options.port} (PID: ${child.pid})`);
    });

// 2. Server Stop
program
    .command('stop')
    .description('Stop the running AnkiLite server daemon')
    .action(() => {
        if (!fs.existsSync(PID_FILE)) {
            console.log('No running AnkiLite server found.');
            return;
        }
        const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8'), 10);
        try {
            process.kill(pid);
            console.log(`Stopped AnkiLite server (PID: ${pid}).`);
        } catch (e) {
            console.log(`Process ${pid} was not running.`);
        }
        fs.unlinkSync(PID_FILE);
    });

// 3. Server Status
program
    .command('status')
    .description('Check AnkiLite server status')
    .action(() => {
        if (!fs.existsSync(PID_FILE)) {
            console.log('AnkiLite server status: STOPPED 🔴');
            return;
        }
        const pid = fs.readFileSync(PID_FILE, 'utf8').trim();
        try {
            process.kill(parseInt(pid, 10), 0);
            console.log(`AnkiLite server status: RUNNING 🟢 (PID: ${pid})`);
        } catch {
            console.log('AnkiLite server status: STOPPED (stale PID file removed) 🔴');
            fs.unlinkSync(PID_FILE);
        }
    });

// 4. List Decks
program
    .command('list')
    .description('List all imported flashcard decks and card counts')
    .action(() => {
        const decks = getDecks();
        const deckNames = Object.keys(decks);
        if (deckNames.length === 0) {
            console.log('No decks loaded. Import an .apkg deck or add cards with `ankilite add`.');
            return;
        }
        console.log('\n📦 Loaded Flashcard Decks:');
        let total = 0;
        deckNames.forEach(name => {
            const count = decks[name].length;
            total += count;
            console.log(`  • ${name}: ${count} cards`);
        });
        console.log(`\nTotal: ${total} cards across ${deckNames.length} decks.\n`);
    });

// 5. Import .apkg deck
program
    .command('import <apkgPath>')
    .description('Import an Anki .apkg deck file into AnkiLite')
    .action((apkgPath) => {
        const absPath = path.resolve(apkgPath);
        if (!fs.existsSync(absPath)) {
            console.error(`Error: File not found at ${absPath}`);
            process.exit(1);
        }

        console.log(`Importing deck from ${absPath}...`);
        try {
            const script = `python3 -c "
import zipfile, sqlite3, tempfile, os, json, re

apkg_path = '${absPath}'
deck_name = os.path.basename(apkg_path).replace('.apkg', '')

cards = []
with tempfile.TemporaryDirectory() as tmpdir:
    with zipfile.ZipFile(apkg_path, 'r') as z:
        z.extract('collection.anki2', tmpdir)
    db_path = os.path.join(tmpdir, 'collection.anki2')
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()
    cur.execute('SELECT flds FROM notes')
    for row in cur.fetchall():
        parts = row[0].split('\\x1f')
        if len(parts) >= 2:
            cards.append({'q': parts[0], 'a': parts[1]})
    conn.close()

with open('${DECKS_FILE}', 'r') as f:
    all_decks = json.load(f)

all_decks[deck_name] = cards

with open('${DECKS_FILE}', 'w') as f:
    json.dump(all_decks, f, indent=2)

print(f'Successfully imported deck \"{deck_name}\" with {len(cards)} cards.')
"`;
            execSync(script, { stdio: 'inherit' });
        } catch (e) {
            console.error('Failed to import .apkg deck:', e.message);
        }
    });

// 6. Add Single Card
program
    .command('add')
    .description('Add a new card to a deck')
    .requiredOption('-d, --deck <name>', 'Deck name')
    .requiredOption('-q, --question <text>', 'Question text or HTML')
    .requiredOption('-a, --answer <text>', 'Answer text or HTML')
    .action((options) => {
        const decks = getDecks();
        const deckName = options.deck;
        if (!decks[deckName]) {
            decks[deckName] = [];
        }
        decks[deckName].push({ q: options.question, a: options.answer });
        saveDecks(decks);
        console.log(`✅ Added new card to deck "${deckName}". (Total: ${decks[deckName].length} cards)`);
    });

// 7. Delete Deck / Unload
program
    .command('unload <deckName>')
    .description('Unload / delete a flashcard deck')
    .action((deckName) => {
        const decks = getDecks();
        if (!decks[deckName]) {
            console.log(`Deck "${deckName}" does not exist.`);
            return;
        }
        delete decks[deckName];
        saveDecks(decks);
        console.log(`🗑️ Unloaded deck "${deckName}".`);
    });

program.parse(process.argv);
