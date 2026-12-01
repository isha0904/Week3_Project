// P3 owned: paints the board picture migrated from my Week 2 game. Display only — it never reads
// anything back into the game. The cell contents come from the pure, tested boardCells().
export function paintBoard(table, cells, width, label) {
  const rows = [];
  for (let i = 0; i < cells.length; i += width) {
    const row = document.createElement('tr');
    for (const cell of cells.slice(i, i + width)) {
      const td = document.createElement('td');
      td.textContent = cell.symbol;
      td.title = `(${cell.x},${cell.y}) ${cell.label}`;
      td.setAttribute('aria-label', td.title);
      td.className = `cell-${cell.kind}${cell.reachable ? ' reachable' : ''}${cell.hinted ? ' hinted' : ''}`;
      row.append(td);
    }
    rows.push(row);
  }
  table.replaceChildren(...rows);
  table.setAttribute('aria-label', label);
}
