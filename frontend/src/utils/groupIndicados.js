// Agrupa indicados repetidos (mesmo nome na mesma categoria) somando os pontos.
// As linhas originais ficam em `rows` para editar/remover/votar cada uma.
export function groupIndicados(rows) {
  const groups = new Map()
  for (const row of rows) {
    const key = `${row.name}|${row.category}`
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        name: row.name,
        category: row.category,
        points: 0,
        image: null,
        voting: false,
        rows: []
      })
    }
    const group = groups.get(key)
    group.points += Number(row.points) || 0
    if (!group.image && row.image) group.image = row.image
    if (row.voting) group.voting = true
    group.rows.push(row)
  }
  return Array.from(groups.values())
}
