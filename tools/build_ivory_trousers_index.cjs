#!/usr/bin/env node
/* Cache new P08 calculations only. Every previous Issue 22 group is copied
 * exactly. B15 remains the existing runtime extension, including new P08.
 */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const {load,root}=require('../tests/ivory-trousers-loader.cjs');
const {g,connection:c}=load({index:false}),check=process.argv.includes('--check');
const original=JSON.parse(fs.readFileSync(root+'/data/issue22-option-index.json','utf8'));
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(root+'/'+file)).digest('hex');
const dna=g.HEWRSIvoryTrousers.record();
if(original.groups.some(group=>group.pantProfileId==='P08'))throw Error('The previous index already contains P08.');
const added=c.blazerConnection.availableIds.filter(id=>!g.HEWRSAdditionalBlazers.has(id)).map(id=>g.HEWRSIvoryTrousers.indexGroup(c,id));
const groups=[...original.groups,...added],status={};let rows=0;
for(const group of groups)for(const row of group.rows){rows++;status[row[5]]=(status[row[5]]||0)+1;}
const metadata={revision:dna.revision,physical_id:dna.physical_id,pant_profile_id:dna.pant_profile_id,source_photo_sha256:dna.source_photo.sha256,
 authority:dna.matching.authority,baseline_index_sha256:hash('data/issue22-option-index.json'),
 data_sha256:hash('data/ivory-trousers.json'),module_sha256:hash('src/ivory-trousers.js'),
 additional_groups:added.length,additional_rows:added.reduce((n,group)=>n+group.rows.length,0),
 original_groups_preserved:original.groups.length,original_rows_preserved:original.counts.rows,
 historical_source_groups_unchanged:true,additional_blazer:'B15 P08 follows the existing runtime additional-blazer extension'};
const index={...original,groups,counts:{rows,groups:groups.length,status},
 engine_files:{...original.engine_files,'data/ivory-trousers.json':metadata.data_sha256,'src/ivory-trousers.js':metadata.module_sha256},
 ivory_trousers:metadata};
for(const [file,content]of [['data/ivory-trousers-index.json',JSON.stringify(index)+'\n'],['data/ivory-trousers-index.js','globalThis.HEWRS_OPTION_INDEX='+JSON.stringify(index)+';\n']]){
 if(check){if(fs.readFileSync(root+'/'+file,'utf8')!==content)throw Error('Ivory-trouser index differs: '+file);}else fs.writeFileSync(root+'/'+file,content);
}
console.log('IVORY_TROUSER_INDEX='+JSON.stringify(metadata));
