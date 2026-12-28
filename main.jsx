import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import {Scissors, CalendarDays, Clock3, User, Phone, Shield, LogOut, CheckCircle2, AlertCircle, ArrowLeft, LockKeyhole} from 'lucide-react';
import './style.css';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = URL && KEY ? createClient(URL, KEY) : null;
const money = n => new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n);
const dateLocal = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const timeLabel = t => t.slice(0,5);

function App(){
 const [services,setServices]=useState([]);
 const [service,setService]=useState('');
 const [date,setDate]=useState(dateLocal(new Date()));
 const [slots,setSlots]=useState([]);
 const [slot,setSlot]=useState('');
 const [name,setName]=useState('');
 const [phone,setPhone]=useState('');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(null);
 const [mode,setMode]=useState('booking');
 const [session,setSession]=useState(null);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [appointments,setAppointments]=useState([]);
 const [adminLoading,setAdminLoading]=useState(false);
 const selected=services.find(s=>s.id===service);

 useEffect(()=>{ if(!supabase)return; supabase.from('services').select('id,name,price,duration_minutes').eq('active',true).order('price').then(({data,error})=>{if(error)setMessage({type:'error',text:error.message});else setServices(data||[])}); supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
 useEffect(()=>{setSlot(''); if(!supabase||!service||!date){setSlots([]);return;} let live=true; supabase.rpc('get_available_slots',{p_service_id:service,p_date:date}).then(({data,error})=>{if(!live)return;if(error){setSlots([]);setMessage({type:'error',text:'No se pudieron consultar los horarios. Falta configurar la disponibilidad en Supabase.'});}else setSlots(data||[])});return ()=>{live=false};},[service,date]);
 useEffect(()=>{if(mode==='admin'&&session)loadAppointments();},[mode,session]);
 async function loadAppointments(){setAdminLoading(true);const {data,error}=await supabase.from('appointments').select('id,start_at,end_at,status,payment_method,customers(full_name,phone),services(name,price)').order('start_at',{ascending:true}).limit(100);if(error)setMessage({type:'error',text:error.message});else setAppointments(data||[]);setAdminLoading(false);}
 async function book(e){e.preventDefault();setMessage(null);if(!supabase){setMessage({type:'error',text:'Falta configurar la conexión con Supabase.'});return;}setBusy(true);const {data,error}=await supabase.rpc('create_booking',{p_full_name:name.trim(),p_phone:phone.trim(),p_service_id:service,p_start_at:slot});setBusy(false);if(error)setMessage({type:'error',text:error.message});else{setMessage({type:'success',text:'¡Reserva solicitada! Tu cita quedó pendiente de confirmación. El pago es presencial en la barbería.'});setName('');setPhone('');setSlot('');setDate(dateLocal(new Date()));}}
 async function login(e){e.preventDefault();setMessage(null);const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setMessage({type:'error',text:'No se pudo iniciar sesión. Revisa correo y contraseña.'});else{setPassword('');setMode('admin');}}
 async function updateStatus(id,status){const {error}=await supabase.from('appointments').update({status}).eq('id',id);if(error)setMessage({type:'error',text:error.message});else loadAppointments();}
 async function logout(){await supabase.auth.signOut();setMode('booking');}
 const configMissing=!URL||!KEY;
 return <div className="app">
  <header className="top"><a className="brand" href="#"><span className="brandmark"><Scissors size={23}/></span><span>ENRIQUE <b>BARBER</b><small>ESTILO · PRECISIÓN · DISTINCIÓN</small></span></a><button className="admin-link" onClick={()=>{setMessage(null);setMode(mode==='admin'?'booking':'login')}}><Shield size={16}/> Administración</button></header>
  <main>
   {mode==='booking'&&<><section className="hero"><div className="eyebrow">BARBERÍA · PEÑALOLÉN</div><h1>Tu estilo.<br/><em>Tu momento.</em></h1><p>Reserva tu próxima visita en unos simples pasos.</p><a className="gold-button" href="#reservar">RESERVAR HORA <ArrowLeft size={16}/></a></section>
   <section className="services"><div className="section-head"><span className="eyebrow">SERVICIOS</span><h2>Un buen corte<br/>lo cambia todo.</h2></div><div className="service-grid">{services.map(s=><button key={s.id} onClick={()=>{setService(s.id);document.getElementById('reservar')?.scrollIntoView({behavior:'smooth'})}} className={`service-card ${service===s.id?'chosen':''}`}><Scissors/><strong>{s.name}</strong><span>{s.duration_minutes} min</span><b>{money(s.price)}</b></button>)}</div></section>
   <section id="reservar" className="booking"><div className="eyebrow">AGENDA ONLINE</div><h2>Reserva tu hora</h2><p className="muted">Elige servicio, día y horario disponible.</p>
    <form onSubmit={book} className="booking-form">
     <label>Servicio<select required value={service} onChange={e=>setService(e.target.value)}><option value="">Selecciona un servicio</option>{services.map(s=><option key={s.id} value={s.id}>{s.name} · {money(s.price)} · {s.duration_minutes} min</option>)}</select></label>
     <label>Fecha<input required type="date" min={dateLocal(new Date())} value={date} onChange={e=>setDate(e.target.value)}/></label>
     <div className="slot-label"><Clock3 size={16}/> Horarios disponibles</div>
     {!service?<p className="hint">Primero selecciona un servicio.</p>:slots.length?<div className="slots">{slots.map((s,i)=>{const value=typeof s==='string'?s:s.slot_start;return <button type="button" key={i} className={slot===value?'slot selected':'slot'} onClick={()=>setSlot(value)}>{timeLabel(value.includes('T')?value.split('T')[1]:value)}</button>})}</div>:<p className="hint">No hay horarios disponibles para esta fecha o aún falta configurar la consulta de disponibilidad.</p>}
     <label>Nombre completo<input required minLength="2" value={name} onChange={e=>setName(e.target.value)} placeholder="Tu nombre"/></label>
     <label>Teléfono<input required minLength="8" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+56 9 1234 5678"/></label>
     <div className="payment-note"><CheckCircle2 size={17}/> Pago presencial en la barbería.</div>
     <button className="gold-button submit" disabled={busy||!slot||!service}>{busy?'ENVIANDO…':'CONFIRMAR SOLICITUD'}</button>
    </form>
   </section></>}
   {mode==='login'&&<section className="admin-panel narrow"><div className="eyebrow">ACCESO PRIVADO</div><h2>Panel administrador</h2><p className="muted">Ingresa con tu cuenta autorizada.</p><form className="booking-form" onSubmit={login}><label>Correo<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu correo"/></label><label>Contraseña<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="gold-button submit">INICIAR SESIÓN <LockKeyhole size={16}/></button></form></section>}
   {mode==='admin'&&<section className="admin-panel"><div className="admin-title"><div><div className="eyebrow">GESTIÓN DE CITAS</div><h2>Tu agenda</h2></div><button className="outline" onClick={logout}><LogOut size={16}/> Salir</button></div><button className="outline refresh" onClick={loadAppointments}>Actualizar agenda</button>{adminLoading?<p className="muted">Cargando…</p>:appointments.length?appointments.map(a=><article className="appointment" key={a.id}><div><b>{new Date(a.start_at).toLocaleString('es-CL',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Santiago'})}</b><strong>{a.customers?.full_name||'Cliente'}</strong><span>{a.services?.name} · {a.customers?.phone}</span><span className="status">{a.status} · {a.payment_method==='in_person'?'Pago presencial':''}</span></div><div className="actions">{a.status!=='confirmed'&&<button onClick={()=>updateStatus(a.id,'confirmed')}>Confirmar</button>}{a.status!=='cancelled'&&<button className="cancel" onClick={()=>updateStatus(a.id,'cancelled')}>Cancelar</button>}</div></article>):<p className="hint">No hay reservas registradas todavía.</p>}</section>}
   {message&&<div className={`notice ${message.type}`}><AlertCircle size={17}/>{message.text}<button onClick={()=>setMessage(null)}>×</button></div>}
   {configMissing&&<div className="config-warning">Configuración pendiente: agrega las variables de entorno de Supabase en Vercel antes de publicar.</div>}
  </main>
  <footer><Scissors size={17}/><b>ENRIQUE BARBER</b><span>Lunes a sábado · 11:00 a 21:00</span><span>Colación · 14:00 a 15:00 · Domingo cerrado</span></footer>
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
