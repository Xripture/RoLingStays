import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateData,safeUrl} from '../model.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const data=JSON.parse(await readFile(resolve(root,'data/listings.json'),'utf8'));
const errors=validateData(data);
const pages=new Map(),images=new Map(),assets=new Set();
const check=(v,err)=>{ if (!v) errors.push(err); };

for (const l of data.listings||[]) {
  const id=l.id, archive=l.listingPhotoArchive;
  for (const page of [l.source,...(l.alternativeSources||[])]) {
    const url=safeUrl(page.url);
    check(!pages.has(url),id+': Quelle schon erfasst bei '+pages.get(url));
    pages.set(url,id);
  }
  if (archive) {
    check(archive.archivedCount===l.photos.length,id+': Zahl der archivierten Fotos stimmt nicht');
    check(Number.isInteger(archive.sourceCount)&&archive.sourceCount>=archive.archivedCount,id+': Zahl der Originalfotos fehlt');
    if(archive.status==='complete') check(archive.sourceCount===archive.archivedCount,id+': unvollständiges Archiv');
    else check(!!archive.reason?.trim(),id+': Grund für unvollständiges Archiv fehlt');
  }
  for(const [i,p] of l.photos.entries()) {
    if (p.src.startsWith('assets/')) {
      const prefix='assets/wohnungen/'+id+'/';
      check(p.src.startsWith(prefix),id+': Bild liegt außerhalb des Wohnungsordners');
      check(!images.has(p.src),id+': doppelter Bildpfad '+p.src);
      images.set(p.src,id);
    }
    if (archive) {
      check(!!safeUrl(p.originalImageUrl),id+': unvollständiger Original-Link zum Bild '+(i+1));
      check(/^[a-f0-9]{64}$/.test(p.originalSha256),id+': Prüfsumme fehlt bei Bild '+(i+1));
      check(!images.has(p.originalSha256),id+': Foto bereits in '+images.get(p.originalSha256));
      images.set(p.originalSha256,id);
    }
  }
  for (const p of l.neighborhood.photos) {
    if (!p.src.startsWith('assets/orte/')) continue;
    check(!!safeUrl(p.licenseUrl) && !!p.workTitle?.trim(),id+': Werktitel oder Lizenz für Ortsfoto fehlt');
    check(/^\d{4}-\d\d-\d\d$/.test(p.takenAt),id+': Aufnahmedatum für Ortsfoto fehlt');
    check(!!safeUrl(p.originalImageUrl) && /^[a-f0-9]{64}$/.test(p.originalSha256),id+': Quelle oder Prüfsumme für Ortsfoto fehlt');
  }
  for (const p of [...l.photos,...l.neighborhood.photos]) {
    if (!safeUrl(p.src,{asset:true}).startsWith('assets/')) continue;
    try {
      const file=resolve(root,p.src);
      check((await stat(file)).size>0,id+': leere Datei '+p.src);
      assets.add(p.src);
    } catch { errors.push(id+': Bilddatei fehlt '+p.src); }
  }
  if (l.mapsView?.status==='available' && l.mapsView.kind==='satellite') {
    check(l.mapsView.embedUrl?.includes('!5e1!'),id+': Satellitenansicht prüfen');
  }
  if (l.country==='Malta') {
    check(['Malta','Gozo'].includes(l.island),id+': Insel fehlt');
    check(!!l.subletting,id+': Untervermietung nicht eingeordnet');
    check(!!l.availability?.trim(),id+': Verfügbarkeit oder Prüfhinweis fehlt');
    check(!!l.neighborhood.sources.length,id+': Ortsquelle fehlt');
  }
}
if(errors.length){
  console.error(errors.join('\n'));
  process.exitCode=1;
} else {
  console.log('OK · '+data.listings.length+' Wohnungen · '+assets.size+' lokale Bilder · '+pages.size+' Anzeigen');
}
