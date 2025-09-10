function two(n) { return n.toString().padStart(2, '0'); }

function formatDate(isoString) {
  const d = new Date(isoString);
  const HH = two(d.getHours());
  const mm = two(d.getMinutes());
  const dd = two(d.getDate());
  const MM = two(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  return `${HH}:${mm} ${dd}.${MM}.${yyyy}`;
}

module.exports = { formatDate };