// Installed inside the V3 option policy. Count outfits, including repeated
// uses of an exact shoe. The item exemption never lifts this category limit.
const sneakerIds = new Set(root.HEWRS_INPUTS.originalCatalogue.shoes
  .filter(shoe => shoe.subcategory === 'Sneakers').map(shoe => shoe.id));

function sneakerBudget(occasion, style, usedIds = []) {
  const limit = occasion === 'work' && (style === 'AUTO' || style === 'HYBRID') ? 4 : null;
  let used = 0;
  function count(id) { if (sneakerIds.has(id)) used++; }
  for (const id of usedIds) count(id);
  return {
    limit, count,
    canUse: id => limit === null || used < limit || !sneakerIds.has(id),
    get used() { return used; }
  };
}

// The old two-open-collar default would leave at most eight Hybrid looks
// in this wardrobe. Keep ties first after two open collars, then draw from
// other eligible Hybrid looks when a tie cannot fill the list.
function hybridOpenCollars(q) {
  return q?.context?.occasion === 'work' && q.executiveStyle === 'HYBRID' &&
    q.context.requiredFormality !== 'tie_required' && q.prefs?.tie?.mode === 'any';
}

function create(q, reserved = []) {
  const base = createItemPolicy(q, reserved);
  const sneakers = sneakerBudget(q?.context?.occasion, q?.executiveStyle, reserved.flat());
  if (sneakers.limit === null) return base;
  need(sneakers.used <= sneakers.limit, 'Too many retained sneaker outfits');
  const lock = prefs(q).shoes;
  // Bound an exact sneaker search before the engine expands the remaining
  // clothing pool. Searching more clothing cannot change the locked shoes.
  const lockedSlots = lock?.mode === 'item' && sneakerIds.has(lock.id)
    ? sneakers.limit - sneakers.used : null;
  const hybrid = q.executiveStyle === 'HYBRID';
  const open = hybridOpenCollars(q);
  const sneakerSlots = lock?.mode === 'item' && !sneakerIds.has(lock.id)
    ? 0 : sneakers.limit - sneakers.used;

  // A tied Hybrid outfit without sneakers needs relaxed tailoring or a
  // lustrous shirt in the registered classifier. Skip impossible rows early.
  // The full classifier and owner checks still decide every candidate.
  const sneakerAvailable = () => sneakerSlots > 0 && sneakers.used < sneakers.limit;
  function possible(e, features) {
    return !hybrid || sneakerAvailable() || e.row[1] === 'NO_TIE' ||
      features.get(e.row[0]).surface === 'lustrous' || features.get(e.group.topwearId).relaxedTailoring;
  }
  function pools(groups, selected, features) {
    if (!hybrid) return groups;
    const rows = sneakerAvailable() ? groups : groups.map(g=>g.filter(e=>possible(e,features)));
    if (!open || selected.filter(o=>!o.items.tie).length < 2) return rows;
    const tied = e => e.row[1] !== 'NO_TIE';
    return [...rows.map(g=>g.filter(tied)), ...rows.map(g=>g.filter(e=>!tied(e)))];
  }
  function upperBound(rows,features) {
    if (lockedSlots !== null) return lockedSlots;
    if (!hybrid || open || q.prefs.tie.mode === 'none') return TARGET;
    const shirts = new Set(), jackets = new Set();
    for (const {row,group} of rows) {
      if (row[1] === 'NO_TIE') continue;
      if (features.get(row[0]).surface === 'lustrous') shirts.add(row[0]);
      if (features.get(group.topwearId).relaxedTailoring) jackets.add(group.topwearId);
    }
    if ((shirts.size && q.prefs.shirt.mode === 'item') ||
        (jackets.size && q.prefs.topwear.mode === 'item')) return TARGET;
    return Math.min(TARGET,sneakerSlots + (shirts.size + jackets.size)*MAX_OTHER);
  }
  function issue(row) {
    return sneakers.canUse(row?.items?.shoes?.id) ? base.issue(row) : 'WORK_SNEAKER_CAP';
  }
  function add(row) {
    need(sneakers.canUse(row?.items?.shoes?.id), 'Option list violates WORK_SNEAKER_CAP');
    base.add(row);
    sneakers.count(row.items.shoes.id);
  }
  return Object.freeze({...base, issue, add, lockedSlots, possible, pools, upperBound,
    // Reject only the shoe here so the matcher can retry this clothing
    // combination with its next eligible loafer or dress shoe.
    canUse: id => sneakers.canUse(id) && base.canUse(id),
    snapshot: () => ({...base.snapshot(), sneaker_max:sneakers.limit, sneaker_options:sneakers.used,
      ...(open ? {no_tie_limit_basis:'work_hybrid_open_collar_fallback'} : {})})
  });
}
