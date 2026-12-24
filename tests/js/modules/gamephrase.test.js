import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GamePhrase } from '../../../assets/js/modules/gamephrase.js';

describe('GamePhrase', () => {
    let container;

    beforeEach(() => {
        container = document.createElement('div');
        container.id = 'phraseDisplay';
        document.body.appendChild(container);
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('creates a display for each character and preserves the phrase', () => {
        const gamePhrase = new GamePhrase('Hi!', 'phraseDisplay');

        expect(gamePhrase.getPhrase()).toBe('Hi!');
        expect(gamePhrase.letterDisplays.map(display => display.getLetter()))
            .toEqual(['H', 'I', '!']);
        expect(container.querySelectorAll('.letter-display')).toHaveLength(3);
        expect(container.querySelector('.phrase-word').children).toHaveLength(3);
        expect(gamePhrase.letterDisplays[0].isRevealed()).toBe(false);
        expect(gamePhrase.letterDisplays[2].isRevealed()).toBe(true);
    });

    it('accepts and reveals commas in phrases', () => {
        const gamePhrase = new GamePhrase('Hello, world!', 'phraseDisplay');

        expect(gamePhrase.getPhrase()).toBe('Hello, world!');
        expect(gamePhrase.letterDisplays[5].getLetter()).toBe(',');
        expect(gamePhrase.letterDisplays[5].isRevealed()).toBe(true);
    });

    it('accepts guessable digits and automatically reveals supported punctuation', () => {
        const gamePhrase = new GamePhrase('42 (Life); 9:!', 'phraseDisplay');

        expect(gamePhrase.letterDisplays[0].getLetter()).toBe('4');
        expect(gamePhrase.letterDisplays[0].isRevealed()).toBe(false);
        expect(gamePhrase.letterDisplays[3].getLetter()).toBe('(');
        expect(gamePhrase.letterDisplays[3].isRevealed()).toBe(true);
        expect(gamePhrase.letterDisplays[9].getLetter()).toBe(';');
        expect(gamePhrase.letterDisplays[9].isRevealed()).toBe(true);
        expect(gamePhrase.letterDisplays[12].getLetter()).toBe(':');
        expect(gamePhrase.letterDisplays[12].isRevealed()).toBe(true);
        expect(gamePhrase.guessPhrase('42 (life); 9:!')).toBe(true);

        expect(gamePhrase.findLetter('9')).toBe(true);
        expect(gamePhrase.letterDisplays[10].isRevealed()).toBe(true);
    });

    it('accepts and automatically reveals double quotes in phrases', () => {
        const gamePhrase = new GamePhrase('There\'s no "I" in "Team"', 'phraseDisplay');
        const quoteDisplays = gamePhrase.letterDisplays.filter(display => display.getLetter() === '"');

        expect(quoteDisplays).toHaveLength(4);
        expect(quoteDisplays.every(display => display.isRevealed())).toBe(true);
        expect(gamePhrase.guessPhrase('There\'s no "I" in "Team"')).toBe(true);
    });

    it('renders each word as a single group and keeps spaces between groups', () => {
        const gamePhrase = new GamePhrase('Hello world!', 'phraseDisplay');
        const renderedPhrase = document.createElement('div');

        gamePhrase.renderPhrase(renderedPhrase);

        expect(renderedPhrase.children).toHaveLength(3);
        const [firstWord, space, secondWord] = renderedPhrase.children;
        expect(firstWord.classList.contains('phrase-word')).toBe(true);
        expect([...firstWord.children]).toEqual(
            gamePhrase.letterDisplays.slice(0, 5).map(display => display.element)
        );
        expect(space.classList.contains('letter-display--space')).toBe(true);
        expect(secondWord.classList.contains('phrase-word')).toBe(true);
        expect([...secondWord.children]).toEqual(
            gamePhrase.letterDisplays.slice(6).map(display => display.element)
        );
    });

    it('allows hyphenated phrases to wrap after each hyphen', () => {
        const gamePhrase = new GamePhrase('stick-in-the-mud', 'phraseDisplay');
        const phraseWords = [...container.querySelectorAll('.phrase-word')];

        expect(gamePhrase.getPhrase()).toBe('stick-in-the-mud');
        expect(phraseWords).toHaveLength(4);
        expect(phraseWords.map(word => [...word.children]
            .map(letter => letter.querySelector('.flip-card-back').textContent)
            .join(''))).toEqual(['STICK-', 'IN-', 'THE-', 'MUD']);
        expect([...phraseWords[0].children]).toEqual(
            gamePhrase.letterDisplays.slice(0, 6).map(display => display.element)
        );
    });

    it.each(['', '.hello', 'hello. world'])('rejects an invalid phrase: %s', phrase => {
        expect(() => new GamePhrase(phrase, 'phraseDisplay')).toThrow(TypeError);
    });

    it('accepts a phrase containing only digits', () => {
        const gamePhrase = new GamePhrase('123', 'phraseDisplay');

        expect(gamePhrase.letterDisplays.every(display => !display.isRevealed())).toBe(true);
        expect(gamePhrase.findLetter('2')).toBe(true);
        expect(gamePhrase.letterDisplays[1].isRevealed()).toBe(true);
    });

    it('reveals every matching letter and reports completion', () => {
        const gamePhrase = new GamePhrase('aa!', 'phraseDisplay');

        expect(gamePhrase.findLetter('z')).toBe(false);
        expect(gamePhrase.isComplete()).toBe(false);
        expect(gamePhrase.findLetter('A')).toBe(true);
        expect(gamePhrase.letterDisplays.slice(0, 2).every(display => display.isRevealed()))
            .toBe(true);
        expect(gamePhrase.isComplete()).toBe(true);
    });

    it('rejects guesses that are not a single letter or digit', () => {
        const gamePhrase = new GamePhrase('hello', 'phraseDisplay');

        expect(() => gamePhrase.findLetter('ab')).toThrow(TypeError);
        expect(() => gamePhrase.findLetter('!')).toThrow(TypeError);
    });

    it('compares valid full-phrase guesses without regard to case', () => {
        const gamePhrase = new GamePhrase('Hello world!', 'phraseDisplay');

        expect(gamePhrase.guessPhrase('hELLo WORLD!')).toBe(true);
        expect(gamePhrase.guessPhrase('hello there!')).toBe(false);
        expect(gamePhrase.guessPhrase('hello; world!')).toBe(false);
        expect(() => gamePhrase.guessPhrase('hello. world!')).toThrow(TypeError);
        expect(new GamePhrase('hello, world!', 'phraseDisplay').guessPhrase('HELLO, WORLD!'))
            .toBe(true);
    });

    it('replaces the phrase after its leave animation and enters after the delay', () => {
        vi.useFakeTimers();
        const gamePhrase = new GamePhrase('old phrase', 'phraseDisplay');
        const oldElements = [...container.children];

        gamePhrase.reset('new phrase');

        expect(container.classList.contains('is-leaving')).toBe(true);
        const animationEnd = new Event('animationend');
        Object.defineProperty(animationEnd, 'animationName', { value: 'leave' });
        container.dispatchEvent(animationEnd);

        expect(oldElements.every(element => !element.isConnected)).toBe(true);
        expect(gamePhrase.getPhrase()).toBe('new phrase');
        expect(container.querySelectorAll('.letter-display')).toHaveLength('new phrase'.length);
        expect(container.querySelectorAll('.phrase-word')).toHaveLength(2);
        expect(container.classList.contains('is-entering')).toBe(false);

        vi.advanceTimersByTime(1000);

        expect(container.classList.contains('is-leaving')).toBe(false);
        expect(container.classList.contains('is-entering')).toBe(true);
    });
});
