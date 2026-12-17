// Calendário do desafio diário: um mês por vez, marcando os dias em que o
// jogador completou (ou só tentou) o desafio.

import { monthGrid } from '../logic/daily.js';
import { formatDuration } from '../logic/rankings.js';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const WEEKDAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param elements { title, grid, prev, next }
 * @returns { render(history, today) } — desenha o mês que está aberto
 */
export function createCalendar({ title, grid, prev, next }) {
  let year;
  let month; // 0 a 11
  let history = {};
  let today = '';

  function draw() {
    title.textContent = `${MONTHS[month]} de ${year}`;
    const [todayYear, todayMonth] = today.split('-').map(Number);
    // Não dá para ir para meses futuros: lá ainda não há desafios.
    next.disabled = year === todayYear && month + 1 === todayMonth;

    const header = WEEKDAYS.map(
      (letter, i) => `<span class="calendar-weekday" role="columnheader" aria-label="${WEEKDAY_NAMES[i]}">${letter}</span>`,
    ).join('');

    const days = monthGrid(year, month)
      .flat()
      .map((day) => {
        if (day === null) return '<span class="calendar-day" aria-hidden="true"></span>';
        const key = `${year}-${pad(month + 1)}-${pad(day)}`;
        const entry = history[key];
        const classes = ['calendar-day', 'calendar-date'];
        let label = `${day} de ${MONTHS[month].toLowerCase()}`;
        if (entry?.completed) {
          classes.push('day-done');
          label += `: completou a meta ${entry.target}`;
          if (entry.timeMs !== undefined) label += ` em ${formatDuration(entry.timeMs)}`;
          label += `, ${entry.score} pontos`;
        } else if (entry) {
          classes.push('day-tried');
          label += `: tentou a meta ${entry.target}, ${entry.score} pontos`;
        }
        if (key === today) {
          classes.push('day-today');
          label += ' (hoje)';
        }
        return `<span class="${classes.join(' ')}" role="gridcell" aria-label="${label}" title="${label}">${day}</span>`;
      })
      .join('');

    grid.innerHTML = header + days; // só números e textos fixos daqui
  }

  function shift(delta) {
    const date = new Date(year, month + delta, 1);
    year = date.getFullYear();
    month = date.getMonth();
    draw();
  }

  prev.addEventListener('click', () => shift(-1));
  next.addEventListener('click', () => shift(1));

  return {
    /** Volta para o mês de hoje e desenha. */
    render(newHistory, todayKey) {
      history = newHistory;
      today = todayKey;
      [year, month] = todayKey.split('-').map(Number);
      month -= 1;
      draw();
    },
  };
}
