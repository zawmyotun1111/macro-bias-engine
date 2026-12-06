'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const D=require('../macro-data.js'),F=require('../providers/fred.cjs');
const PUBLIC_FILES=['index.html','icon.jpg','manifest.webmanifest','sw.js','macro-data.js','dashboard-data.js','data/economic-data.json','data/historical-data.json'];
async function stagePages(sourceRoot=path.resolve(__dirname,'..'),outputRoot=path.join(sourceRoot,'public')){
  sourceRoot=path.resolve(sourceRoot);outputRoot=path.resolve(outputRoot);
  D.requireCondition(outputRoot!==sourceRoot&&!sourceRoot.startsWith(outputRoot+path.sep),'Unsafe artifact output directory');
  D.validateSnapshot(JSON.parse(await fs.readFile(path.join(sourceRoot,'data/economic-data.json'),'utf8')));
  F.validateHistory(JSON.parse(await fs.readFile(path.join(sourceRoot,'data/historical-data.json'),'utf8')));
  for(const file of PUBLIC_FILES){
    const stat=await fs.lstat(path.join(sourceRoot,file));
    D.requireCondition(stat.isFile()&&!stat.isSymbolicLink(),'Public asset must be a regular file');
  }
  await fs.rm(outputRoot,{recursive:true,force:true});
  for(const file of PUBLIC_FILES){const target=path.join(outputRoot,file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(sourceRoot,file),target);}
  return [...PUBLIC_FILES];
}
if(require.main===module)stagePages().then(()=>console.log('Validated public PWA artifact staged.')).catch(()=>{console.error('Pages artifact validation/staging failed.');process.exitCode=1;});
module.exports={stagePages,PUBLIC_FILES};
