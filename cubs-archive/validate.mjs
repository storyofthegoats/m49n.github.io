// Dependency-free validator for the JSON Schema keyword subset used in v1.
// For full Draft 2020-12 conformance, also use a standard validator.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
function validate(schema,docs,backup){
 const errors=[];const err=(p,m)=>errors.push(`${p}: ${m}`);
 function check(s,x,p){
  if(s.$ref)return check(schema.$defs[s.$ref.split("/").pop()],x,p);
  if(s.oneOf||s.anyOf){let n=0;for(const option of s.oneOf||s.anyOf){const start=errors.length;check(option,x,p);if(errors.length===start)n++;errors.length=start;}if(s.oneOf?n!==1:n===0)err(p,"schema alternatives do not match");return;}
  if("const" in s&&x!==s.const)err(p,"unexpected constant");
  if(s.enum&&!s.enum.includes(x))err(p,"invalid enum");
  const type=x===null?"null":Array.isArray(x)?"array":Number.isInteger(x)?"integer":typeof x;
  if(s.type&&![].concat(s.type).includes(type)){err(p,`expected ${s.type}, got ${type}`);return;}
  if(typeof x==="string"){if(s.minLength!==undefined&&x.length<s.minLength)err(p,"empty string");if(s.pattern&&!new RegExp(s.pattern).test(x))err(p,"pattern mismatch");}
  if(typeof x==="number"){if(s.minimum!==undefined&&x<s.minimum)err(p,"below minimum");if(s.maximum!==undefined&&x>s.maximum)err(p,"above maximum");}
  if(Array.isArray(x)){if(x.length<(s.minItems||0))err(p,"too few items");if(s.items)x.forEach((v,i)=>check(s.items,v,`${p}[${i}]`));}
  if(type==="object"){for(const k of s.required||[])if(!(k in x))err(p,`missing ${k}`);for(const k of Object.keys(x)){if(s.properties?.[k])check(s.properties[k],x[k],`${p}.${k}`);else if(s.additionalProperties===false)err(p,`unexpected ${k}`);}}
 }
 for(const [p,d] of Object.entries(docs))check(schema,d,p);if(backup)check(schema,backup,"collection");
 if(errors.length)return errors;
 const map=(records,label)=>{const m=new Map;for(const r of records){if(m.has(r.id))err(label,`duplicate ${r.id}`);m.set(r.id,r);}return m;};
 const p=map(docs["data/players.json"].records,"players"),pr=map(docs["data/products.json"].records,"products"),s=map(docs["data/sources.json"].records,"sources"),im=map(docs["data/images.json"].records,"images");
 const catalog=docs["data/catalog.json"],annuals=[];const seen=new Set;
 for(const y of catalog.years){if(seen.has(y.year))err("catalog",`duplicate year ${y.year}`);seen.add(y.year);if(y.path===null){if(y.status!=="deferred")err("catalog","missing year path");continue;}if(y.path!==`data/years/${y.year}.json`||!docs[y.path]){err("catalog",`invalid or missing path ${y.path}`);continue;}const a=docs[y.path];if(a.kind!=="annual"||a.year!==y.year||a.status!==y.status)err(y.path,"year/status mismatch");annuals.push(a);if(y.status==="complete"){const products=[...pr.values()].filter(x=>x.year===y.year);if(!a.coverageNotes||!products.length||products.some(x=>["pending","unresolved"].includes(x.review)||x.scope==="unresolved"))err(y.path,"incomplete coverage");}}
 const issues=map(annuals.flatMap(a=>a.issues),"issues"),vars=map(annuals.flatMap(a=>a.variations),"variations");
 const sources=(ids,label)=>{for(const i of ids)if(!s.has(i))err(label,`unknown source ${i}`);};
 const physical=(r)=>{sources(r.sourceIds,r.id);sources(r.physicalSourceIds,r.id);if(r.status==="physical-verified"&&!r.physicalSourceIds.some(i=>["physical-specimen","personal-specimen"].includes(s.get(i)?.kind)))err(r.id,"physical specimen evidence required");if(r.physicalSourceIds.some(i=>!r.sourceIds.includes(i)))err(r.id,"physical sources must also be listed in sourceIds");};
 for(const x of s.values())if(!x.url&&x.kind!=="personal-specimen")err(x.id,"public source URL required");
 for(const x of pr.values())sources(x.sourceIds,x.id);
 for(const a of annuals)for(const x of a.issues){const prod=pr.get(x.productId);if(!prod||prod.year!==a.year||prod.scope!=="included"||prod.licensing!=="licensed")err(x.id,"product missing, out of scope, unlicensed or wrong year");if(!x.signers.some(z=>z.cubs))err(x.id,"no Cubs signer");const signers=new Set;for(const z of x.signers){if(!p.has(z.playerId))err(x.id,`unknown player ${z.playerId}`);if(signers.has(z.playerId))err(x.id,"duplicate signer");signers.add(z.playerId);}physical(x);if(x.status==="physical-verified"&&(x.certification!=="manufacturer-certified"||["announced","unfulfilled"].includes(x.redemption)))err(x.id,"unverified certification or redemption");}
 for(const x of vars.values()){const issue=issues.get(x.issueId);if(!issue)err(x.id,"unknown issue");if(x.status==="physical-verified"&&issue?.status!=="physical-verified")err(x.id,"verified variation requires verified issue");if((x.numberingStatus==="numbered")!==(x.serialLimit!==null))err(x.id,"numbering/serial limit mismatch");physical(x);}
 function link(x){if(!issues.has(x.issueId))err(x.id,"unknown issue");if(x.variationId!==null&&vars.get(x.variationId)?.issueId!==x.issueId)err(x.id,"variation/issue mismatch");}
 for(const x of im.values()){link(x);sources([x.sourceId],x.id);if(x.rightsStatus==="approved"){if(!x.rightsBasis||!x.credit||!x.thumbnailPath||!x.width||!x.height)err(x.id,"missing rights or asset metadata");}else if(x.thumbnailPath||x.detailPath)err(x.id,"unapproved image cannot have public assets");for(const path of [x.thumbnailPath,x.detailPath])if(path&&!/^images\/\d{4}\/[a-z0-9-]+\.webp$/.test(path))err(x.id,"invalid image path");}
 if(backup){for(const x of map(backup.holdings,"holdings").values())link(x);}
 return errors;
}
const root=path.dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const schema=read('schema/archive.schema.json');
const docs={};
for(const name of ['catalog','players','products','sources','images'])docs['data/'+name+'.json']=read('data/'+name+'.json');
for(const y of docs['data/catalog.json'].years)if(y.path)docs[y.path]=read(y.path);
const errors=validate(schema,docs,read('fixtures/collection.empty.json'));
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('Archive catalog validated.');
