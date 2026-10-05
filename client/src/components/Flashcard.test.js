import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Flashcard from './Flashcard';
import { getFlashcards } from '../api';

jest.mock('../api', () => ({ getFlashcards: jest.fn() }));

const words = [
  { main_word: '日', subs: [
    { kanji: '日本', hiragana: 'にほん', english: 'Japan' },
    { kanji: '日曜日', hiragana: 'にちようび', english: 'Sunday' },
  ] },
  { main_word: '月', subs: [{ kanji: '月曜日', hiragana: 'げつようび', english: 'Monday' }] },
  { main_word: '空', subs: [] },
];

let container;
let root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  getFlashcards.mockReset().mockResolvedValue(words);
  jest.spyOn(Math, 'random').mockReturnValue(0.999);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  delete global.IS_REACT_ACT_ENVIRONMENT;
});

const click = async (element) => {
  await act(async () => element.click());
};

test('studies every sub-word individually and hides the answer on navigation', async () => {
  await act(async () => root.render(<Flashcard individual />));
  expect(getFlashcards).toHaveBeenCalledWith(false, 'all');
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('日本');
  expect(container.querySelector('.fc-top').textContent).toBe('1 / 3');
  expect(container.querySelector('.fc-inner').classList.contains('flipped')).toBe(false);

  await click(container.querySelector('.flashcard'));
  expect(container.querySelector('.fc-inner').classList.contains('flipped')).toBe(true);
  expect(container.querySelector('.fc-back .fc-hiragana').textContent).toBe('にほん');
  expect(container.querySelector('.fc-back .fc-english').textContent).toBe('Japan');
  expect(container.querySelector('.fc-back-list')).toBeNull();

  await click(container.querySelector('.nav button:last-child'));
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('日曜日');
  expect(container.querySelector('.fc-inner').classList.contains('flipped')).toBe(false);
  await click(container.querySelector('.nav button:last-child'));
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('月曜日');
  await click(container.querySelector('.nav button:last-child'));
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('日本');
  await click(container.querySelector('.nav button:first-child'));
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('月曜日');
});

test('filters sub-word cards and handles groups with no sub-words', async () => {
  await act(async () => root.render(<Flashcard individual />));
  getFlashcards.mockResolvedValue([{ main_word: '空', subs: [] }]);
  await act(async () => {
    const select = container.querySelector('select');
    select.value = 'today';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(getFlashcards).toHaveBeenLastCalledWith(false, 'today');
  expect(container.querySelector('.flashcard')).toBeNull();
  expect(container.textContent).toContain('No sub-words in words added today.');
});

test('keeps grouped kanji cards displaying their main word and all sub-words', async () => {
  await act(async () => root.render(<Flashcard />));
  expect(getFlashcards).toHaveBeenCalledWith(true, 'all');
  expect(container.querySelector('.fc-front .fc-kanji').textContent).toBe('日');
  expect(container.querySelector('.fc-top').textContent).toBe('1 / 3');
  expect(container.querySelectorAll('.fc-back-list .fc-col-kanji')).toHaveLength(2);
  expect(container.querySelector('.fc-visibility')).not.toBeNull();
});
