// rows: [{id,name,party,symbol,votes}] sorted desc by votes
exports.build = (rows, eligible) => {
  const total = rows.reduce((s, r) => s + Number(r.votes), 0);
  let rank = 0, prev = null, i = 0;
  const out = rows.map((r) => {
    i++;
    if (r.votes !== prev) { rank = i; prev = r.votes; }
    return { ...r, votes: Number(r.votes), pct: total ? +((r.votes * 100) / total).toFixed(1) : 0, rank };
  });
  const winners = out.length && out[0].votes > 0 ? out.filter((r) => r.votes === out[0].votes) : [];
  return {
    rows: out, total, eligible,
    turnout: eligible ? +((total * 100) / eligible).toFixed(1) : 0,
    winners, tie: winners.length > 1,
  };
};
