// V3 extension inside the ensemble engine. Keep the historical model's
// score, construction, conflicts and authority checks on every path.
function footwearStyle(shoe) {
  if (shoe?.subcategory === 'Sneakers') return 'sneaker';
  if (shoe?.subcategory === 'Loafers') return 'loafer';
  if (shoe?.subcategory === 'Dress Shoes') return 'dress';
  return 'other';
}
function classifyStyle(top, shirt, tie, compatibility, accessories) {
  const base = classifyBaseStyle(top, shirt, tie, compatibility, accessories);
  // An explicit Work → Classic → No Tie request treats the open collar
  // as part of the dress code. Every other Classic test still applies.
  const q = accessories?.styleRequest;
  if (q?.executiveStyle === 'CLASSIC' && q.context?.occasion === 'work' &&
      q.context.requiredFormality !== 'tie_required' && q.prefs?.tie?.mode === 'none' &&
      !tie && base.authorityGate === 'pass' && base.classic_foundation === true &&
      base.modern_intervention_count === 1 && base.modern_interventions[0].id === 'open_collar' &&
      ['dress','loafer'].includes(accessories.shoeStyle) &&
      accessories.controlled === true && accessories.evidence?.source_id) {
    return {...base, classification:'CLASSIC', modern_interventions:[], modern_intervention_count:0,
      rule:'An open collar with classic tailoring and dress shoes or loafers qualifies for Classic Work when No Tie is selected.',
      classification_revision:'hewrs.work.classic-open-collar.v1'};
  }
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
