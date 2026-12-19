import {loadWorkspace,saveWorkspace,defaultWorkers,defaultProject} from "./db.js";
import {readCloudConfig,saveCloudConfig,getCloudClient,getCloudUser,signUp as cloudSignUp,signIn as cloudSignIn,signOut as cloudSignOut,sendPasswordReset,readRemoteWorkspace,lastSyncedRevision,saveSyncedRevision,writeRemoteWorkspace,updatePassword as cloudUpdatePassword} from "./cloud.js";
const state={projects:[],currentProjectId:"",projectData:{},workers:defaultWorkers(),filter:"all",search:"",sort:"updated",view:"home"};
for(const key of ["tasks","memory","files","history"]){Object.defineProperty(state,key,{get(){const d=this.projectData[this.currentProjectId];return d?.[key]||(d?(d[key]=[]):[])},set(value){if(!this.projectData[this.currentProjectId])this.projectData[this.currentProjectId]={tasks:[],memory:[],files:[],history:[]};this.projectData[this.currentProjectId][key]=value}})}
const $=s=>document.querySelector(s); const $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const statusLabel=s=>({backlog:"Backlog",in_progress:"In progress",blocked:"Blocked",done:"Done"}[s]||s);
const workerName=id=>state.workers.find(w=>w.id===id)?.name||"Unassigned";
const activeProject=()=>state.projects.find(p=>p.id===state.currentProjectId)||defaultProject();
function ensureProjectData(id){if(!state.projectData[id])state.projectData[id]={tasks:[],memory:[],files:[],history:[]};for(const k of ["tasks","memory","files","history"])if(!Array.isArray(state.projectData[id][k]))state.projectData[id][k]=[]}

