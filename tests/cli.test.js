const request = require('supertest');
const execSync = require('child_process').execSync;
const fs = require('fs');
const path = require('path');
const app = require('../app');

describe('AnkiLite CLI & API Integration Tests', () => {
    const cliPath = path.join(__dirname, '../bin/ankilite.js');

    test('CLI --help outputs usage info', () => {
        const output = execSync(`node ${cliPath} --help`).toString();
        expect(output).toContain('ankilite [options] [command]');
        expect(output).toContain('start');
        expect(output).toContain('stop');
        expect(output).toContain('list');
        expect(output).toContain('import');
        expect(output).toContain('add');
        expect(output).toContain('unload');
    });

    test('CLI list command outputs loaded decks', () => {
        const output = execSync(`node ${cliPath} list`).toString();
        expect(output).toContain('Loaded Flashcard Decks');
        expect(output).toContain('System Design');
    });

    test('CLI add command creates a new card', () => {
        const output = execSync(`node ${cliPath} add -d "Custom Test Deck" -q "What is TDD?" -a "Test Driven Development"`).toString();
        expect(output).toContain('Added new card to deck "Custom Test Deck"');

        const listOutput = execSync(`node ${cliPath} list`).toString();
        expect(listOutput).toContain('Custom Test Deck: 1 cards');
    });

    test('CLI unload command deletes deck', () => {
        const output = execSync(`node ${cliPath} unload "Custom Test Deck"`).toString();
        expect(output).toContain('Unloaded deck "Custom Test Deck"');

        const listOutput = execSync(`node ${cliPath} list`).toString();
        expect(listOutput).not.toContain('Custom Test Deck:');
    });
});
