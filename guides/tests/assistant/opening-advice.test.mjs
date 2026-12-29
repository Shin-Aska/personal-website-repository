// Synthetic unit vectors exercise routing and evidence checks, not model accuracy.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { allRecords } from './load-records.mjs';
import { buildKnowledge } from '../../js/assistant/knowledge.js';
import { createAssistant } from '../../js/assistant/engine.js';
import { createConversationAssistant } from '../../js/assistant/dialogue.js';

const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url)));
const sources = { ...allRecords, starcraft: read('./evidence/conversation-starcraft-source-records.json') };
function make(gameId, encode = async () => [1, 0]) {
    const knowledge = buildKnowledge(gameId, sources[gameId], read(`../../data/assistant/knowledge/${gameId}.json`));
    const assistant = createAssistant({ gameId, records: knowledge.sourceRecords, fallback: null });
    return createConversationAssistant({ assistant, gameId, knowledge, records: knowledge.records, encode });
}

for (const [game, pattern] of Object.entries({
    ultima5: /heal Shamino/, ultima6: /Meet Ariana/, ultima7: /stables/, albion: /Talk to Joe/,
    alqadim: /Master Sinbar/, starcraft: /Register an account at SCHNAIL/
})) test(`opening advice cites an early ${game} step`, async () => {
    const chat = make(game);
    for (const prompt of ['Where do I start?', "I'm new here, what should I do first?",
        "I'm a first-time player. Where should I begin?", 'I just installed the game. What should I do first?',
        "I'm new—what should I do first?", 'Where do I even start?', 'I’m totally new. Where do I start?',
        'How do I get started from scratch?', 'I’ve never played this before. What should I do first?',
        'I’m new; where do I start?', 'What should a newbie do first?',
        'What are some good first steps?', 'Where would you begin on a first playthrough?']) {
        const reply = await chat.answerAsync(prompt);
        assert.equal(reply.routeOrigin, 'opening-advice', reply.text);
        assert.match(reply.text, pattern);
        assert.doesNotMatch(reply.text, /1042|key\b|permission/i);
        assert.ok(reply.recordIds[0].startsWith(game + ':knowledge:'));
        assert.ok(reply.sources[0].locator);
        assert.deepEqual(reply.stateChanges, []);
    }
});

test('a high similarity cannot override specific requests or an unrelated selection', async () => {
    const chat = make('ultima5');
    for (const prompt of ['Where is Yew?', 'Where is Castle Britannia?', 'Where do I start the Shrine of Honesty quest?',
        'Where do I start without Shamino?', 'How do I start without Shamino?', 'What do I do next?', 'How do I start it?',
        'I’m new; where do I start in Yew?', 'How do I start from scratch without Shamino?',
        'I’ve never played this before. Where is Castle Britannia?', 'How do I start a bakery?']) {
        chat.resetTopic();
        assert.notEqual((await chat.answerAsync(prompt)).routeOrigin, 'opening-advice');
    }
    const campaign = await make('starcraft').answerAsync('How do I start the StarCraft campaign?');
    assert.notEqual(campaign.routeOrigin, 'opening-advice');
    const selected = await make('ultima7').answerAsync('Where do I start?', {entityIds:['ultima7:quest:infiltrating-the-fellowship']});
    assert.notEqual(selected.routeOrigin, 'opening-advice');
});

test('an unavailable or dissimilar encoder leaves normal routing intact', async () => {
    for (const encode of [async () => { throw Error('offline'); }, async text => text === 'Where do I start?' ? [0, 1] : [1, 0]]) {
        const reply = await make('ultima5', encode).answerAsync('Where do I start?');
        assert.notEqual(reply.routeOrigin, 'opening-advice');
    }
});

test('a sourced quest answer keeps its topic until New topic', async () => {
    const chat = make('ultima5');
    const quest = await chat.answerAsync('How do I get the Honesty mantra?');
    assert.match(quest.text, /Malifora/);
    assert.ok(quest.sources[0].locator.includes('shrine-honesty'));
    assert.notEqual((await chat.answerAsync('Where do I start?')).routeOrigin, 'opening-advice');
    chat.resetTopic();
    assert.equal((await chat.answerAsync('Where do I start?')).routeOrigin, 'opening-advice');
});

