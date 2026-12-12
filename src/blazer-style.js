// V3 extension inside the ensemble engine. Keep the historical model's
// score, construction, conflicts and authority checks on every path.
function footwearStyle(shoe) {
  if (shoe?.subcategory === 'Sneakers') return 'sneaker';
  if (shoe?.subcategory === 'Loafers') return 'loafer';
  return 'other';
}
function classifyStyle(top, shirt, tie, compatibility, accessories) {
  const base = classifyBaseStyle(top, shirt, tie, compatibility, accessories);
  if (base.authorityGate !== 'pass' || top.id !== 'B11' || tie ||
      !shirt.pattern?.quiet || shirt.surface === 'lustrous' ||
      accessories?.shoeStyle !== 'loafer' || accessories.controlled !== true ||
      !accessories.evidence?.source_id) return base;
  // The safari jacket supplies the relaxed element. A quiet open collar
  // and loafers keep the rest tailored. The owner footwear gate still
  // checks the physical shoe ID before any outfit can be recommended.
  return {...base, classification:'HYBRID',
    rule:'B11 with an understated open-collar shirt and loafers qualifies as Hybrid.',
    classification_revision:'hewrs.b11.open-collar-loafers.v1'};
}
