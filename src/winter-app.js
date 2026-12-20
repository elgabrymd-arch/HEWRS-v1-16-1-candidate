/* Knitwear is an additional, explicit no-tie choice within the primary V3 app.
   Never create a fictitious dress shirt to satisfy the historical storage schema. */
(function (root) {
  'use strict';
  const app = root.HEWRSApp, match = root.HEWRSWinterMatching, visuals = root.HEWRSWinterRenderer;
  if (!root.HEWRS_READY || !app || !match || !visuals) return;
  const $ = id => document.getElementById(id);
  const node = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  function button(id, text, action, cls = '') {
    const b = node('button', cls, text);
    b.type = 'button';
    if (id) b.id = 'winter-' + id;
    b.onclick = async () => {
      try { await action(); } catch (e) { complain(e); }
    };
    return b;
  }
  function picture(src) {
    const img = node('img');
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    img.onerror = () => { img.hidden = true; };
    return img;
  }
  const labels = {AUTO:'Automatic', CLASSIC:'Classic', HYBRID:'Hybrid', MODERN:'Modern'};
  const places = root.HEWRSStyleOccasions.labels;
  const latest = new Set(match.items.slice(11).map(x=>x.id));
  const collectionDetails = {SW003:'folded neck', SW009:'check patch', SW010:'raised monogram'};
  let recentOnly = false, openedHash = '';
  const sweaterLink = () => ['#sweaters','#sweaters-new'].includes(location.hash);
  const summary = s => [s.sweaterId, s.suitId || s.blazerId, s.shirtId, s.pantId, s.shoeId].filter(Boolean).join(' · ');
  function thumb(id) {
    const t = visuals.layers[id].thumbnail;
    return t.url+'?v='+t.sha256.slice(0,16);
  }
  const ID = 'hewrs:winter:v1:' + root.HEWRS_INPUT_SHA256;
  const schema = 'hewrs.winter.local.v1';
  // Only write after an explicit save, wear confirmation, hide or restore.
  function read() {
    const raw = localStorage.getItem(ID);
    const d = raw === null ? {schema, favorites:[], hidden:[], wear:[]} : JSON.parse(raw);
    const row = s => s && s.key === match.key(s) && match.get(s.sweaterId) &&
      s.state === 'NO_TIE' && s.shoeId && match.completeBase(s) && places[s.occasion] && labels[s.style];
    if (!d || d.schema !== schema || ![d.favorites,d.hidden,d.wear].every(Array.isArray) ||
        !d.favorites.every(row) || !d.hidden.every(row) || !d.wear.every(h => h?.confirmed === true &&
          root.HEWRSLocalState.date(h.localDate) && row(h.selection))) {
      throw Error('Cannot verify sweater history. Saved records have been left in place.');
    }
    return {d, raw};
  }
  async function change(fn) {
    if (!navigator.locks?.request) throw Error('This browser cannot safely update sweater records across tabs.');
    const before = read().raw;
    await navigator.locks.request(ID, () => {
      const {raw,d} = read();
      if (before !== raw) throw Error('Sweater history changed in another tab. Reopen it before saving.');
      fn(d);
      const text = JSON.stringify(d);
      if (localStorage.getItem(ID) !== raw) throw Error('History changed. No update was made.');
      localStorage.setItem(ID, text);
      if (localStorage.getItem(ID) !== text) throw Error('Could not verify the saved change.');
    });
    if (dialog.open) app.refreshBlazerRecords?.();
  }

  const dialog = node('dialog', 'hewrs-ui');
  dialog.id = 'winter-dialog';
  dialog.setAttribute('aria-labelledby', 'winter-title');
  const header = node('header'), heading = node('h1'), content = node('section'), status = node('p','wn-status');
  const back = button('back','‹ Sweaters', grid), close = button('close','Close', () => dialog.close());
  heading.id = 'winter-title';
  header.append(back,heading,close);
  status.id = 'winter-status';
  status.setAttribute('role','status');
  status.hidden = true;
  const generationBar = node('footer','wn-generation');
  dialog.append(header,status,content,generationBar);
  document.body.append(dialog);
  let query, selected, choices, index, renderer, canvas, epoch = 0, current, view, locks = [];
  let confirmBox, result, list, previous, next, count, cause, review, actions, filters, savedOnly;
  function announce(text = '', error = false) {
    status.hidden = !text;
    status.textContent = text;
    status.dataset.error = String(error);
  }
  function complain(e) { announce(e.message || String(e), true); }
  function clear() {
    epoch++;
    renderer?.cancel();
    current = null;
    if (canvas) {
      delete canvas.dataset.sweaterId;
      canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    }
    if (result) result.hidden = true;
    if (confirmBox) confirmBox.hidden = true;
    if (actions) actions.hidden = true;
  }
  function page(kind, label) {
    clear();
    view = kind;
    announce();
    if (canvas) { canvas.width = 1; canvas.height = 1; }
    canvas = renderer = null;
    generationBar.replaceChildren();
    content.replaceChildren();
    content.scrollTop = 0;
    heading.textContent = label;
    back.hidden = kind === 'grid';
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    page('closed','');
    choices = [];
    // A queued close event must not discard a newer link before hashchange runs.
    if (sweaterLink() && openedHash === location.hash) history.replaceState(null,'',location.pathname+location.search);
  });

  const workRules = 'No shirt · No tie · No sneakers';
  const workShoes = ['Dress Shoes','Loafers'];
  let previousFilters;
  function workLooks() {
    // This preset is temporary. Keep compatible layers and shoes from
    // the current picker, including changes made since opening Home.
    previousFilters = {query,locks};
    query = {...query,occasion:'work',workSweaters:true,shirtId:null};
    delete query.shirtFamily;
    if (query.shoeId && !match.options.shoes.some(s => s.id === query.shoeId &&
        workShoes.includes(s.subcategory))) delete query.shoeId;
    if (!workShoes.includes(query.shoeType)) delete query.shoeType;
    locks = locks.filter(role => !['tie','shirt','watch'].includes(role.kind));
    return looks();
  }
  function start(history = false, recent = false, pair = null, workSweaters = false) {
    openedHash = location.hash;
    recentOnly = recent;
    const {context:ctx, preferences:p} = app.state();
    query = {occasion:ctx.occasion, style:ctx.style, requiredFormality:ctx.formality, localDate:ctx.localDate};
    locks = [];
    for (const [cat,key] of [['shoes','shoeId'],['bottoms','pantId'],['shirt','shirtId']]) {
      if (p[cat].mode === 'item') query[key] = p[cat].id;
    }
    if (p.bottoms.mode === 'family') query.pantType = 'jeans';
    if (p.topwear.mode === 'item') {
      const top = app.ui.selectedTop(p);
      if (top?.kind === 'blazer') query.blazerId = top.sourceId;
      else if (top?.kind === 'shirt-only') query.blazerId = null;
      else if (top?.kind === 'suit') {
        query.suitId = top.sourceId;
        // Home retains a dormant separate-trouser preference while a suit is selected.
        delete query.pantId;
      } else locks.push({kind:'jacket',label:'an unavailable jacket'});
    }
    if (p.shirt.mode === 'family') {
      if (app.ui.filter('shirt',{color:p.shirt.id}).some(r => r.id === 'DS001')) {
        query.shirtId = 'DS001';
        query.shirtFamily = p.shirt.id;
      }
      else locks.push({kind:'shirt',label:'a ' + p.shirt.id + ' shirt'});
    }
    if (['item','family'].includes(p.tie.mode)) locks.push({kind:'tie',label:'a tie'});
    if (p.watch.mode === 'item') locks.push({kind:'watch',label:'a watch'});
    if (!dialog.open) dialog.showModal();
    if (pair) {
      // This Wardrobe selection is local to the dialog. Keep compatible
      // Home selections and wait for a tap before skipping any conflicts.
      query.pantId = pair.id;
      if (query.suitId) {
        locks.push({kind:'jacket',label:'a full suit ('+query.suitId+')'});
        delete query.suitId;
      }
      const request = {occasion:query.occasion, style:query.style, pantId:pair.id, limit:1};
      for (const [key,role] of [['blazerId','jacket'],['shirtId','shirt'],['shoeId','footwear']]) {
        if (!(key in query)) continue;
        const value = query[key];
        if (match.generate({...request,[key]:value}).length) request[key] = value;
        else {
          locks.push({kind:role,label:role+' ('+value+')'});
          delete query[key];
          if (key === 'shirtId') delete query.shirtFamily;
        }
      }
      return looks().catch(complain);
    }
    if (workSweaters) return workLooks();
    if (history) records(); else grid();
  }

  async function openJeans(id) {
    const pair = match.options.pants.find(p => p.jeans && p.id === id);
    if (!pair) throw new RangeError('Choose a registered pair from Jeans.');
    return start(false,false,pair);
  }

  function grid() {
    page('grid', 'Sweaters');
    const context = node('div','wn-line');
    context.append(node('span','fx-kicker',places[query.occasion]+'  ·  '+labels[query.style]+'  ·  No tie'),
      button('saved', 'My looks', records, 'wn-text'));
    const catalogue = node('div','wn-grid');
    const tabs = node('div','wn-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Sweater collection');
    for (const [id,label,newer] of [['catalogue','All '+match.items.length,false],['latest','Latest 12',true]]) {
      const tab = button(id,label,() => {
        if (recentOnly === newer) return;
        recentOnly = newer;
        if (sweaterLink()) {
          history.replaceState(null,'',newer ? '#sweaters-new' : '#sweaters');
          openedHash = location.hash;
        }
        grid();
        $('winter-'+id).focus({preventScroll:true});
      });
      tab.setAttribute('aria-pressed',String(recentOnly === newer));
      tabs.append(tab);
    }
    for (const item of match.items) {
      if (recentOnly && !latest.has(item.id)) continue;
      const b = button(null, '', () => looks(item.id));
      b.dataset.sweaterId = item.id;
      b.dataset.recordId = item.id;
      const pic = node('div','wn-photo');
      pic.append(picture(thumb(item.id)), node('small','',item.id));
      const caption = node('div','wn-caption');
      const shortName = item.brand || (item.id === 'SW003' ? 'Camel turtleneck' : item.neckline);
      const color = item.id === 'SW003' ? 'Caramel' : item.color.split(' / ')[0];
      const detail = collectionDetails[item.id] || item.neckline.toLowerCase();
      caption.append(node('strong','',shortName), node('span','',color+' · '+detail));
      b.append(pic,caption,node('span','wn-generate-label','Generate Outfits'));
      catalogue.append(b);
    }
    content.append(context, tabs);
    if (query.occasion === 'work') {
      if (query.workSweaters) {
        const row = node('div','wn-line wn-work');
        row.append(node('span','',workRules),button('exit-work','Turn off',() => {
          ({query,locks} = previousFilters);
          grid();
        },'wn-text'));
        content.append(row);
      } else {
        content.append(entry('work-grid','Work sweaters',workRules,workLooks));
      }
    }
    if (locks.length || (!query.workSweaters && 'shirtId' in query) ||
        ['suitId','blazerId','jacketType','pantId','pantType','shoeId','shoeType'].some(k => k in query)) {
      const row = node('div','wn-line');
      row.append(node('span','wn-note','Garment filters are active.'),button('clear-grid','Clear filters', () => {
        clearLocks();
        grid();
      },'wn-text'));
      content.append(row);
    }
    const style = button('all','', () => looks(), 'wn-full');
    const group = node('div','wn-stack');
    for (const id of (recentOnly ? ['SW017','SW018','SW019'] : ['SW001','SW003','SW008'])) {
      group.append(picture(thumb(id)));
    }
    const action = node('span','','Generate Outfits');
    const max = recentOnly ? Math.min(root.HEWRSOptionSetPolicy.target, latest.size * root.HEWRSOptionSetPolicy.itemLimit('SW012')) : root.HEWRSOptionSetPolicy.target;
    action.append(node('small','',(recentOnly ? 'Latest 12' : 'All '+match.items.length)+' · Up to '+max+' outfits'));
    style.append(group,action,node('span','wn-go','›'));
    content.append(style,catalogue);
  }

  function field(name, label, rows, value, optional = null) {
    const wrap = node('label','',label), sel = node('select');
    sel.id = 'winter-' + name;
    if (Array.isArray(rows)) {
      sel.add(new Option('Automatic',''));
      if (optional) sel.add(new Option(optional,'none'));
      for (const r of rows) sel.add(new Option(r.groupLabel || r.id+' · '+r.name, r.id));
      if (value && !rows.some(r => r.id === value)) sel.add(new Option(value+' · unavailable', value));
    } else {
      for (const [id, text] of Object.entries(rows)) sel.add(new Option(text,id));
    }
    sel.value = value === null ? 'none' : value || '';
    wrap.append(sel);
    return wrap;
  }
  function clearLocks() {
    for (const k of ['blazerId','suitId','jacketType','shirtId','shirtFamily','pantId','pantType','shoeId','shoeType']) delete query[k];
    if (query.workSweaters) query.shirtId = null;
    locks = [];
  }
  function controls() {
    const o = match.options, form = node('details','wn-info');
    form.id = 'winter-filters';
    const fields = node('div','wn-fields');
    const standAlone = selected && !match.get(selected).canLayerBlazer;
    const suitRequired = query.requiredFormality === 'suit_required';
    const jackets = match.jacketOptions(selected).filter(t => !suitRequired || t.kind === 'suit');
    const category = (id,groupLabel) => ({id,groupLabel});
    const outer = ['blazer','suit'].flatMap(kind => {
      const items = jackets.filter(j => j.kind === kind);
      return items.length ? [category(kind,kind === 'suit' ? 'Any matching suit' : 'Any matching blazer'), ...items] : [];
    });
    const shirtRows = selected && !match.get(selected).canLayerShirt ? [] : o.shirts;
    const shirtChoice = query.shirtFamily ? 'family' : query.shirtId;
    const shoeTypes = query.workSweaters ? workShoes : [...workShoes,'Sneakers','Drivers'];
    const footwear = shoeTypes.flatMap(type =>
      [category(type,'Any '+type.toLowerCase()), ...o.shoes.filter(x => x.subcategory === type)]);
    const bottoms = [category('jeans','Any jeans or casual pants'), ...o.pants.filter(x => x.jeans),
      ...o.pants.filter(x => !x.jeans)];
    fields.append(field('occasion','Occasion',places,query.occasion),field('style','Style',labels,query.style),
      field('blazerId','Blazer or suit',outer,query.suitId || query.jacketType || query.blazerId,suitRequired ? null : 'No jacket'),
      field('shirtId','Underneath',query.shirtFamily ? [category('family','White family'),...shirtRows] : shirtRows,
        shirtChoice,'No visible shirt'),
      field('pantId','Trousers & jeans',bottoms,query.pantType || query.pantId),
      field('shoeId','Footwear',footwear,query.shoeType || query.shoeId));
    if (query.workSweaters) {
      fields.querySelector('#winter-occasion').disabled = true;
      fields.querySelector('#winter-shirtId').disabled = true;
      fields.querySelector('#winter-shoeId').options[0].text = 'Dress shoes or loafers';
    }
    const jacket = fields.querySelector('#winter-blazerId'), pants = fields.querySelector('#winter-pantId');
    function syncTrousers() {
      pants.disabled = suitRequired || jacket.value === 'suit' || /^S\d{2}$/.test(jacket.value);
      pants.options[0].text = pants.disabled ? 'Included with suit' : 'Automatic';
      if (pants.disabled) pants.value = '';
    }
    jacket.addEventListener('change',syncTrousers);
    syncTrousers();
    const reset = button('reset','Clear filters', () => {
      clearLocks();
      return looks(selected);
    },'wn-text');
    const generate = button('apply',locks.length ? 'Clear conflicts & generate' : 'Generate Outfits', () => {
      // Only discard the explicitly acknowledged conflicts. Keep compatible Home selections.
      locks = [];
      for (const n of fields.querySelectorAll('select')) {
        const k = n.id.slice(7), value = n.value;
        if (k === 'blazerId') {
          delete query.suitId; delete query.jacketType; delete query.blazerId;
          if (value === 'suit' || value === 'blazer') query.jacketType = value;
          else if (/^S\d{2}$/.test(value)) query.suitId = value;
          else if (value) query.blazerId = value === 'none' ? null : value;
        } else if (k === 'pantId') {
          delete query.pantType; delete query.pantId;
          if (value === 'jeans') query.pantType = value;
          else if (value) query.pantId = value;
        } else if (k === 'shoeId') {
          delete query.shoeType; delete query.shoeId;
          if (value.startsWith('shoe-')) query.shoeId = value;
          else if (value) query.shoeType = value;
        } else {
          if (k === 'shirtId') {
            if (value === 'family') continue;
            delete query.shirtFamily;
          }
          if (value === '') delete query[k];
          else query[k] = value === 'none' ? null : value;
        }
      }
      return looks(selected, null, true);
    },'fx-primary');
    // Keep the action in reach even when the filter panel is collapsed or scrolled.
    if (!savedOnly) generationBar.append(generate);
    let note = standAlone ? 'This knit is styled on its own.' :
      'A full suit includes its matching trousers. Drivers are for weekends without a jacket.';
    if (!query.workSweaters && query.occasion === 'work' && ['AUTO','HYBRID'].includes(query.style))
      note += ' Up to four Work outfits can include sneakers.';
    form.append(node('summary','',places[query.occasion]+' · '+labels[query.style]+'  /  Layers & filters'), fields,
      node('p','wn-note',note+' No tie or watch. Home preferences stay unchanged.'),reset);
    return form;
  }
  function dna(item) {
    const d = node('details','wn-info'), facts = node('dl');
    d.dataset.garmentDna = item.id;
    d.append(node('summary','',item.id+' · Sweater DNA'));
    const color = item.color + (['SW009','SW010'].includes(item.id) ? ' (photo estimate)' : '');
    const layers = !item.canLayerBlazer ? 'On its own, without a jacket or visible shirt' :
      item.canLayerShirt ? 'Solo, blazer or full suit. Optional white shirt.' : 'Solo, blazer or full suit. No visible shirt collar.';
    for (const [key,value] of [['Brand',item.id >= 'SW012' && item.brand ? item.brand + ' · ' + item.dna.brandNote : item.dna.brandNote || item.brand || 'Unconfirmed'],['Color',color],['Neckline',item.neckline],
      ['Pattern',item.dna.pattern],['Knit',item.dna.surface],['Material',item.material ? item.material+' · percentage unknown' : 'Unconfirmed'],
      ['Layers',layers],['Styling',item.dna.styling]]) {
      if (!value) continue;
      facts.append(node('dt','',key), node('dd','',value));
    }
    d.append(facts);
    return d;
  }
  function garment(role, id, name, src) {
    if (!id) return;
    const row = node('div','wn-item'), txt = node('div');
    row.dataset.itemId = id;
    if (src) row.append(picture(src));
    txt.append(node('small','',role+' · '+id), node('span','',name));
    row.append(txt);
    list.append(row);
  }
  function showItems(s) {
    list.replaceChildren();
    const o = match.options, thumbs = root.HEWRS_OPTION_CARD_THUMBNAILS;
    const label = (rows,id) => rows.find(r => r.id === id)?.name || id;
    const sweater = match.get(s.sweaterId);
    garment('Knit',s.sweaterId,sweater.name,thumb(s.sweaterId));
    if (s.suitId) {
      const suit = o.suits.find(t => t.id === s.suitId);
      garment('Suit + trousers',s.suitId,suit.name,suit.photo);
    }
    if (s.blazerId) garment('Blazer',s.blazerId,label(o.blazers,s.blazerId),
      root.HEWRSAdditionalBlazers.photo(s.blazerId)?.src || root.HEWRS_ISSUE22_PICKER_IMAGES?.items?.[s.blazerId]?.src || root.HEWRS_BLAZER_PICKER_IMAGES?.items?.[s.blazerId]?.src);
    if (s.shirtId) garment('Shirt',s.shirtId,label(o.shirts,s.shirtId),
      (root.HEWRS_NON_SUIT_CARD_THUMBNAILS?.[s.shirtId] || thumbs.shirts[s.shirtId])?.no_tie?.src);
    if (s.pantId) {
      // The card manifest can contain only the historical trousers after
      // a picker reload. Use each newer pair's own registered thumbnail.
      const pair = root.HEWRSDenimTrousers?.has(s.pantId) ? root.HEWRSDenimTrousers.record(s.pantId) :
        s.pantId === 'PW003' ? root.HEWRSIvoryTrousers.record() : null;
      garment('Trousers',s.pantId,label(o.pants,s.pantId),pair?.thumbnail.src || thumbs.pants[s.pantId]?.src);
    }
    const override = root.HEWRS_FINAL_SHOE_BINDINGS?.entries.find(r => r.id === s.shoeId);
    garment('Shoes',s.shoeId,label(o.shoes,s.shoeId),override?.thumbnail.src || thumbs.shoes[s.shoeId]?.src);
    cause.textContent = s.reason;
    review.textContent = !sweater.fitApproved ? sweater.id+' · Fit review pending' :
      (s.sweaterId === 'SW001' && s.blazerId === 'B15' ? 'SW001 with B15 · Layering review pending' : '');
    review.hidden = !review.textContent;
    $('winter-dna').replaceChildren(dna(sweater));
  }

  // Transfer shirt and jacket + shirt exclusions only when the shirt is visible.
  // Legacy exact outfits and tied combinations have no sweater identity.
  function allowedBy(snap, records) {
    const hidden = new Set(records.hidden.map(s => s.key));
    const vetoes = new Set();
    for (const e of [...snap.active, ...snap.temporary || []]) {
      if (e.scope !== 'shirt' && e.scope !== 'topwear_shirt') continue;
      const occ = root.HEWRSOutfitFeedback.occasion(e.occasion);
      const top = e.scope === 'shirt' ? '*' : e.selection.blazerId || e.selection.suitId;
      vetoes.add([occ, top, e.selection.shirtId].join('|'));
    }
    return s => !hidden.has(s.key) && (!s.shirtId || ![s.occasion,'all'].some(occ =>
      ['*',s.suitId || s.blazerId].some(top => vetoes.has([occ,top,s.shirtId].join('|')))));
  }

  let baseToken, token, storageRaw;
  async function looks(id, favorite, explicit = false) {
    const jeans = match.options.pants.find(p => p.jeans && p.id === query.pantId);
    const title = id || (recentOnly ? 'Latest 12' : query.workSweaters ? 'Work sweaters' : jeans ? 'Knits' : 'All sweaters');
    page('looks',favorite ? 'Saved look' : jeans ? jeans.id+' · '+title : title);
    selected = id;
    savedOnly = !!favorite;
    choices = [];
    const request = ++epoch;
    filters = controls();
    filters.hidden = savedOnly;
    const dnaBox = node('div');
    dnaBox.id = 'winter-dna';
    if (id) dnaBox.append(dna(match.get(id)));
    if (query.workSweaters && !favorite) content.append(node('div','wn-work',workRules));
    content.append(filters,dnaBox);
    const needsSuit = query.requiredFormality === 'suit_required' && (jeans || (id && !match.get(id).canLayerBlazer));
    if (!favorite && (needsSuit || !['any','open_collar_allowed','suit_required'].includes(query.requiredFormality))) {
      filters.hidden = true;
      announce(needsSuit && jeans ? 'Home requires a suit with matching trousers. '+jeans.id+' is a separate pair.' :
        needsSuit ? 'Home requires a suit. This sweater is worn without a jacket.' :
        'Home requires a tie. Sweaters are styled without ties.', true);
      generationBar.replaceChildren(button('formality','Change Home formality', () => {
        dialog.close();
        app.showPage('home');
        $('work-button').click();
      },'fx-primary'));
      return;
    }
    if (!favorite && locks.length) {
      filters.open = true;
      announce('Home specifies '+locks.map(role=>role.label).join(' and ')+'. Clear conflicts to skip these selections for sweaters only. Home stays unchanged.',true);
      return;
    }
    announce('Checking wardrobe and rotation…');
    await app.rejection.ready;
    const snap = await app.ownerFeedback.sync();
    if (request !== epoch) return;
    const history = app.store.readForGeneration(), {raw,d} = read(), allow = allowedBy(snap,d);
    token = snap.token;
    baseToken = history.token;
    storageRaw = raw;
    if (favorite) {
      // Resolve the same garment IDs against current DNA without rewriting saved looks.
      const resolved = match.resolveSelection(favorite);
      if (resolved && allow(resolved)) choices = [{...favorite, reason:resolved.reason}];
    } else {
      const environment = app.weather.request(query.localDate);
      choices = match.generate({...query, sweaterId:id, history:[...history.events,...d.wear],
        allow:s => (!recentOnly || latest.has(s.sweaterId)) && allow(s),
        environment:environment.source === 'not_assessed' ? null : environment});
    }
    if (!choices.length) {
      announce(savedOnly ? 'This look is unavailable under the current rules.' :
        'No matching outfit. Check the selected layers, recent wear and hidden looks.',true);
      if (!savedOnly) filters.open = true;
      if (d.hidden.length) content.append(button('manage','Manage hidden looks',records));
      return;
    }
    result = node('article','wn-result');
    canvas = node('canvas');
    canvas.id = 'winter-avatar';
    canvas.width = 996;
    canvas.height = 2748;
    renderer = visuals.create(canvas, app.connection, {resolveUrl:app.resolveUrl});
    const stage = button('zoom','', () => {
      const full = !result.classList.contains('wn-large');
      result.classList.toggle('wn-large',full);
      stage.setAttribute('aria-pressed',String(full));
      stage.setAttribute('aria-label',full ? 'Show garment list' : 'Enlarge outfit');
    });
    stage.setAttribute('aria-label','Enlarge outfit');
    stage.append(canvas);
    list = node('div','wn-list');
    const nav = node('div','wn-line');
    previous = button('previous','‹ Previous', () => show(index-1));
    next = button('next','Next ›', () => show(index+1));
    count = node('strong');
    count.setAttribute('aria-live','polite');
    nav.append(previous,count,next);
    const panel = node('div','wn-panel');
    panel.append(stage,list);
    let touch;
    panel.addEventListener('touchstart',e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
    panel.addEventListener('touchend',e => {
      if (!touch || !current || choices.length < 2) return;
      const end = e.changedTouches[0], dx = end.clientX-touch.clientX;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY-touch.clientY)*1.6) {
        show(index+(dx<0?1:-1)).catch(complain);
      }
      touch = null;
    },{passive:true});
    review = node('p','wn-note');
    cause = node('p','wn-reason');
    result.append(nav,panel,review,cause);
    if (!savedOnly && choices.length < root.HEWRSOptionSetPolicy.target) {
      const hint = id && !match.get(id).canLayerBlazer ?
        'This knit is worn solo. Each pair must have a distinct color or finish.' :
        'The list stops at eligible outfits. Each unlocked item appears at most twice.';
      result.append(node('p','wn-limit',hint+' Changing only the shoes does not add an option.'));
    }
    actions = node('div','wn-actions');
    confirmBox = node('div','wn-confirm');
    content.insertBefore(result,dnaBox);
    content.insertBefore(actions,dnaBox);
    content.insertBefore(confirmBox,dnaBox);
    await show(0, explicit);
  }

  function check() {
    app.ownerFeedback.assertCurrent(token);
    app.store.assertCurrent(baseToken);
    if (read().raw !== storageRaw) throw Error('Sweater records changed. Reopen this selection.');
  }
  async function show(position, generated = false) {
    clear();
    const request = epoch;
    index = (position + choices.length) % choices.length;
    const s = choices[index];
    announce('Dressing '+s.sweaterId+'…');
    check();
    const frame = await renderer.render(s);
    if (request !== epoch || frame?.cancelled || !dialog.open) return;
    await app.ownerFeedback.withCurrent(token, () => {
      if (request !== epoch || !dialog.open) return;
      check();
      current = s;
      showItems(s);
      canvas.dataset.sweaterId = s.sweaterId;
      canvas.setAttribute('aria-label',summary(s));
      count.textContent = (index+1)+' of '+choices.length;
      previous.disabled = next.disabled = choices.length === 1;
      actionButtons();
      result.hidden = actions.hidden = false;
      announce(generated ? 'Generated '+choices.length+(choices.length === 1 ? ' outfit' : ' outfits')+
        (selected ? ' for '+selected : '')+'.' : '');
    });
  }
  function actionButtons() {
    const s = current, favorite = read().d.favorites.some(f => f.key === s.key);
    const save = button('favorite',favorite ? 'Unsave' : 'Save look',async () => {
      check();
      await change(d => {
        if (favorite) d.favorites = d.favorites.filter(f => f.key !== s.key);
        else if (!d.favorites.some(f => f.key === s.key)) d.favorites.push(s);
      });
      storageRaw = read().raw;
      if (current === s) {
        actionButtons();
        announce(favorite ? 'Removed from sweater favorites.' : 'Saved in My looks.');
      }
    });
    const wear = button('wear','Log wear',() => {
      const date = query.localDate;
      confirmBox.replaceChildren(node('p','',summary(s)+' · '+date),button('confirm-wear','Confirm wear',async () => {
        check();
        if (current !== s) return;
        const today = new Date();
        const localDay = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
        if (date > localDay) throw Error('Wear can only be confirmed for today or an earlier date.');
        await change(d => {
          if (d.wear.some(h => h.localDate === date && s.key === h.selection.key)) throw Error('Already logged for this date.');
          d.wear.push({confirmed:true,localDate:date,selection:s,controlledRepetition:!!s.controlledRepetition});
        });
        if (current === s) { records(); announce('Sweater wear recorded for '+date+'.'); }
      },'fx-primary'),button(null,'Cancel',() => {confirmBox.hidden = true;}));
      confirmBox.hidden = false;
      confirmBox.scrollIntoView({block:'nearest'});
    },'fx-primary');
    const hide = button('hide','Hide look',async () => {
      check();
      await change(d => {
        if (!d.hidden.some(h => h.key === s.key)) d.hidden.push(s);
      });
      if (current !== s) return;
      if (savedOnly) records();
      else await looks(selected);
      if (!status.dataset.error || status.dataset.error === 'false') announce('Look hidden across styles. Restore it in My looks.');
    });
    actions.replaceChildren(save,wear,hide);
  }
  function records() {
    page('records','My looks');
    const {d} = read();
    const row = (s,label,action,text) => {
      const r = node('div','wn-saved');
      const desc = node('div');
      desc.append(node('strong','',label),node('small','',summary(s)));
      r.append(picture(thumb(s.sweaterId)),desc);
      if (action) r.append(button(null,text,action));
      content.append(r);
    };
    const favorites = d.favorites.filter(f => !d.hidden.some(h => h.key === f.key));
    content.append(node('p','wn-note','Sweater favorites, wear and hidden looks are stored separately on this device.'),
      node('h2','', 'Favorites · '+favorites.length));
    for (const s of favorites) row(s,places[s.occasion]+' · '+labels[s.style], () => looks(s.sweaterId,s),'View');
    content.append(node('h2','', 'Confirmed wear · '+d.wear.length));
    for (const h of [...d.wear].reverse()) row(h.selection,h.localDate);
    content.append(node('h2','', 'Hidden · '+d.hidden.length));
    for (const s of d.hidden) row(s, match.get(s.sweaterId).color,async () => {
      await change(x => { x.hidden = x.hidden.filter(h => h.key !== s.key); });
      records();
    },'Restore');
  }

  function invalidate() {
    if (!dialog.open) return;
    if (view === 'records') { try { records(); } catch (e) { complain(e); } }
    else if (view === 'looks' && current) {
      clear();
      announce('History or rejections changed. Select the sweater again.', true);
    }
  }
  app.ownerFeedback.subscribe(invalidate);
  root.addEventListener('storage',e => { if (!e.key || e.key === ID || e.key === app.store.key) invalidate(); });

  function entry(id,title,note,action) {
    const b = button(id,'',action,'wn-entry');
    const t = node('span');
    t.append(node('strong','',title),node('small','',note));
    b.append(t,node('span','','›'));
    return b;
  }
  const home = button('home','',() => app.openSweaterPicker(),'fx-pref');
  home.dataset.choice = 'any';
  home.setAttribute('aria-haspopup','dialog');
  const arrow = node('span','fx-arrow','›');
  arrow.setAttribute('aria-hidden','true');
  home.append(node('span','fx-kicker','Sweaters'),node('span','fx-pref-mode',match.items.length+' in wardrobe'),
    node('span','fx-pref-id'),node('span','fx-pref-value','Choose a sweater'),arrow);
  $('pref-watch').after(home);
  const work = entry('work','Work sweaters',workRules,() => start(false,false,null,true));
  work.setAttribute('aria-haspopup','dialog');
  const generate = $('generate-options');
  generate.after(work);
  function syncWork() {
    work.hidden = $('work-label').textContent !== places.work;
    work.disabled = generate.disabled;
  }
  const homeChanges = new MutationObserver(syncWork);
  homeChanges.observe($('work-label'),{childList:true});
  homeChanges.observe(generate,{attributes:true,attributeFilter:['disabled']});
  syncWork();
  $('clear-log').before(entry('records','Sweater rotation','Favorites, wear and hidden looks',() => start(true)));
  const groups = $('wardrobe-groups');
  function register() {
    if (groups.querySelector('[data-category="sweaters"]')) return;
    const card = entry('wardrobe','Sweaters',match.items.length+' records', () => start());
    card.className = 'fx-category-card';
    card.dataset.category = 'sweaters';
    const symbol = document.createElementNS('http://www.w3.org/2000/svg','svg');
    symbol.setAttribute('viewBox','0 0 24 24');
    symbol.setAttribute('class','fx-icon');
    symbol.setAttribute('aria-hidden','true');
    symbol.innerHTML = '<path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M8 3Q12 9 16 3L20 5 23 17 20 18 17 10V21H7V10L4 18 1 17 4 5Z M7 18H17"/>';
    card.prepend(symbol);
    groups.append(card);
    $('group-count').textContent = groups.children.length+' groups';
  }
  register();
  new MutationObserver(register).observe(groups,{childList:true});
  function linkedWardrobe() {
    if (sweaterLink()) start(false,location.hash === '#sweaters-new');
  }
  root.addEventListener('hashchange',linkedWardrobe);
  // Reuse the winter ledger and the same exclusion logic in the Home list.
  function blazerMatches(filter) {
    const snapshot = app.ownerFeedback.refresh(), history = app.store.readForGeneration();
    const {d} = read(), allow = allowedBy(snapshot,d);
    const candidates = new Set();
    const pick = (limit,usedIds) => {
      const rows = (filter.explicitKnit ? match.generate : match.generateForHome)({...filter,limit,usedIds,allow,history:[...history.events,...d.wear]});
      for (const s of rows) candidates.add(s.key);
      return rows;
    };
    function allowed(s) {
      if(!candidates.has(s.key) || s.key!==match.key(s))return false;
      const latest=read().d;
      return allowedBy(app.ownerFeedback.refresh(),latest)(s);
    }
    return {pick,allowed};
  }

  async function changeBlazerKnit(kind,s,date,verify) {
    await change(d => {
      verify();
      if (kind==='hide') {
        if (!d.hidden.some(h=>h.key===s.key)) d.hidden.push(s);
      } else if (kind==='wear') {
        if (d.wear.some(h=>h.localDate===date && s.key===h.selection.key)) throw Error('Already logged for this date.');
        d.wear.push({confirmed:true,localDate:date,selection:s,controlledRepetition:!!s.controlledRepetition});
      } else if (kind==='save') {
        if (d.favorites.some(f=>f.key===s.key)) d.favorites=d.favorites.filter(f=>f.key!==s.key);
        else d.favorites.push(s);
      } else throw Error('Unknown sweater action.');
    });
  }
  const saved = s => read().d.favorites.some(f=>f.key===s.key);
  function allowedKnit(s) {
    return match.isValid(s) && s.key === match.key(s) && allowedBy(app.ownerFeedback.refresh(),read().d)(s);
  }
  root.HEWRSWinter = Object.freeze({openJeans,blazerMatches,changeBlazerKnit,saved,allowedKnit});
  app.exposeKnitState?.(app);
  root.addEventListener('storage',e=>{if (e.key===ID) app.refreshBlazerRecords?.();});
  linkedWardrobe();
})(globalThis);