function toast(message){const el=document.createElement("div");el.className="toast";el.textContent=message;$("#toasts").append(el);setTimeout(()=>el.remove(),2800)}
async function persist(){const ok=await saveWorkspace({projects:state.projects,currentProjectId:state.currentProjectId,projectData:state.projectData,workers:state.workers});const badge=$("#save-indicator");if(badge){badge.textContent=ok?"● Saved on this device":"⚠ Save failed";badge.classList.toggle("save-failed",!ok)}if(!ok)toast("Save failed. Export a backup and check browser storage.");return ok}
function projectPicker(){const select=$("#project-select");if(!select)return;const available=state.projects.filter(p=>!p.archived);select.innerHTML=available.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");select.value=state.currentProjectId;}
function projectForm(p){const editing=!!p;openModal(editing?"Edit project":"Create project","PROJECT WORKSPACE",'<form id="project-form"><div class="field"><label>Project name *</label><input name="name" required maxlength="70" value="'+esc(p?.name||"")+'" placeholder="e.g. Ultra World"></div><div class="field"><label>Description</label><textarea name="description" maxlength="300" placeholder="What is this project about?">'+esc(p?.description||"")+'</textarea></div><div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button class="primary">Save project</button></div></form>');$("#project-form").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),name=fd.get("name").trim();if(editing){state.projects=state.projects.map(x=>x.id===p.id?{...x,name,description:fd.get("description").trim()}:x)}else{const id=uid();state.projects.unshift({id,name,description:fd.get("description").trim(),created:Date.now(),archived:false});ensureProjectData(id);state.currentProjectId=id}await persist();closeModal();render();toast(editing?"Project updated":"Project created")}}
function manageProjects(){const rows=state.projects.map(p=>'<div class="project-row"><div><b>'+esc(p.name)+'</b><small>'+(p.archived?"Archived":(p.id===state.currentProjectId?"Current project":"Active project"))+'</small></div><div class="card-actions">'+(!p.archived&&p.id!==state.currentProjectId?'<button class="secondary" data-action="switch-project" data-id="'+p.id+'">Open</button>':'')+'<button class="secondary" data-action="edit-project" data-id="'+p.id+'">Edit</button>'+(p.archived?'<button class="secondary" data-action="restore-project" data-id="'+p.id+'">Restore</button>':(state.projects.filter(x=>!x.archived).length>1?'<button class="mini-btn" data-action="archive-project" data-id="'+p.id+'">Archive</button>':''))+'</div></div>').join("");openModal("Manage projects","WORKSPACES",'<div id="project-management-list">'+(rows||'<p class="muted">No projects yet.</p>')+'</div><div class="form-actions"><button class="primary" data-action="new-project">＋ New project</button></div>')}
function historyCard(h){
 const label=h.responseSummary?"AI RESPONSE SAVED":h.returnedAt?"RESPONSE MARKED RETURNED":h.sentAt?"CHAT OPENED · PROMPT COPIED":"HANDOVER PREPARED";
 const response=h.responseSummary?'<div class="response-note"><b>Saved response</b><p>'+esc(h.responseSummary.slice(0,500))+(h.responseSummary.length>500?"…":"")+'</p></div>':"";
 return '<article class="memory-card history-card"><div class="history-top"><span class="memory-type">'+label+'</span><small>'+new Date(h.created).toLocaleString()+'</small></div><h3>'+esc(h.taskTitle)+'</h3><p>Worker: '+esc(workerName(h.workerId))+'</p><pre>'+esc(h.prompt.slice(0,360))+(h.prompt.length>360?"…":"")+'</pre>'+response+'<div class="card-actions"><button class="secondary" data-action="copy-history" data-id="'+h.id+'">Copy prompt</button><button class="secondary" data-action="save-response" data-id="'+h.id+'">'+(h.responseSummary?"Edit saved response":"Save AI response")+'</button><button class="mini-btn" data-action="delete-history" data-id="'+h.id+'">Delete</button></div></article>';
}
function switchProject(id){if(!state.projects.some(p=>p.id===id&&!p.archived))return;state.currentProjectId=id;ensureProjectData(id);persist().then(()=>{closeModal();render();toast("Project switched")})}
function archiveProject(id){const p=state.projects.find(x=>x.id===id);if(!p||state.projects.filter(x=>!x.archived).length<=1){toast("Keep at least one active project");return}if(!confirm("Archive "+p.name+"? Its tasks and files will remain in backups."))return;p.archived=true;if(state.currentProjectId===id)state.currentProjectId=state.projects.find(x=>!x.archived&&x.id!==id).id;persist().then(()=>{manageProjects();render();toast("Project archived")})}
function showView(name){state.view=name;$$(".view").forEach(v=>v.classList.toggle("show",v.id==="view-"+name));$$("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("#crumb").textContent=({home:"Overview",tasks:"Tasks",history:"Handover History",workers:"AI Workers",memory:"Project Memory",files:"Files"}[name]||name);render()}
function render(){
 projectPicker();const p=activeProject();const projectLabel=$("#project-label");if(projectLabel)projectLabel.textContent=p.name;
 const open=state.tasks.filter(t=>t.status!=="done").length,progress=state.tasks.filter(t=>t.status==="in_progress").length,done=state.tasks.filter(t=>t.status==="done").length,total=state.tasks.length,pct=total?Math.round(done/total*100):0;
 $("#s-open").textContent=open;$("#s-progress").textContent=progress;$("#s-done").textContent=done;$("#s-memory").textContent=state.memory.length;$("#task-badge").textContent=open;$("#progress-label").textContent=pct+"%";$("#progress-fill").style.width=pct+"%";
 const recent=[...state.tasks].sort((a,b)=>b.updated-a.updated).slice(0,5);$("#recent-tasks").innerHTML=recent.map(taskRow).join("");$("#home-empty").hidden=recent.length>0;
 $("#home-workers").innerHTML=state.workers.map(w=>'<div class="worker-mini"><div class="worker-avatar">'+esc(w.name.slice(0,1).toUpperCase())+'</div><div><b>'+esc(w.name)+'</b><small>'+esc(w.role||"AI worker")+'</small></div></div>').join("");
 const q=state.search.trim().toLowerCase();let filtered=state.tasks.filter(t=>(state.filter==="all"||t.status===state.filter)&&(!q||[t.title,t.description,t.priority,workerName(t.workerId)].join(" ").toLowerCase().includes(q)));const rank={Urgent:0,High:1,Normal:2,Low:3};filtered.sort((a,b)=>state.sort==="due"?(a.dueDate||"9999-12-31").localeCompare(b.dueDate||"9999-12-31"):state.sort==="priority"?(rank[a.priority]??2)-(rank[b.priority]??2):((b.updated||b.created||0)-(a.updated||a.created||0)));$("#task-list").innerHTML=filtered.map(taskRow).join("");$("#task-count").textContent=filtered.length+" shown / "+state.tasks.length+" total";$("#tasks-empty").hidden=filtered.length>0;
 $("#worker-list").innerHTML=state.workers.map(workerCard).join("");const configured=state.workers.filter(w=>{try{return new URL(w.chatUrl).protocol==="https:"}catch{return false}}).length;const summary=$("#worker-summary");if(summary)summary.innerHTML='<div class="worker-progress-head"><b>'+configured+' of '+state.workers.length+' chat links configured</b><span>'+Math.round(configured/Math.max(state.workers.length,1)*100)+'%</span></div><div class="progress"><span style="width:'+(configured/Math.max(state.workers.length,1)*100)+'%"></span></div><p class="muted tiny">A saved link is not proof of a signed-in account. Check each browser/app session separately.</p>';
 $("#memory-list").innerHTML=state.memory.map(memoryCard).join("");$("#memory-empty").hidden=state.memory.length>0;
 $("#file-list").innerHTML=state.files.map(fileRow).join("");$("#file-count").textContent=state.files.length+" files";$("#files-empty").hidden=state.files.length>0;
 $("#history-list").innerHTML=[...state.history].sort((a,b)=>b.created-a.created).map(historyCard).join("");$("#history-empty").hidden=state.history.length>0;
}
function taskRow(t){
 const overdue=t.dueDate&&t.dueDate<new Date().toISOString().slice(0,10)&&t.status!=="done";
 const due=t.dueDate?' · <span class="due '+(overdue?"overdue":"")+'">Due '+esc(t.dueDate)+'</span>':"";
 return '<div class="task-row"><div class="task-main"><b>'+esc(t.title)+'</b><small>'+esc(workerName(t.workerId))+' · '+esc(t.priority||"Normal")+due+'</small></div><span class="status '+esc(t.status)+'">'+statusLabel(t.status)+'</span><div class="task-actions"><button class="mini-btn" data-action="handover" data-id="'+t.id+'" title="Prepare handover">↗</button><button class="mini-btn" data-action="edit-task" data-id="'+t.id+'" title="Edit task">✎</button><button class="mini-btn" data-action="delete-task" data-id="'+t.id+'" title="Delete task">✕</button></div></div>'
}
function workerCard(w){
 const validUrl=(()=>{try{return new URL(w.chatUrl).protocol==="https:"}catch{return false}})();
 const session=w.sessionLabel?esc(w.sessionLabel):"Session not labelled";
 const status=validUrl?"Chat link saved":"Chat link not set";
 const last=w.lastOpenedAt?"Last opened "+new Date(w.lastOpenedAt).toLocaleString():"Not opened from Manager yet";
 return '<article class="worker-card"><div class="worker-card-top"><div class="worker-avatar">'+esc(w.name.slice(0,1).toUpperCase())+'</div><span class="worker-state '+(validUrl?"configured":"not-configured")+'">'+status+'</span></div><h3>'+esc(w.name)+'</h3><p><b>'+esc(w.role||"AI worker")+'</b><br>Provider: '+esc(w.provider||"Not set")+'<br>Sign-in context: '+session+'<br>'+esc(w.notes||"Manual AI chat profile")+'</p><small class="worker-last-open">'+last+'</small><div class="card-actions">'+(validUrl?'<button class="primary" data-action="open-worker-chat" data-id="'+w.id+'">Open chat ↗</button><button class="secondary" data-action="copy-worker-chat-url" data-id="'+w.id+'">Copy link</button>':'')+'<button class="secondary" data-action="edit-worker" data-id="'+w.id+'">'+(validUrl?"Edit profile":"Set up account")+'</button><button class="secondary" data-action="worker-prompt" data-id="'+w.id+'">Worker instructions</button></div></article>'
}
function memoryCard(m){return '<article class="memory-card"><span class="memory-type">'+esc(m.category||"General")+'</span><h3>'+esc(m.title)+'</h3><p>'+esc(m.body)+'</p><div class="card-actions"><button class="secondary" data-action="edit-memory" data-id="'+m.id+'">Edit</button><button class="mini-btn" data-action="delete-memory" data-id="'+m.id+'">Delete</button></div></article>'}
function fileRow(f){return '<div class="file-row"><span>▧</span><div class="file-meta"><b>'+esc(f.name)+'</b><small>'+formatBytes(f.size)+' · '+new Date(f.added).toLocaleDateString()+'</small></div><button class="mini-btn" data-action="download-file" data-id="'+f.id+'">↓</button><button class="mini-btn" data-action="delete-file" data-id="'+f.id+'">✕</button></div>'}
function formatBytes(n){if(n<1024)return n+" B";if(n<1048576)return (n/1024).toFixed(1)+" KB";return (n/1048576).toFixed(1)+" MB"}
function openModal(title,kicker,html){$("#modal-title").textContent=title;$("#modal-kicker").textContent=kicker||"WORKSPACE";$("#modal-content").innerHTML=html;$("#modal").hidden=false;document.body.style.overflow="hidden"}
function closeModal(){$("#modal").hidden=true;document.body.style.overflow=""}
function workerOptions(selected){return state.workers.map(w=>'<option value="'+w.id+'" '+(w.id===selected?"selected":"")+'>'+esc(w.name)+'</option>').join("")}
function taskForm(t={}){openModal(t.id?"Edit task":"New task","TASK DETAILS",'<form id="task-form"><div class="field"><label for="task-title">Task title *</label><input id="task-title" name="title" required maxlength="120" value="'+esc(t.title||"")+'" placeholder="What needs to be done?"></div><div class="field"><label for="task-desc">Description and expected result</label><textarea id="task-desc" name="description" placeholder="Add requirements, constraints and definition of done">'+esc(t.description||"")+'</textarea></div><div class="field"><label>Assigned AI worker</label><select name="workerId"><option value="">Unassigned</option>'+workerOptions(t.workerId)+'</select></div><div class="field"><label>Status</label><select name="status">'+["backlog","in_progress","blocked","done"].map(s=>'<option value="'+s+'" '+((t.status||"backlog")===s?"selected":"")+'>'+statusLabel(s)+'</option>').join("")+'</select></div><div class="field"><label>Priority</label><select name="priority">'+["Low","Normal","High","Urgent"].map(s=>'<option '+((t.priority||"Normal")===s?"selected":"")+'>'+s+'</option>').join("")+'</select></div><div class="field"><label>Due date (optional)</label><input name="dueDate" type="date" value="'+esc(t.dueDate||"")+'"></div><div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button class="primary" type="submit">Save task</button></div></form>');$("#task-form").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),now=Date.now(),obj={id:t.id||uid(),title:fd.get("title").trim(),description:fd.get("description").trim(),workerId:fd.get("workerId"),status:fd.get("status"),priority:fd.get("priority"),dueDate:fd.get("dueDate"),updated:now,created:t.created||now};if(t.id)state.tasks=state.tasks.map(x=>x.id===t.id?obj:x);else state.tasks.unshift(obj);await persist();closeModal();render();toast("Task saved")}}
function memoryForm(m={}){openModal(m.id?"Edit memory":"Add memory","PROJECT CONTEXT",'<form id="memory-form"><div class="field"><label>Title *</label><input name="title" required maxlength="100" value="'+esc(m.title||"")+'" placeholder="e.g. Target platform"></div><div class="field"><label>Category</label><select name="category">'+["Goal","Decision","Technical","Constraint","Instruction","General"].map(c=>'<option '+((m.category||"General")===c?"selected":"")+'>'+c+'</option>').join("")+'</select></div><div class="field"><label>Note *</label><textarea name="body" required placeholder="Write the important context...">'+esc(m.body||"")+'</textarea></div><div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button class="primary">Save note</button></div></form>');$("#memory-form").onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),obj={id:m.id||uid(),title:fd.get("title").trim(),category:fd.get("category"),body:fd.get("body").trim(),updated:Date.now()};if(m.id)state.memory=state.memory.map(x=>x.id===m.id?obj:x);else state.memory.unshift(obj);await persist();closeModal();render();toast("Memory saved")}}
function providerLoginUrl(provider){return ({Claude:"https://claude.ai/new",ChatGPT:"https://chatgpt.com/",Gemini:"https://gemini.google.com/app","Microsoft Copilot":"https://copilot.microsoft.com/"})[provider]||"https://www.google.com/"}
function workerForm(w){
 openModal("Edit worker account","FOUR-ACCOUNT SETUP",'<form id="worker-form"><div class="field"><label>Account / worker name</label><input name="name" required maxlength="50" value="'+esc(w.name)+'"></div><div class="field"><label>AI provider</label><select name="provider" id="worker-provider">'+["Claude","ChatGPT","Gemini","Microsoft Copilot","Other"].map(x=>'<option '+((w.provider||"Claude")===x?"selected":"")+'>'+x+'</option>').join("")+'</select><p class="tiny muted">Step 1: sign in to this provider in the app or browser you want to use.</p><a class="secondary" id="worker-login-link" href="'+providerLoginUrl(w.provider||"Claude")+'" target="_blank" rel="noopener noreferrer">Open provider sign-in ↗</a></div><div class="field"><label>Role</label><input name="role" maxlength="60" value="'+esc(w.role||"")+'"></div><div class="field"><label>Chat URL (HTTPS only)</label><input name="chatUrl" type="url" inputmode="url" value="'+esc(w.chatUrl||"")+'" placeholder="https://claude.ai/..."></div><div class="field"><label>Where are you signed in to this account?</label><select name="sessionLabel">'+["Claude app","Chrome","Brave","Firefox","Microsoft Edge","Samsung Internet","Other browser / app","Not set"].map(x=>'<option '+((w.sessionLabel||"Not set")===x?"selected":"")+'>'+x+'</option>').join("")+'</select></div><div class="notice">Step 2: after signing in, open a new chat in that same app/browser and paste its HTTPS address into Chat URL above. Step 3: select the same app/browser below. The Manager never asks for or stores your password, OTP or login cookie, and it cannot switch accounts. Different slots need separate browser/app login sessions; separate tabs in one browser usually share the same login.</div><div class="field"><label>Instructions / specialty</label><textarea name="notes">'+esc(w.notes||"")+'</textarea></div><div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button class="primary">Save account slot</button></div></form>');
 const providerSelect=$("#worker-provider"),loginLink=$("#worker-login-link");if(providerSelect&&loginLink)providerSelect.addEventListener("change",()=>{loginLink.href=providerLoginUrl(providerSelect.value)});
 $("#worker-form").onsubmit=async e=>{
  e.preventDefault();
  const fd=new FormData(e.target),url=fd.get("chatUrl").trim();
  if(url){try{if(new URL(url).protocol!=="https:")throw new Error("Use HTTPS only")}catch(error){toast("Chat URL must be a valid HTTPS link.");return}}
  state.workers=state.workers.map(x=>x.id===w.id?{...x,name:fd.get("name").trim(),provider:fd.get("provider"),role:fd.get("role").trim(),chatUrl:url,sessionLabel:fd.get("sessionLabel")==="Not set"?"":fd.get("sessionLabel"),notes:fd.get("notes").trim()}:x);
  const ok=await persist();if(!ok)return;closeModal();render();toast("Account slot saved");
 };
}
function buildHandover(t,memoryIds){
 const worker=state.workers.find(w=>w.id===t.workerId);
 const notes=state.memory.filter(m=>memoryIds.includes(m.id)).map(m=>"["+m.category+"] "+m.title+": "+m.body).join("\n\n");
 const files=state.files.map(f=>"- "+f.name+" ("+formatBytes(f.size)+")").join("\n");
 return [
 "You are continuing a task inside the project \""+activeProject().name+"\".",
 "PROJECT DESCRIPTION: "+(activeProject().description||"Not specified"),
 "",
 "WORKER: "+(worker?.name||"AI assistant")+" — "+(worker?.role||"General"),
 "AI PROVIDER: "+(worker?.provider||"Not set"),
 "AI CHAT URL: "+(worker?.chatUrl||"Not saved"),
 "TASK: "+t.title,
 "STATUS: "+statusLabel(t.status),
 "PRIORITY: "+(t.priority||"Normal"),
 "DUE DATE: "+(t.dueDate||"Not set"),
 "",
 "TASK DESCRIPTION:",
 t.description||"No additional description supplied.",
 "",
 "SELECTED PROJECT MEMORY:",
 notes||"No memory notes selected.",
 "",
 "PROJECT FILES AVAILABLE IN THE APP:",
 files||"No files saved.",
 "Note: File names are listed only. Attach the actual files manually in the receiving AI chat.",
 "",
 "WORK RULES:",
 "1. Inspect the supplied files and current state before making changes.",
 "2. Preserve existing project structure and working code; do not replace it with a blank template.",
 "3. State what you verified, what remains and any blockers.",
 "4. Make changes in small, testable steps. Do not claim tests passed unless run.",
 "5. At the end, report changed files, verification, remaining work and next action.",
 "6. Return a concise response summary so the project owner can save it in this history.",
 "",
 "Begin by summarizing your understanding and then proceed with the task."
 ].join("\n");
}
function openWorkerChatLink(w){
 try{const url=new URL(w?.chatUrl||"");if(url.protocol!=="https:")return false;const link=document.createElement("a");link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.hidden=true;document.body.append(link);link.click();link.remove();return true}catch{return false}
}
async function saveHandover(t,memoryIds,openChat=false){
 const worker=state.workers.find(w=>w.id===t.workerId);
 if(openChat&&!openWorkerChatLink(worker)){toast("Set a valid HTTPS chat link for this task's worker first.");return}
 const prompt=buildHandover(t,memoryIds);
 state.history.unshift({id:uid(),taskId:t.id,taskTitle:t.title,workerId:t.workerId,prompt,memoryIds,created:Date.now(),sentAt:openChat?Date.now():null,returnedAt:null,responseSummary:""});
 if(openChat&&worker)state.workers=state.workers.map(w=>w.id===worker.id?{...w,lastOpenedAt:Date.now()}:w);
 const saved=await persist();
 await copyText(prompt);
 closeModal();render();
 toast(saved?(openChat?"Handover saved, copied and chat opened":"Handover saved and copied"):"Handover copied, but local save failed. Export a backup and check storage.");
}
function handoverDialog(t){
 const boxes=state.memory.map(m=>'<label class="memory-check"><input type="checkbox" name="memoryIds" value="'+esc(m.id)+'" checked><span><b>'+esc(m.title)+'</b><small>'+esc(m.category||"General")+'</small></span></label>').join("");
 const worker=state.workers.find(w=>w.id===t.workerId);
 const canOpen=(()=>{try{return new URL(worker?.chatUrl||"").protocol==="https:"}catch{return false}})();
 openModal("Prepare handover","CHOOSE PROJECT CONTEXT",'<form id="handover-form"><p class="muted">Select only the memory notes this task needs. File names are listed in the prompt, but attach actual files manually in the AI chat.</p><div class="handover-memory">'+(boxes||'<p class="muted">No saved memory notes.</p>')+'</div><div class="field"><label for="handover-preview">Generated handover prompt</label><textarea id="handover-preview" rows="12" readonly></textarea></div><div class="form-actions"><button type="button" class="secondary" data-action="copy-handover-preview">Copy preview</button><button class="primary" type="submit">Save handover + copy</button>'+(canOpen?'<button class="secondary" type="button" id="handover-open-worker">Save + copy + open worker</button>':'')+'</div></form>');
 const update=()=>{$("#handover-preview").value=buildHandover(t,$$("#handover-form [name=memoryIds]:checked").map(x=>x.value))};
 $("#handover-form").addEventListener("change",update);
 $("#handover-form").onsubmit=async e=>{e.preventDefault();const memoryIds=$$("#handover-form [name=memoryIds]:checked").map(x=>x.value);await saveHandover(t,memoryIds,false)};
 const openButton=$("#handover-open-worker");if(openButton)openButton.addEventListener("click",async()=>{const memoryIds=$$("#handover-form [name=memoryIds]:checked").map(x=>x.value);await saveHandover(t,memoryIds,true)});
 update();
}
function responseForm(h){
 openModal("Save AI response","HANDOVER RETURN",'<form id="response-form"><p class="muted">Paste the useful response from the receiving AI chat. It will stay in this project and be included in backups.</p><div class="field"><label for="response-summary">AI response / completion notes *</label><textarea id="response-summary" name="summary" required rows="9" maxlength="12000" placeholder="Paste the response, changed files, test results and remaining issues...">'+esc(h.responseSummary||"")+'</textarea></div><div class="form-actions"><button type="button" class="secondary" data-action="close">Cancel</button><button class="primary">Save response</button></div></form>');
 $("#response-form").onsubmit=async e=>{e.preventDefault();h.responseSummary=new FormData(e.target).get("summary").trim();h.returnedAt=Date.now();await persist();closeModal();render();toast("AI response saved")};
}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast("Copied to clipboard")}catch{const ta=document.createElement("textarea");ta.value=text;document.body.append(ta);ta.select();document.execCommand("copy");ta.remove();toast("Copied")}}
function workerPrompt(w){copyText("You are "+w.name+", provider: "+(w.provider||"Not set")+", role: "+w.role+".\nProject: "+activeProject().name+".\nProject description: "+(activeProject().description||"Not specified")+"\nChat URL: "+(w.chatUrl||"Not saved")+"\nSpecialty and instructions: "+w.notes+"\nWork only on the task assigned in the handover. Inspect context before changing files, preserve existing work, verify changes, and report exact completion and blockers.")}
function download(name,blob){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function settings(){
 const cfg=readCloudConfig();
 const configUrl=cfg?.url||"", configKey=cfg?.key||"";
 openModal("Account, Cloud Sync & Backup","ACCOUNT SETTINGS",'<h3>1. Connect your private cloud project</h3><p class="muted">Create a free Supabase project, run the <a href="https://github.com/shikharkashyap108-dev/Ultra-AI-Team-Manager/blob/main/supabase/migrations/202612180001_user_workspaces.sql" target="_blank" rel="noopener">database setup SQL</a>, then paste its Project URL and publishable key here. Never paste a service-role or secret key. <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">Open Supabase Dashboard ↗</a></p><form id="cloud-config-form"><div class="field"><label for="cloud-url">Supabase Project URL</label><input id="cloud-url" name="url" type="url" required placeholder="https://your-project.supabase.co" value="'+esc(configUrl)+'"></div><div class="field"><label for="cloud-publishable-key">Publishable key (or legacy anon key)</label><input id="cloud-publishable-key" name="key" type="password" required autocomplete="off" placeholder="sb_publishable_..." value="'+esc(configKey)+'"></div><div class="card-actions"><button class="primary" type="submit">Save cloud connection</button><button class="secondary" type="button" data-cloud-action="clear-config">Clear connection</button></div></form><div class="notice" id="cloud-status">Checking cloud connection…</div><hr style="border-color:#34415a;margin:20px 0"><h3>2. Create your app account / sign in</h3><p class="muted">Use an email and password for Ultra AI Team Manager. This is separate from Claude or other AI chat accounts.</p><div class="field"><label for="cloud-email">Email</label><input id="cloud-email" type="email" autocomplete="username" placeholder="you@example.com"></div><div class="field"><label for="cloud-password">Password</label><input id="cloud-password" type="password" autocomplete="current-password" minlength="8" placeholder="At least 8 characters"></div><div class="field"><label for="cloud-new-password">New password (for reset link)</label><input id="cloud-new-password" type="password" autocomplete="new-password" minlength="8" placeholder="Set a new password after opening reset email"></div><div class="card-actions"><button class="primary" type="button" data-cloud-action="signup">Create account</button><button class="secondary" type="button" data-cloud-action="signin">Sign in</button><button class="secondary" type="button" data-cloud-action="reset-password">Reset password</button><button class="secondary" type="button" data-cloud-action="signout">Sign out</button><button class="secondary" type="button" data-cloud-action="update-password">Save new password</button></div><hr style="border-color:#34415a;margin:20px 0"><h3>3. Cloud workspace sync</h3><p class="muted">Sync stores projects, tasks, memory, workers and handover history. File bytes remain on this device in this release. First sync requires a deliberate choice so local data is not silently overwritten.</p><div class="card-actions"><button class="primary" type="button" data-cloud-action="sync">Sync now</button><button class="secondary" type="button" data-cloud-action="upload-local">Upload this device to cloud</button><button class="secondary" type="button" data-cloud-action="restore-cloud">Restore cloud to this device</button></div><p class="hint">If a revision conflict is detected, syncing stops rather than overwriting another device’s newer data. Make a backup before restoring.</p><hr style="border-color:#34415a;margin:20px 0"><h3>Local backup & storage</h3><p class="muted">Export regularly, especially before changing phones.</p><div class="card-actions"><button class="primary" data-action="export">↓ Export full backup</button><button class="secondary" data-action="import">↑ Import backup</button><input type="file" id="backup-input" accept="application/json,.json" hidden></div><p class="muted" id="storage-info">Checking browser storage…</p><button type="button" class="secondary" data-action="request-persistence">Request safer local storage</button><hr style="border-color:#34415a;margin:20px 0"><p class="muted">AI provider API connections are a separate phase. Provider secrets must stay on a trusted server/Edge Function, never in browser storage or GitHub source. Consumer chat accounts are not connected by entering their website passwords here.</p>');
 refreshStorageInfo();
 refreshCloudStatus();
}
async function refreshCloudStatus(message=""){
 const el=$("#cloud-status");if(!el)return;
 const cfg=readCloudConfig();
 if(!cfg){el.textContent=message||"Not connected. Add Supabase Project URL and publishable key to enable account login.";return}
 try{
  const user=await getCloudUser();
  el.textContent=message||(user?"Signed in as "+user.email+". Cloud workspace is ready. Use Sync now or choose a first-sync direction.":"Cloud project configured. No app account is signed in yet.");
 }catch(error){el.textContent=message||("Cloud connection not ready: "+error.message)}
}
function cloudPayload(){
 const projectData={};
 for(const [id,data] of Object.entries(state.projectData||{})){
  projectData[id]={tasks:Array.isArray(data.tasks)?data.tasks:[],memory:Array.isArray(data.memory)?data.memory:[],history:Array.isArray(data.history)?data.history:[]};
 }
 return {schemaVersion:1,projects:state.projects,currentProjectId:state.currentProjectId,workers:state.workers,projectData};
}
function applyCloudPayload(payload){
 if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.projects)||!payload.projects.length||!payload.projectData||typeof payload.projectData!=="object"||!Array.isArray(payload.workers))
  throw new Error("Cloud backup has an unsupported or invalid format.");
 const localData=state.projectData;
 const nextData={};
 for(const p of payload.projects){
  if(!p||typeof p.id!=="string"||typeof p.name!=="string")throw new Error("Cloud project data is invalid.");
  const remote=payload.projectData[p.id]||{};
  nextData[p.id]={tasks:Array.isArray(remote.tasks)?remote.tasks:[],memory:Array.isArray(remote.memory)?remote.memory:[],history:Array.isArray(remote.history)?remote.history:[],files:Array.isArray(localData[p.id]?.files)?localData[p.id].files:[]};
 }
 state.projects=payload.projects;
 state.projectData=nextData;
 state.workers=payload.workers;
 state.currentProjectId=payload.currentProjectId;
 if(!state.projects.some(p=>p.id===state.currentProjectId&&!p.archived))state.currentProjectId=state.projects.find(p=>!p.archived)?.id||state.projects[0].id;
 ensureProjectData(state.currentProjectId);
}
async function requireCloudUser(){
 const user=await getCloudUser();
 if(!user)throw new Error("Sign in to your Ultra AI Team Manager account first.");
 return user;
}
async function cloudSyncNow(){
 const user=await requireCloudUser();
 const remote=await readRemoteWorkspace(user.id);
 const base=lastSyncedRevision(user.id);
 if(!remote){
  if(base!==null)throw new Error("Cloud workspace is missing. No automatic overwrite was attempted.");
  const saved=await writeRemoteWorkspace(cloudPayload(),0);
  if(!saved)throw new Error("Another device created a cloud workspace at the same time. Reload cloud status and resolve the first sync.");
  saveSyncedRevision(user.id,saved.revision);
  toast("First local workspace uploaded to cloud.");
  await refreshCloudStatus("Cloud synced. Revision "+saved.revision+".");
  return;
 }
 if(base===null){
  await refreshCloudStatus("Cloud data already exists (revision "+remote.revision+"). Choose Restore cloud to this device or Upload this device to cloud. No data was overwritten.");
  return;
 }
 if(remote.revision!==base){
  await refreshCloudStatus("Sync paused: cloud revision changed from "+base+" to "+remote.revision+". Choose Restore or review/back up before uploading.");
  return;
 }
 const saved=await writeRemoteWorkspace(cloudPayload(),remote.revision);
 if(!saved)throw new Error("Revision conflict: another device changed the cloud workspace. Your local data is still safe.");
 saveSyncedRevision(user.id,saved.revision);
 await refreshCloudStatus("Sync complete. Cloud revision "+saved.revision+".");
 toast("Cloud sync completed.");
}
async function uploadLocalToCloud(){
 const user=await requireCloudUser();
 const remote=await readRemoteWorkspace(user.id);
 if(remote&&!confirm("This will replace the current cloud workspace (revision "+remote.revision+") with the data on this device. Continue only if this device has the version you want to keep."))return;
 if(!remote&&!confirm("Upload this device's workspace as your first cloud backup?"))return;
 const expected=remote?.revision||0;
 const saved=await writeRemoteWorkspace(cloudPayload(),expected);
 if(!saved)throw new Error("Cloud changed on another device. Upload stopped; refresh and resolve the conflict first.");
 saveSyncedRevision(user.id,saved.revision);
 await refreshCloudStatus("This device was uploaded. Cloud revision "+saved.revision+".");
 toast("Local workspace uploaded to cloud.");
}
async function restoreCloudToDevice(){
 const user=await requireCloudUser();
 const remote=await readRemoteWorkspace(user.id);
 if(!remote)throw new Error("No cloud workspace exists for this account yet.");
 if(!confirm("Replace this device's projects, tasks, memory and handover history with cloud revision "+remote.revision+"? Local file attachments stay on this device. Export a backup first if you need the current local data."))return;
 applyCloudPayload(remote.payload);
 await persist();
 saveSyncedRevision(user.id,remote.revision);
 render();
 await refreshCloudStatus("Cloud revision "+remote.revision+" restored to this device.");
 toast("Cloud workspace restored.");
}
async function handleCloudAction(action,button){
 const email=$("#cloud-email")?.value.trim()||"";
 const password=$("#cloud-password")?.value||"";
 try{
  if(action==="save-config"){
   const fd=new FormData($("#cloud-config-form"));
   saveCloudConfig(fd.get("url"),fd.get("key"));
   await refreshCloudStatus("Cloud project connection saved on this device.");
   return;
  }
  if(action==="clear-config"){
   if(!confirm("Clear this device's Supabase connection settings? Local projects and backups will remain."))return;
   try{await cloudSignOut()}catch{}const {clearCloudConfig}=await import("./cloud.js");clearCloudConfig();await refreshCloudStatus("Cloud connection cleared on this device.");return;
  }
  if(action==="signup"){
   if(password.length<8)throw new Error("Use a password with at least 8 characters.");
   const {data,error}=await cloudSignUp(email,password,location.origin+location.pathname);
   if(error)throw error;
   $("#cloud-password").value="";
   await refreshCloudStatus(data.session?"Account created and signed in.":"Account created. Check your email and confirm the address before signing in.");
   toast(data.session?"Account created.":"Check your email to confirm the new account.");
   return;
  }
  if(action==="signin"){
   const {data,error}=await cloudSignIn(email,password);
   if(error)throw error;
   $("#cloud-password").value="";
   await refreshCloudStatus("Signed in as "+data.user.email+". Choose sync or first-sync direction.");
   toast("Signed in.");
   return;
  }
  if(action==="signout"){
   await cloudSignOut();
   await refreshCloudStatus("Signed out. Local workspace remains available on this device.");
   toast("Signed out. Local data was not deleted.");
   return;
  }
  if(action==="reset-password"){
   if(!email)throw new Error("Enter your account email first.");
   const {error}=await sendPasswordReset(email,location.origin+location.pathname);
   if(error)throw error;
   toast("Password reset email requested. Check your inbox.");
   return;
  }
  if(action==="update-password"){
   const nextPassword=$("#cloud-new-password")?.value||"";
   if(nextPassword.length<8)throw new Error("New password must contain at least 8 characters.");
   const {error}=await cloudUpdatePassword(nextPassword);
   if(error)throw error;
   $("#cloud-new-password").value="";
   toast("Account password updated.");
   await refreshCloudStatus("Password updated successfully.");
   return;
  }
  if(action==="sync"){await cloudSyncNow();return}
  if(action==="upload-local"){await uploadLocalToCloud();return}
  if(action==="restore-cloud"){await restoreCloudToDevice();return}
 }catch(error){
  console.error("Cloud action failed",error);
  await refreshCloudStatus(error.message||"Cloud action failed.");
  toast(error.message||"Cloud action failed.");
 }finally{
  if(button)button.disabled=false;
 }
}
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-cloud-action]");
 if(!button)return;
 e.preventDefault();
 if(button.dataset.cloudAction==="save-config"){
  $("#cloud-config-form").requestSubmit();
  return;
 }
 button.disabled=true;
 handleCloudAction(button.dataset.cloudAction,button);
});
document.addEventListener("submit",e=>{
 if(e.target.id!=="cloud-config-form")return;
 e.preventDefault();
 const button=e.target.querySelector('button[type="submit"]');
 if(button)button.disabled=true;
 handleCloudAction("save-config",button);
});
async function exportBackup(){const data={app:"Ultra AI Team Manager",version:3,exportedAt:new Date().toISOString(),projects:state.projects,currentProjectId:state.currentProjectId,workers:state.workers,projectData:state.projectData};download("ultra-ai-team-manager-backup.json",new Blob([JSON.stringify(data)],{type:"application/json"}));toast("All projects backed up")}
async function importBackup(file){
 try{
  const data=JSON.parse(await file.text());
  if(data.app!=="Ultra AI Team Manager")throw new Error("Not an Ultra AI Team Manager backup");
  if(!confirm("Replace all current workspace data with this backup? A safety backup of the current workspace will be downloaded first."))return;
  // Preserve the current workspace before any destructive restore. If backup export fails,
  // stop the import rather than risking the only local copy.
  await exportBackup();
  if(data.version>=2&&Array.isArray(data.projects)&&data.projects.length>0&&data.projectData&&typeof data.projectData==="object"&&Array.isArray(data.workers)&&data.projects.every(p=>p&&typeof p.id==="string"&&typeof p.name==="string")){
   state.projects=data.projects;state.projectData=data.projectData;state.workers=data.workers;
   state.currentProjectId=data.currentProjectId||state.projects.find(p=>!p.archived)?.id;
   if(!state.projects.some(p=>p.id===state.currentProjectId&&!p.archived))state.currentProjectId=state.projects.find(p=>!p.archived)?.id||state.projects[0]?.id;
   ensureProjectData(state.currentProjectId);
  }else if(Array.isArray(data.tasks)&&Array.isArray(data.workers)&&Array.isArray(data.memory)&&Array.isArray(data.files)){
   const p={id:uid(),name:"Imported V1 Project",description:"Migrated from a single-project V1 backup",created:Date.now(),archived:false};
   state.projects=[p];state.currentProjectId=p.id;state.workers=data.workers;state.projectData={[p.id]:{tasks:data.tasks,memory:data.memory,files:data.files,history:[]}};
  }else throw new Error("Unsupported or invalid backup version");
  await persist();closeModal();render();toast("Backup restored");
 }catch(e){toast("Import failed: "+e.message)}
}
async function addFiles(list){for(const f of list){if(f.size>5*1024*1024){toast(f.name+" is over 5 MB; skipped");continue}const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});state.files.unshift({id:uid(),name:f.name,size:f.size,type:f.type,data,added:Date.now()})}await persist();render();toast("Files added to this device")}
document.addEventListener("click",async e=>{const view=e.target.closest("[data-view]");if(view){showView(view.dataset.view);return}const filter=e.target.closest("[data-filter]");if(filter){state.filter=filter.dataset.filter;$$("[data-filter]").forEach(b=>b.classList.toggle("active",b===filter));render();return}const b=e.target.closest("[data-action]");if(!b)return;const id=b.dataset.id;
switch(b.dataset.action){case"new-project":projectForm();break;case"manage-projects":manageProjects();break;case"edit-project":{const p=state.projects.find(x=>x.id===id);if(p)projectForm(p);break}case"switch-project":switchProject(id);break;case"archive-project":archiveProject(id);break;case"restore-project":{const p=state.projects.find(x=>x.id===id);if(p){p.archived=false;persist().then(()=>{manageProjects();render();toast("Project restored")})}break}case"copy-history":{const h=state.history.find(x=>x.id===id);if(h)copyText(h.prompt);break}case"save-response":{const h=state.history.find(x=>x.id===id);if(h)responseForm(h);break}case"mark-returned":{const h=state.history.find(x=>x.id===id);if(h){h.returnedAt=Date.now();await persist();render();toast("Marked as returned")}break}case"delete-history":if(confirm("Delete this handover history item?")){state.history=state.history.filter(x=>x.id!==id);await persist();render()}break;case"new-task":taskForm();break;case"edit-task":{const t=state.tasks.find(x=>x.id===id);if(t)taskForm(t);break}case"delete-task":{const t=state.tasks.find(x=>x.id===id);if(t&&confirm("Delete task \""+t.title+"\"? Related handover history will remain.")){state.tasks=state.tasks.filter(x=>x.id!==id);await persist();render();toast("Task deleted")}break}case"handover":{const t=state.tasks.find(x=>x.id===id);if(t)handoverDialog(t);break}case"new-memory":memoryForm();break;case"edit-memory":{const m=state.memory.find(x=>x.id===id);if(m)memoryForm(m);break}case"delete-memory":if(confirm("Delete this memory note?")){state.memory=state.memory.filter(x=>x.id!==id);await persist();render();toast("Memory deleted")}break;case"configure-next-worker":{const w=state.workers.find(x=>{try{return new URL(x.chatUrl).protocol!=="https:"}catch{return true}})||state.workers[0];if(w)workerForm(w);break}case"edit-worker":{const w=state.workers.find(x=>x.id===id);if(w)workerForm(w);break}case"copy-worker-chat-url":{const w=state.workers.find(x=>x.id===id);if(w?.chatUrl)copyText(w.chatUrl);break}case"open-worker-chat":{const w=state.workers.find(x=>x.id===id);if(w){if(!openWorkerChatLink(w)){toast("This worker has an invalid chat URL.");break}state.workers=state.workers.map(x=>x.id===id?{...x,lastOpenedAt:Date.now()}:x);await persist();render()}break}case"worker-prompt":{const w=state.workers.find(x=>x.id===id);if(w)workerPrompt(w);break}case"settings":settings();break;case"close":closeModal();break;case"upload":$("#file-input").click();break;case"download-file":{const f=state.files.find(x=>x.id===id);if(f){const a=document.createElement("a");a.href=f.data;a.download=f.name;a.click()}break}case"delete-file":if(confirm("Delete this local file?")){state.files=state.files.filter(x=>x.id!==id);await persist();render()}break;case"export":await exportBackup();break;case"import":$("#backup-input").click();break;case"request-persistence":{if(navigator.storage?.persist){const granted=await navigator.storage.persist();toast(granted?"Browser storage protection granted":"Browser did not grant persistent storage");refreshStorageInfo()}else toast("Persistent storage is not supported in this browser");break}case"copy-handover-preview":{const preview=$("#handover-preview");if(preview)copyText(preview.value);break}}
});
$("#file-input").addEventListener("change",e=>addFiles(e.target.files));
document.addEventListener("change",e=>{if(e.target.id==="backup-input"&&e.target.files[0]){if(e.target.files[0].size>25*1024*1024){toast("Backup is over 25 MB");return}importBackup(e.target.files[0])}if(e.target.id==="task-sort"){state.sort=e.target.value;render()}});$("#task-search").addEventListener("input",e=>{state.search=e.target.value;render()});
$("#dropzone").addEventListener("dragover",e=>{e.preventDefault();$("#dropzone").style.borderColor="#9aa9ff"});
$("#dropzone").addEventListener("dragleave",()=>$("#dropzone").style.borderColor="");
$("#dropzone").addEventListener("drop",e=>{e.preventDefault();$("#dropzone").style.borderColor="";addFiles(e.dataTransfer.files)});
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#modal").hidden)closeModal()});
$("#project-select").addEventListener("change",e=>switchProject(e.target.value));
async function start(){const data=await loadWorkspace();state.projects=data.projects;state.currentProjectId=data.currentProjectId;state.projectData=data.projectData;state.workers=data.workers||defaultWorkers();ensureProjectData(state.currentProjectId);await persist();render();if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});try{if(!localStorage.getItem("uwtm-welcome")){localStorage.setItem("uwtm-welcome","1");setTimeout(()=>toast("Welcome. Create a project or start your first task."),400)}}catch{}}
start().catch(error=>{console.error(error);const content=$(".content");if(content)content.innerHTML='<div class="notice">The workspace could not start. Refresh the page and try again. Details: '+esc(error.message||error)+'</div>'});
