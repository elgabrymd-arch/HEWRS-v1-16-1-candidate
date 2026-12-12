'use strict';
// All three available occasions and all four work styles, with normal
// unanchored accessories, fresh synthetic history and no weather constraints.
const assert = require('node:assert/strict'), vm = require('node:vm');
const {load,config} = require('./denim-loader.cjs');
const {g,connection:c}=load(), vmObject=x=>vm.runInContext('('+JSON.stringify(x)+')',g);
const jeans = g.HEWRSDenimTrousers;
const occasions = process.argv.length>2 ? process.argv.slice(2) : ['work','dinner','weekend'];
let checks=0, total=0;
for (const occasion of occasions) {
  for (const id of jeans.ids) {
    const report = {};
    for (const style of ['AUTO','CLASSIC','HYBRID','MODERN']) {
      const q = c.makeRequest(vmObject(config(style,{bottoms:{mode:'item',id}},occasion)));
      const result = c.controller.generate(q,c.catalogue,[]);
      const list = result.options, tag = [id,occasion,style].join('/');
      assert.equal(list.length,20,tag+' '+result.reason);
      assert.ok(c.controller.verifyOptionSet(list,q),tag);
      const counts = new Map(),seen = new Set();
      for (const option of list) {
        const details = option._hewrsConnected, s = details.canonical_selection;
        assert.equal(s.pantId,id,tag);
        assert.equal(option.items.pants.id,'pants-'+id);
        assert.equal(details.compatibility.ids.pant_profile,jeans.profileId(id));
        assert.equal(details.compatibility.foundation.status,'new_foundation_estimate');
        if (style!=='AUTO') assert.equal(details.compatibility.style.classification,style);
        assert.equal(s.state==='NO_TIE',style!=='CLASSIC',tag);
        assert.ok(g.HEWRSOutfitFeedback.ownerRuleCheck(s,{context:q.context}).allowed);
        const key = [s.blazerId,s.shirtId,s.state,s.pantId].join('|');
        assert.ok(!seen.has(key),'Duplicate clothing '+key);
        seen.add(key);
        for (const item of [s.blazerId,s.shirtId,s.state,s.shoeId,s.watchId]) {
          if (!item || item==='NO_TIE') continue;
          counts.set(item,(counts.get(item)||0)+1);
          assert.ok(counts.get(item)<=(/^T\d{3}$/.test(item)?1:2),tag+' '+item);
        }
      }
      report[style]=list.length;checks++;total+=list.length;
    }
    console.log(occasion,id,JSON.stringify(report));
  }
}
console.log(JSON.stringify({passed:true,occasions,checks,options:total}));
