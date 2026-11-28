import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { zipBytes } from './archive.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const metadata=JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
const directory=path.join(root,'dist/extension');
const files=[];
async function collect(dir,relative='') {
  for(const entry of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
    const name=relative?relative+'/'+entry.name:entry.name;
    if(entry.isSymbolicLink())throw new Error('Symlinks are not package inputs');
    if(entry.isDirectory())await collect(path.join(dir,entry.name),name);
    else files.push({name:'extension/'+name,data:await fs.readFile(path.join(dir,entry.name))});
  }
}
await collect(directory);
const bytes=zipBytes(files),releaseDir=path.join(root,'releases');await fs.mkdir(releaseDir,{recursive:true});
const fileName=`jobfill-extension-${metadata.version}.zip`;
await fs.writeFile(path.join(releaseDir,fileName),bytes);
await fs.writeFile(path.join(releaseDir,fileName+'.sha256'),createHash('sha256').update(bytes).digest('hex')+'  '+fileName+'\n');
console.log(`Packaged ${files.length} extension files: releases/${fileName}`);
