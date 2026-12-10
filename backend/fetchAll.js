// fetchAll.js
// Supabase returns at most 1000 rows per request. This reads a table page by page, so reports and
// the dashboard stay correct when an event has more than 1000 tickets or bookings.
// Usage: const { data, error } = await fetchAll(() => supabase.from('tickets').select('id, status').order('id'));

async function fetchAll(buildQuery, pageSize = 1000) {
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await buildQuery().range(from, from + pageSize - 1);
    if (error) return { data: null, error };
    rows.push(...(data || []));
    if (!data || data.length < pageSize) break;
  }
  return { data: rows, error: null };
}

module.exports = { fetchAll };
