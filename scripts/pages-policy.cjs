'use strict';
const fs=require('node:fs');
const REPOSITORY='zawmyotun1111/macro-bias-engine';
function mayPublish({eventName,ref,repository,event,enabled,sourceMode}){
  if(enabled!=='true'||sourceMode!=='actions'||ref!=='refs/heads/main'||repository!==REPOSITORY||event?.repository?.full_name!==REPOSITORY)return false;
  if(eventName==='push')return event.ref==='refs/heads/main'&&event.deleted!==true;
  if(eventName==='workflow_dispatch')return true;
  if(eventName!=='workflow_run')return false;
  const run=event.workflow_run;
  return !!run&&run.status==='completed'&&run.conclusion==='success'&&run.head_branch==='main'&&
    run.repository?.full_name===REPOSITORY&&run.head_repository?.full_name===REPOSITORY&&
    ['schedule','workflow_dispatch'].includes(run.event)&&
    ['.github/workflows/update-data.yml','.github/workflows/update-data.yml@refs/heads/main'].includes(run.path);
}
if(require.main===module){
  try{
    const allowed=mayPublish({eventName:process.env.GITHUB_EVENT_NAME,ref:process.env.GITHUB_REF,repository:process.env.GITHUB_REPOSITORY,event:JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),enabled:process.env.PAGES_DEPLOYMENT_ENABLED,sourceMode:process.env.PAGES_SOURCE_MODE});
    if(!allowed)throw Error('Rejected');
    console.log('Trusted main-branch publication event validated.');
  }catch{console.error('Publication blocked: event or explicit activation gates are not approved.');process.exitCode=1;}
}
module.exports={mayPublish};
