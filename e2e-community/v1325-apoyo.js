import { abrirCasa } from './v190-apoyo';
export async function inicio(page) {
  await abrirCasa(page, {
    init: () => {
      const key = (n) => {
        const d = new Date();
        d.setDate(d.getDate() + n);
        return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      };
      const plan = (start, n, unit = 'pages') => ({ end: key(n), day: key(0), start, unit, days: Array(7).fill(true) });
      localStorage.setItem(
        'bookshelf:v1',
        JSON.stringify({
          version: 6,
          books: [
            { id: 'dos', title: 'Las horas azules', author: 'Vera Ríos', trackBy: 'percent', currentPercent: 36.5, readingPlan: plan(36.5, 13, 'percent') },
            { id: 'uno', title: 'El faro de abril', author: 'Alba Lago', pageCount: 300, currentPage: 130, readingPlan: plan(130, 11) },
            { id: 'tres', title: 'Jardín de invierno', author: 'Clara Sol', pageCount: 256, currentPage: 201, readingPlan: plan(190, 6) },
            { id: 'descanso', title: 'Descanso', pageCount: 300, currentPage: 150, readingPlan: { ...plan(150, 7), restDate: key(0) } },
            { id: 'pausa', title: 'En pausa', pageCount: 100, currentPage: 10, pausedAt: new Date().toISOString(), readingPlan: plan(10, 4) },
          ].map((b) => ({ ...b, status: 'reading', quotes: [] })),
          settings: { onboardingDone: true, currentBookId: 'uno' },
          progress: { readingLog: [] },
        }),
      );
    },
  });
}
