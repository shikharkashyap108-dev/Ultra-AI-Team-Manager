const CONFIG_KEY = "uwtm:cloud-config";
const REVISION_PREFIX = "uwtm:cloud-revision:";
let clientPromise = null;

export function readCloudConfig(){
  try { return JSON.parse(localStorage.getItem(CONFIG_KEY) || "null"); }
  catch { return null; }
}

export function validateCloudConfig(url,key){
  if(!url || !key) return "Enter both the Supabase Project URL and publishable key.";
  let parsed;
  try { parsed = new URL(url); } catch { return "Project URL is not a valid URL."; }
  if(parsed.protocol !== "https:" || parsed.pathname !== "/" || parsed.search || parsed.hash)
    return "Use the HTTPS project URL only, without a path or query string.";
  const lowered=key.toLowerCase();
  if(lowered.startsWith("sb_secret_") || lowered.includes("service_role"))
    return "This is a secret/service-role key. Never put it in a browser app. Use the publishable key.";
  try{
    const part=key.split(".")[1];
    if(part){
      const decoded=JSON.parse(atob(part.replace(/-/g,"+").replace(/_/g,"/")));
      if(decoded.role==="service_role") return "Service-role keys are not safe in a browser. Use the publishable key.";
    }
  }catch{}
  return null;
}

export function saveCloudConfig(url,key){
  const cleanUrl=url.trim().replace(/\/+$/,"");
  const cleanKey=key.trim();
  const error=validateCloudConfig(cleanUrl,cleanKey);
  if(error) throw new Error(error);
  localStorage.setItem(CONFIG_KEY,JSON.stringify({url:cleanUrl,key:cleanKey}));
  clientPromise=null;
}

export function clearCloudConfig(){
  localStorage.removeItem(CONFIG_KEY);
  clientPromise=null;
}

export async function getCloudClient(){
  const config=readCloudConfig();
  if(!config) throw new Error("Cloud service is not configured. Add your Supabase Project URL and publishable key first.");
  if(!clientPromise){
    clientPromise=(async()=>{
      const {createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm");
      return createClient(config.url,config.key,{
        auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}
      });
    })().catch(error=>{clientPromise=null;throw new Error("Could not load the secure cloud client. Check your internet connection and try again. "+error.message)});
  }
  return clientPromise;
}

export async function getCloudUser(){
  const client=await getCloudClient();
  const {data,error}=await client.auth.getSession();
  if(error) throw error;
  return data?.session?.user || null;
}

export async function signUp(email,password,redirectTo){
  const client=await getCloudClient();
  return client.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:redirectTo}});
}
export async function signIn(email,password){
  const client=await getCloudClient();
  return client.auth.signInWithPassword({email:email.trim(),password});
}
export async function signOut(){
  const client=await getCloudClient();
  return client.auth.signOut();
}
export async function sendPasswordReset(email,redirectTo){
  const client=await getCloudClient();
  return client.auth.resetPasswordForEmail(email.trim(),{redirectTo});
}

export async function readRemoteWorkspace(userId){
  const client=await getCloudClient();
  const {data,error}=await client.from("user_workspaces")
    .select("revision,updated_at,payload")
    .eq("user_id",userId).maybeSingle();
  if(error) throw error;
  return data;
}

export function lastSyncedRevision(userId){
  try{
    const value=localStorage.getItem(REVISION_PREFIX+userId);
    return value===null?null:Number(value);
  }catch{return null}
}
export function saveSyncedRevision(userId,revision){
  localStorage.setItem(REVISION_PREFIX+userId,String(revision));
}

export async function writeRemoteWorkspace(payload,expectedRevision){
  const client=await getCloudClient();
  const {data,error}=await client.rpc("sync_my_workspace",{
    p_payload:payload,
    p_expected_revision:expectedRevision
  });
  if(error) throw error;
  const row=Array.isArray(data)?data[0]:data;
  if(!row) return null;
  return row;
}

export async function updatePassword(password){
  const client=await getCloudClient();
  return client.auth.updateUser({password});
}
