// The call opens a little early and stays open when an interview runs over.
const OPENS_BEFORE = 15 * 60000;
const CLOSES_AFTER = 60 * 60000;

const toInterview = (row) => ({
  kind: row.kind,
  startsAt: row.starts_at,
  minutes: row.minutes,
  address: row.address,
  note: row.note,
  opensAt: new Date(row.starts_at.getTime() - OPENS_BEFORE),
  closesAt: new Date(row.starts_at.getTime() + row.minutes * 60000 + CLOSES_AFTER),
});

module.exports = { toInterview };
