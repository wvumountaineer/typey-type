// Intent: the approved plan's part 3, "redirect www to the bare domain with 301".
import { describe, expect, it } from 'vitest';
import worker from '../../redirect/index';

describe('www redirect', () => {
  it.each([
    ['https://www.typey-type.com/', 'https://typey-type.com/'],
    ['http://www.typey-type.com/privacy', 'https://typey-type.com/privacy'],
    ['https://www.typey-type.com/api/leaderboard/all-time?limit=10', 'https://typey-type.com/api/leaderboard/all-time?limit=10'],
  ])('sends %s to %s with a 301', (from, to) => {
    const response = worker.fetch(new Request(from));
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe(to);
  });
});
