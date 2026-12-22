import { burndownOf } from './project-insights.service';

describe('burndownOf', () => {
  it('subtracts same-day completions, skips unestimated work, and leaves future days blank', () => {
    expect(
      burndownOf(
        { startDate: new Date('2026-12-20'), endDate: new Date('2026-12-22'), closedAt: null },
        [
          { points: 2, completedAt: new Date('2026-12-20T23:59:59Z') },
          { points: 4, completedAt: null },
          { points: null, completedAt: null },
        ],
        new Date('2026-12-21T12:00:00Z'),
      ),
    ).toEqual([
      { date: '2026-12-20', remaining: 4, ideal: 6 },
      { date: '2026-12-21', remaining: 4, ideal: 3 },
      { date: '2026-12-22', remaining: null, ideal: 0 },
    ]);
  });
});
