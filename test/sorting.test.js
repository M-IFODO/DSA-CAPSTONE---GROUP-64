import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError } from '../src/domain/errors.js';
import { mergeSort } from '../src/domain/sorting.js';

const codeIs = (code) => (error) =>
  error instanceof DomainError && error.code === code;

describe('mergeSort', () => {
  it('sorts stably and returns a new array without changing the input', () => {
    const input = [
      { key: 2, name: 'last' },
      { key: 1, name: 'first equal' },
      { key: 1, name: 'second equal' },
    ];
    const result = mergeSort(input, (left, right) => left.key - right.key);
    assert.deepEqual(result.map((item) => item.name), [
      'first equal',
      'second equal',
      'last',
    ]);
    assert.deepEqual(input.map((item) => item.name), ['last', 'first equal', 'second equal']);
    assert.notEqual(result, input);
  });

  it('returns new arrays for empty and single-item inputs', () => {
    const empty = [];
    const single = [1];
    assert.notEqual(mergeSort(empty, () => 0), empty);
    assert.notEqual(mergeSort(single, () => 0), single);
  });

  it('rejects invalid arguments with VALIDATION', () => {
    assert.throws(() => mergeSort(null, () => 0), codeIs('VALIDATION'));
    assert.throws(() => mergeSort([], null), codeIs('VALIDATION'));
  });
});
