import React,{useEffect,useState} from 'react';import {Trash2} from 'lucide-react';import {api} from '../api';
export default function SaveDesign({data,onLoad}){
 const [name,setName]=useState('My room'),[id,setId]=useState(null),[rows,setRows]=useState([]),[msg,setMsg]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(null);
 const [user,setUser]=useState(()=>sessionStorage.getItem('baytify-token')&&sessionStorage.getItem('baytify-email'));
 const signOut=(text='Logged out.')=>{sessionStorage.removeItem('baytify-token');sessionStorage.removeItem('baytify-email');setUser(null);setRows([]);setId(null);setMsg({text,ok:true})};
 // Tokens last 1 hour: a 401 on any call means the session expired.
 const run=async(f,done)=>{setBusy(true);try{await f();if(done)setMsg({text:done,ok:true})}catch(e){if(e.status===401&&sessionStorage.getItem('baytify-email'))signOut('Your session expired. Please log in again.');else setMsg({text:e.message,ok:false})}finally{setBusy(false)}};
 const refresh=async()=>setRows((await api('/designs')).filter(r=>r.data.mode===data.mode));
 useEffect(()=>{if(user)run(refresh)},[]);
 const submit=e=>{e.preventDefault();const register=e.nativeEvent.submitter?.value==='register',address=email.trim().toLowerCase();run(async()=>{if(register)await api('/auth/register','POST',{email:address,password});sessionStorage.setItem('baytify-token',(await api('/auth/login','POST',{email:address,password})).token);sessionStorage.setItem('baytify-email',address);setUser(address);setPassword('');await refresh()},register?'Account created. You are logged in.':'Logged in.')};
 const save=()=>run(async()=>{const r=await api(id?'/designs/'+id:'/designs',id?'PUT':'POST',{name,data});setId(r.id);await refresh()},'Design saved.');
 const remove=r=>{setConfirm(null);run(async()=>{await api('/designs/'+r.id,'DELETE');if(id===r.id)setId(null);await refresh()},'Design deleted.')};
 return <section className="save-panel"><h3>Saved designs</h3>
 {user?<>
  <p className="small muted signed-in">Signed in as <b title={user}>{user}</b> <button type="button" className="link-button" onClick={()=>signOut()}>Log out</button></p>
  <label className="field">Design name<input className="form-control" value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></label>
  <div className="actions"><button type="button" className="btn btn-primary btn-sm" disabled={busy||!name.trim()} onClick={save}>{id?'Save changes':'Save design'}</button>{id&&<button type="button" className="btn btn-outline-primary btn-sm" disabled={busy} onClick={()=>{setId(null);setName((name+' copy').slice(0,100));setMsg({text:'Now editing a new copy. Save to keep it.',ok:true})}}>Save as new</button>}</div>
  {rows.length?<ul className="saved-list">{rows.map(r=><li key={r.id} className={r.id===id?'current':''}><span title={r.name}>{r.name}</span>{confirm===r.id?<><button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={()=>remove(r)}>Delete</button><button type="button" className="btn btn-light btn-sm" onClick={()=>setConfirm(null)}>Keep</button></>:<><button type="button" className="btn btn-outline-primary btn-sm" onClick={()=>{setId(r.id);setName(r.name);onLoad(r.data);setMsg({text:'Opened “'+r.name+'”.',ok:true})}}>Open</button><button type="button" className="btn btn-outline-danger btn-sm" aria-label={'Delete '+r.name} onClick={()=>setConfirm(r.id)}><Trash2 size={14}/></button></>}</li>)}</ul>:<p className="small muted mt-3 mb-0">No saved designs yet.</p>}
 </>:<form onSubmit={submit}>
  <p className="small muted">Log in to save your designs and use the AI assistant.</p>
  <label className="field">Email<input className="form-control" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
  <label className="field">Password<input className="form-control" type="password" autoComplete="current-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></label>
  <div className="actions"><button className="btn btn-primary btn-sm" value="login" disabled={busy}>Log in</button><button className="btn btn-outline-primary btn-sm" value="register" disabled={busy}>Create account</button></div>
 </form>}
 {msg&&<p role="status" className={'save-msg '+(msg.ok?'ok':'err')}>{msg.text}</p>}
 </section>}