test('resetting while the encoder is pending discards the answer', async () => {
    const chat = make('ultima5', () => new Promise(() => {}));
    const pending = chat.answerAsync('Where do I start?');
    chat.resetTopic();
    assert.equal((await pending).decision, 'stale');
    assert.deepEqual(chat.getHistory(), []);
});

test('New Game asks about the menu before offering a cited opening', async () => {
    const chat = make('ultima5');
    for (const prompt of ['How do I start a new game?', 'Where can I begin a new game?', 'I’m new. How do I start a new game?']) {
        chat.resetTopic();
        const clarify = await chat.answerAsync(prompt);
        assert.equal(clarify.decision, 'clarify');
        assert.match(clarify.text, /New Game menu.*first steps/);
        assert.deepEqual(clarify.sources, []);
        const answer = await chat.answerAsync('First steps');
        assert.equal(answer.routeOrigin, 'opening-advice');
        assert.match(answer.text, /heal Shamino/);
        assert.ok(answer.sources[0].locator);
    }
    await chat.answerAsync('Start a new game');
    const menu = await chat.answerAsync('The menu');
    assert.equal(menu.decision, 'decline');
    assert.match(menu.text, /verified New Game menu instructions/);
    assert.equal((await chat.answerAsync('Where do I start?')).routeOrigin, 'opening-advice');
    assert.equal((await chat.answerAsync('I just started a new game. What should I do first?')).routeOrigin, 'opening-advice');
});

test('New Game clarification neither overrides constraints nor survives topic reset', async () => {
    const chat = make('ultima5');
    await chat.answerAsync('How do I start a new game?');
    assert.notEqual((await chat.answerAsync('How do I start a new game without Shamino?')).routeOrigin, 'opening-advice');
    chat.resetTopic();
    await chat.answerAsync('How do I start a new game?');
    chat.resetTopic();
    assert.notEqual((await chat.answerAsync('menu')).routeOrigin, 'opening-clarification');
    const campaign = await make('starcraft').answerAsync('How do I start a new game in the Terran campaign?');
    assert.doesNotMatch(campaign.routeOrigin, /^opening-/);
});

test('the Ultima VI Seer asks for the missing virtue and grounds the next reply in its own shrine', async () => {
    const chat = make('ultima6');
    const contextId = 'quest:act-i-liberating-the-shrines:compassion-britain';
    const ask = text => chat.answerAsync(text, { contextId, entityIds: ['ultima6:' + contextId] });
    for (const [virtue, source] of Object.entries({
        Compassion: 'ariana-rune', Honesty: 'beyvin-flowers', Valor: 'sherry-rune', Justice: 'justice-rune',
        Sacrifice: 'selganor-rune', Honor: 'honor-pedestal', Spirituality: 'spirituality-rune', Humility: 'humility-rune'
    })) {
        chat.resetTopic();
        const question = await ask('I need the rune. Which one?');
        assert.equal(question.decision, 'clarify');
        assert.match(question.text, /Which virtue/);
        assert.deepEqual(question.recordIds, []);
        const answer = await ask(virtue);
        assert.equal(answer.decision, 'answer', answer.text);
        assert.ok(answer.recordIds.includes('ultima6:knowledge:' + source), answer.text);
        assert.ok(answer.sources[0].locator);
        assert.deepEqual(answer.stateChanges, []);
        assert.equal(chat.getHistory(contextId).at(-2).text, virtue);
    }
    chat.resetTopic();
    assert.equal((await ask('Where is the rune?')).decision, 'clarify');
    assert.match((await ask('Where is Ariana?')).text, /Conservatory/);
    chat.resetTopic();
    assert.match((await ask('Where is the Rune of Honor?')).text, /pedestal/);
});
