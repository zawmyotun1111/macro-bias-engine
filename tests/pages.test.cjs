'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {mayPublish}=require('../scripts/pages-policy.cjs'),{stagePages,PUBLIC_FILES}=require('../scripts/stage-pages.cjs');
const repo='zawmyotun1111/macro-bias-engine';
const base={eventName:'workflow_run',ref:'refs/heads/main',repository:repo,enabled:'true',sourceMode:'actions',event:{repository:{full_name:repo},workflow_run:{status:'completed',conclusion:'success',head_branch:'main',repository:{full_name:repo},head_repository:{full_name:repo},event:'schedule',path:'.github/workflows/update-data.yml'}}};
test('Pages accepts only explicitly approved trusted main collection completions',()=>{
 assert.equal(mayPublish(base),true);
 for(const field of ['enabled','sourceMode'])for(const value of ['',undefined,'false'])assert.equal(mayPublish({...base,[field]:value}),false);
 for(const [field,value]of [['ref','refs/heads/codex/review'],['repository','fork/macro-bias-engine'],['eventName','pull_request']])assert.equal(mayPublish({...base,[field]:value}),false);
 for(const changes of [{conclusion:'failure'},{status:'in_progress'},{head_branch:'codex/review'},{event:'pull_request'},{event:'push'},{path:'.github/workflows/fake.yml'},{head_repository:{full_name:'fork/macro-bias-engine'}},{repository:{full_name:'fork/macro-bias-engine'}}]){
  assert.equal(mayPublish({...base,event:{...base.event,workflow_run:{...base.event.workflow_run,...changes}}}),false);
 }
});
test('Pages dispatch and push require the same main/repository/deployment gates',()=>{
 assert.equal(mayPublish({...base,eventName:'workflow_dispatch'}),true);
 assert.equal(mayPublish({...base,eventName:'push',event:{repository:{full_name:repo},ref:'refs/heads/main',deleted:false}}),true);
 assert.equal(mayPublish({...base,eventName:'push',event:{repository:{full_name:repo},ref:'refs/heads/main',deleted:true}}),false);
 assert.equal(mayPublish({...base,eventName:'push',event:{repository:{full_name:repo},ref:'refs/heads/topic'}}),false);
 assert.equal(mayPublish({...base,event:{...base.event,repository:{full_name:'fork/repo'}}}),false);
});
async function sourceFixture(){
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'pages-artifact-')),source=path.join(temp,'source'),output=path.join(temp,'output');
 for(const file of PUBLIC_FILES){const target=path.join(source,file);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(__dirname,'..',file),target);}
 return {temp,source,output};
}
async function listFiles(root,prefix=''){let result=[];for(const item of await fs.readdir(path.join(root,prefix),{withFileTypes:true})){const file=path.posix.join(prefix,item.name);result.push(...(item.isDirectory()?await listFiles(root,file):[file]));}return result.sort();}
test('Pages artifact includes exactly public assets, excluding credentials, provider code and fixtures',async()=>{
 const {temp,source,output}=await sourceFixture();
 try{
  await fs.writeFile(path.join(source,'.env'),'EIA_API_KEY=synthetic-private-value');
  await fs.mkdir(path.join(source,'providers'));await fs.writeFile(path.join(source,'providers','private.cjs'),'never publish');
  await stagePages(source,output);
  assert.deepEqual(await listFiles(output),[...PUBLIC_FILES].sort());
  for(const file of PUBLIC_FILES)assert.deepEqual(await fs.readFile(path.join(output,file)),await fs.readFile(path.join(source,file)));
 }finally{await fs.rm(temp,{recursive:true,force:true});}
});
test('invalid economic data blocks staging before replacing an existing artifact',async()=>{
 const {temp,source,output}=await sourceFixture();
 try{await fs.mkdir(output);await fs.writeFile(path.join(output,'last-good'),'preserved');await fs.writeFile(path.join(source,'data/economic-data.json'),'{}');await assert.rejects(stagePages(source,output));assert.equal(await fs.readFile(path.join(output,'last-good'),'utf8'),'preserved');}
 finally{await fs.rm(temp,{recursive:true,force:true});}
});
test('symlink assets and unsafe output roots cannot enter or delete the artifact source',async()=>{
 const {temp,source,output}=await sourceFixture();
 try{await assert.rejects(stagePages(source,source));await assert.rejects(stagePages(source,temp));await fs.rm(path.join(source,'index.html'));await fs.symlink(path.join(source,'macro-data.js'),path.join(source,'index.html'));await assert.rejects(stagePages(source,output));}
 finally{await fs.rm(temp,{recursive:true,force:true});}
});
