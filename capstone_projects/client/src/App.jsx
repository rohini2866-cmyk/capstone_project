import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, Link, useNavigate } from "react-router-dom";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const todayString = () => new Date().toLocaleDateString("en-CA");

function AuthPage({ mode, onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const submit = async (event) => {
    event.preventDefault(); setError("");
    try {
      const response = await fetch(`${API}/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message || "Request failed");
      if (!isRegister) onAuth(data); else navigate("/login");
    } catch (err) { setError(err.message); }
  };
  return <div className="auth-wrap"><form className="auth-card" onSubmit={submit}><div className="logo-mark">✚</div><h1>MediTrack</h1><p className="muted">Your daily medicine schedule, made simple.</p><h2>{isRegister ? "Create account" : "Welcome back"}</h2>
    {isRegister && <label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Enter your name" /></label>}
    <label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com" /></label>
    <label>Password<input type="password" minLength="6" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 6 characters" /></label>
    {error && <p className="error">{error}</p>}<button className="primary full">{isRegister ? "Create account" : "Login"}</button>
    <p className="switch">{isRegister ? "Already registered?" : "New to MediTrack?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Login" : "Create account"}</Link></p>
  </form></div>;
}

function Dashboard({ user, token, onLogout }) {
  const [medicines, setMedicines] = useState([]); const [clock, setClock] = useState(new Date()); const [query, setQuery] = useState(""); const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ medicineName:"", dosage:"", date:todayString(), time:"", notes:"" }); const [error,setError]=useState("");
  const headers = { "Content-Type":"application/json", Authorization:`Bearer ${token}` };
  const loadMedicines = async () => { const response=await fetch(`${API}/medicines`,{headers}); const data=await response.json(); if(response.ok)setMedicines(data); else setError(data.message||"Unable to load medicines"); };
  useEffect(()=>{loadMedicines(); const interval=setInterval(()=>setClock(new Date()),60000); return ()=>clearInterval(interval);},[]);
  const todays = useMemo(()=>medicines.filter(m=>new Date(m.date).toLocaleDateString("en-CA")===todayString()).sort((a,b)=>a.time.localeCompare(b.time)),[medicines]);
  const reminder = (m) => { if(m.status==="Taken")return "Taken"; const [h,min]=m.time.split(":").map(Number); const due=new Date(); due.setHours(h,min,0,0); const difference=due-clock; if(difference < -60000)return "Missed"; if(difference <= 60000)return "Due Now"; return "Upcoming"; };
  const counts={total:todays.length,due:todays.filter(m=>reminder(m)==="Due Now").length,upcoming:todays.filter(m=>reminder(m)==="Upcoming").length,missed:todays.filter(m=>reminder(m)==="Missed").length,taken:todays.filter(m=>m.status==="Taken").length};
  const saveMedicine=async e=>{e.preventDefault();setError("");try{const response=await fetch(`${API}/medicines${editing?`/${editing}`:""}`,{method:editing?"PUT":"POST",headers,body:JSON.stringify(form)});const data=await response.json();if(!response.ok)throw new Error(data.message||"Unable to save");setForm({medicineName:"",dosage:"",date:todayString(),time:"",notes:""});setEditing(null);await loadMedicines();}catch(err){setError(err.message);}};
  const editMedicine=m=>{setEditing(m._id);setForm({medicineName:m.medicineName,dosage:m.dosage,date:new Date(m.date).toLocaleDateString("en-CA"),time:m.time,notes:m.notes||""});};
  const removeMedicine=async id=>{if(!confirm("Delete this medicine?"))return;await fetch(`${API}/medicines/${id}`,{method:"DELETE",headers});loadMedicines();};
  const markTaken=async m=>{await fetch(`${API}/medicines/${m._id}`,{method:"PUT",headers,body:JSON.stringify({status:"Taken"})});loadMedicines();};
  const visible=todays.filter(m=>m.medicineName.toLowerCase().includes(query.toLowerCase()));
  return <div className="layout"><aside className="sidebar"><div className="brand"><span>✚</span><b>MediTrack</b></div><p className="menu-label">MENU</p><a className="side-link active" href="#dashboard">▦ Dashboard</a><a className="side-link" href="#medicine-form">＋ Add Medicine</a><div className="side-bottom"><div className="tip">💊<h3>Stay on track!</h3><p>Keep your sample medicine schedule organized.</p></div><button className="logout" onClick={onLogout}>↪ Logout</button></div></aside>
  <main className="main"><header className="topbar"><div><h2>Dashboard</h2><p>Medicine management overview</p></div><div className="user-chip"><span>{(user.name||"U").charAt(0).toUpperCase()}</span><div><b>{user.name}</b><small>Personal dashboard</small></div></div></header>
  <section className="hero"><div><small>YOUR HEALTH, YOUR PRIORITY</small><h1>Take care of yourself!</h1><p>Keep track of your daily medicine schedule.</p><a className="hero-button" href="#medicine-form">＋ Add New Medicine</a></div><div className="hero-art">💊</div></section>
  <section className="stats">{[["📋","Total Today",counts.total,""],["🔔","Due Now",counts.due,"orange"],["◷","Upcoming",counts.upcoming,"blue"],["⚠","Missed",counts.missed,"red"],[["✓"],"Taken",counts.taken,"green"]].map((s,i)=><article className="stat" key={i}><span>{Array.isArray(s[0])?s[0][0]:s[0]}</span><small>{s[1]}</small><b className={s[3]}>{s[2]}</b></article>)}</section>
  <section className="list-section" id="dashboard"><div className="section-head"><div><h2>Today's Medicines</h2><p>Your scheduled medicine list</p></div><input className="search" placeholder="Search medicine..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
  {error&&<p className="error">{error}</p>}{visible.length===0?<div className="empty">💊<h3>No medicines found</h3><p>Add a sample medicine to start your schedule.</p></div>:visible.map(m=><article className="medicine" key={m._id}><div className="pill-icon">💊</div><div className="med-name"><b>{m.medicineName}</b><span>{m.dosage}</span><small>{m.notes||"No additional notes"}</small></div><div className="med-time"><b>{m.time}</b><small>{new Date(m.date).toLocaleDateString()}</small></div><span className={`status ${reminder(m).toLowerCase().replace(" ","-")}`}>{reminder(m)}</span><div className="actions">{m.status!=="Taken"&&<button className="taken-btn" onClick={()=>markTaken(m)}>✓ Taken</button>}<button className="edit-btn" onClick={()=>editMedicine(m)}>Edit</button><button className="delete-btn" onClick={()=>removeMedicine(m._id)}>Delete</button></div></article>)}</section>
  <section className="form-panel" id="medicine-form"><div><h2>{editing?"Edit Medicine":"Add New Medicine"}</h2><p>Enter the sample medicine schedule details.</p></div><form onSubmit={saveMedicine}><label>Medicine name *<input required value={form.medicineName} onChange={e=>setForm({...form,medicineName:e.target.value})} placeholder="e.g. Vitamin C"/></label><label>Dosage *<input required value={form.dosage} onChange={e=>setForm({...form,dosage:e.target.value})} placeholder="e.g. 1 tablet"/></label><div className="form-row"><label>Date *<input type="date" required value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label><label>Time *<input type="time" required value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></label></div><label>Notes<input value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="e.g. After food"/></label><div className="form-actions"><button className="primary">{editing?"Update Medicine":"Save Medicine"}</button>{editing&&<button type="button" className="cancel" onClick={()=>{setEditing(null);setForm({medicineName:"",dosage:"",date:todayString(),time:"",notes:""});}}>Cancel</button>}</div></form></section>
  <footer>MediTrack © 2026 | Learning project only – not for real medical use</footer></main></div>;
}

function App(){const [auth,setAuth]=useState(()=>({token:localStorage.getItem("meditrack_token"),user:JSON.parse(localStorage.getItem("meditrack_user")||"null")}));const saveAuth=data=>{localStorage.setItem("meditrack_token",data.token);localStorage.setItem("meditrack_user",JSON.stringify(data.user));setAuth({token:data.token,user:data.user});};const logout=()=>{localStorage.removeItem("meditrack_token");localStorage.removeItem("meditrack_user");setAuth({token:null,user:null});};return <BrowserRouter><Routes><Route path="/login" element={auth.token?<Navigate to="/"/>:<AuthPage mode="login" onAuth={saveAuth}/>}/><Route path="/register" element={auth.token?<Navigate to="/"/>:<AuthPage mode="register" onAuth={saveAuth}/>}/><Route path="/" element={auth.token&&auth.user?<Dashboard user={auth.user} token={auth.token} onLogout={logout}/>:<Navigate to="/login"/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes></BrowserRouter>};
export default App;
