import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Queue } from '../src/domain/waitlistQueue.js';

describe('Queue', () => {
  it('handles empty queue operations', () => {
    const queue = new Queue();
    assert.equal(queue.size, 0);
    assert.equal(queue.peek(), undefined);
    assert.equal(queue.dequeue(), undefined);
    assert.deepEqual(queue.toArray(), []);
  });

  it('preserves FIFO order and updates size through empty and refill states', () => {
    const queue = new Queue();
    assert.equal(queue.enqueue('Ada'), 1);
    queue.enqueue('Bayo');
    assert.equal(queue.peek(), 'Ada');
    assert.equal(queue.dequeue(), 'Ada');
    assert.equal(queue.size, 1);
    assert.deepEqual(queue.toArray(), ['Bayo']);
    assert.equal(queue.dequeue(), 'Bayo');
    assert.equal(queue.size, 0);
    queue.enqueue('Chidi');
    assert.equal(queue.dequeue(), 'Chidi');
    assert.equal(queue.peek(), undefined);
  });
});
