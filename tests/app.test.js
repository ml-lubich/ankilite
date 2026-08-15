const request = require('supertest');
const app = require('../app');

describe('AnkiLite Web Application Server Tests', () => {
    test('GET / should serve index.html with 200 OK', async () => {
        const response = await request(app).get('/');
        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toMatch(/html/);
        expect(response.text).toContain('AnkiLite');
        expect(response.text).toContain('Misha Lubich');
    });

    test('GET /decks.json should return parsed flashcard decks with 200 OK', async () => {
        const response = await request(app).get('/decks.json');
        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toMatch(/json/);
        
        const decks = JSON.parse(response.text);
        expect(decks).toHaveProperty('System Design');
        expect(Array.isArray(decks['System Design'])).toBe(true);
        expect(decks['System Design'].length).toBeGreaterThan(0);
        expect(decks['System Design'][0]).toHaveProperty('q');
        expect(decks['System Design'][0]).toHaveProperty('a');
    });

    test('GET /images/bgLMI2u.png should return static image file', async () => {
        const response = await request(app).get('/images/bgLMI2u.png');
        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toMatch(/image/);
    });
});
