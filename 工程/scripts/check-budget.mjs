// Count the unpacked project, including the built HTML alongside its sources,
// original data, art, documentation, screenshots and CI. Decimal MB. No git
// needed, so the same check also works on an unpacked release archive.
import {readdir,lstat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const limit=70_000_000;
const totals={html:0,project:0,files:0,vcs:0,dependencies:0};
async function sum(dir,section='project'){
 for(const item of await readdir(join(root,dir),{withFileTypes:true})){
   const path=join(dir,item.name);
   const type=path==='.git'?'vcs':path===join('工程','node_modules')?'dependencies':section;
   if(item.isDirectory()){await sum(path,type);continue;}
   if(type==='project'&&!item.isFile())throw Error('Unexpected project link or special file '+path);
   const bytes=(await lstat(join(root,path))).size;
   if(path==='重庆街头.html')totals.html=bytes;
   totals[type]+=bytes;
   if(type==='project')totals.files++;
 }
}
await sum('');
if(!totals.html)throw Error('Missing game. Run npm run build.');
const {project,html,files,vcs,dependencies}=totals;
const folder=project+vcs+dependencies;
console.log('Unpacked byte budget',{project,html,other:project-html,files,remaining:limit-project,limit});
console.log('Local checkout including history and build tools',{vcs,dependencies,folder});
if(project>limit||process.argv.includes('--folder')&&folder>limit)
 throw Error('Project exceeds 70 MB');
