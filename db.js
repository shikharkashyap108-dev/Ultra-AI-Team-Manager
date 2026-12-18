const DB_NAME="ultra-ai-team-manager",DB_VERSION=1,STORE="records";
function openDB(){return new Promise((resolve,reject)=>{if(!("indexedDB"in window))return reject(new Error("IndexedDB unavailable"));const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
export async function loadRecord(key,fallback){try{const db=await openDB();return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly"),req=tx.objectStore(STORE).get(key);req.onsuccess=()=>resolve(req.result===undefined?readLocal(key,fallback):req.result);req.onerror=()=>reject(req.error)})}catch{return readLocal(key,fallback)}}
function readLocal(key,fallback){try{const value=localStorage.getItem("uwtm:"+key);return value===null?fallback:JSON.parse(value)}catch{return fallback}}
export async function saveRecord(key,value){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});return true}catch(error){try{localStorage.setItem("uwtm:"+key,JSON.stringify(value));return true}catch{return false}}}
export function defaultWorkers(){return [1,2,3,4].map(n=>({id:"worker-"+n,name:"Claude Account "+n,role:["Planner","Developer","Reviewer","Finisher"][n-1],provider:"Claude",chatUrl:"",sessionLabel:"",lastOpenedAt:null,notes:"Manual AI chat slot"}))}
export function defaultProject(){return {id:"project-default",name:"My First Project",description:"Your main workspace",created:Date.now(),archived:false}}
export async function loadWorkspace(){
 const saved=await loadRecord("workspace",null);
 if(saved&&Array.isArray(saved.projects)&&saved.projectData&&typeof saved.projectData==="object"){
  const projects=saved.projects.length?saved.projects:[defaultProject()];
  const currentProjectId=projects.some(p=>p.id===saved.currentProjectId&&!p.archived)?saved.currentProjectId:(projects.find(p=>!p.archived)||projects[0]).id;
  return {projects,currentProjectId,workers:Array.isArray(saved.workers)?saved.workers:defaultWorkers(),projectData:saved.projectData};
 }
 const [tasks,workers,memory,files]=await Promise.all([loadRecord("tasks",[]),loadRecord("workers",defaultWorkers()),loadRecord("memory",[]),loadRecord("files",[])]);
 const project=defaultProject();
 return {projects:[project],currentProjectId:project.id,workers:Array.isArray(workers)?workers:defaultWorkers(),projectData:{[project.id]:{tasks:Array.isArray(tasks)?tasks:[],memory:Array.isArray(memory)?memory:[],files:Array.isArray(files)?files:[],history:[]}}};
}
export async function saveWorkspace(workspace){return saveRecord("workspace",workspace)}
