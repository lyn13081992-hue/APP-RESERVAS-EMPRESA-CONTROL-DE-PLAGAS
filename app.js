const C=window.PZ_CONFIG,sb=supabase.createClient(C.url,C.key);
const $=s=>document.querySelector(s),view=$('#view');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>'S/ '+(+n||0).toFixed(2);
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,3500)};
let me;
const MENU={admin:['dashboard','clientes','reservas','cotizaciones','tecnicos','usuarios'],comercial:['dashboard','clientes','reservas','cotizaciones'],supervisor:['dashboard','clientes','reservas','tecnicos'],finanzas:['dashboard','cotizaciones'],tecnico:['reservas']};
const W={admin:1,comercial:1};
const F={
clientes:[['tipo','Tipo','select',['empresa','persona']],['documento','RUC / DNI','text',,1],['razon_social','Razón social o nombre','text',,1],['nombre_comercial','Nombre comercial'],['sector','Sector'],['contacto','Contacto principal'],['cargo','Cargo'],['telefono','Teléfono'],['whatsapp','WhatsApp'],['email','Correo','email'],['direccion','Dirección fiscal'],['departamento','Departamento'],['provincia','Provincia'],['distrito','Distrito'],['estado','Estado','select',['activo','inactivo']],['observaciones','Observaciones']],
sedes:[['nombre','Nombre de sede','text',,1],['direccion','Dirección','text',,1],['distrito','Distrito'],['tipo','Tipo de establecimiento'],['responsable','Responsable'],['telefono','Teléfono'],['horario','Horario de atención'],['observaciones','Observaciones']],
tecnicos:[['nombre','Nombre completo','text',,1],['dni','DNI','text',,1],['telefono','Teléfono'],['email','Correo','email'],['especialidad','Especialidad'],['estado','Estado','select',['activo','inactivo']],['observaciones','Observaciones']],
profiles:[['nombre','Nombre completo','text',,1],['telefono','Teléfono'],['cargo','Cargo'],['rol','Rol','select',['admin','comercial','supervisor','tecnico','finanzas']],['activo','Activo','select',[['true','Sí'],['false','No']]]]};
function modal(title,fields,vals,onSave){
const d=$('#modal');
d.innerHTML=`<form method="dialog"><h3>${title}</h3>${fields.map(([n,l,t,o,r])=>`<label>${l}${t==='select'?`<select name="${n}">${o.map(x=>{const[v,tx]=Array.isArray(x)?x:[x,x];return`<option value="${esc(v)}" ${String(vals[n])===String(v)?'selected':''}>${esc(tx)}</option>`}).join('')}</select>`:`<input name="${n}" type="${t||'text'}" value="${esc(vals[n])}" ${r?'required':''}>`}</label>`).join('')}<div class="row"><button type="button" class="sec" id="x">Cancelar</button><button>Guardar</button></div></form>`;
d.showModal();$('#x').onclick=()=>d.close();
d.querySelector('form').onsubmit=async e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));for(const k in o){if(o[k]==='')o[k]=null;if(o[k]==='true')o[k]=true;if(o[k]==='false')o[k]=false}if(await onSave(o))d.close()}}
async function save(t,id,o){const{error}=id?await sb.from(t).update(o).eq('id',id):await sb.from(t).insert(o);
if(error){toast(error.code==='23505'?'Ese registro ya existe (duplicado).':error.message);return false}toast('Guardado');return true}
function imprimir(html){const w=open('','_blank');w.document.write(`<html><head><title>PlagaZero</title><style>body{font:14px sans-serif;padding:24px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px;text-align:left}</style></head><body>${html}</body></html>`);w.document.close();w.print()}
async function crud(t,titulo,cols,extra={}){
const{data,error}=await sb.from(t).select('*').order('created_at',{ascending:false});
if(error)return view.innerHTML=`<p class="warn">${esc(error.message)}</p>`;
const ed=W[me.rol]||extra.edit;
view.innerHTML=`<div class="bar"><h2>${titulo}</h2>${ed&&!extra.sinNuevo?'<button id="n">Nuevo</button>':''}</div><div class="scroll"><table><tr>${cols.map(c=>`<th>${c[1]}</th>`).join('')}<th></th></tr>${data.map(r=>`<tr>${cols.map(c=>`<td>${esc(r[c[0]])}</td>`).join('')}<td>${extra.ver?`<button class="sec" data-v="${r.id}">Ficha</button> `:''}${ed?`<button class="sec" data-e="${r.id}">Editar</button>`:''}</td></tr>`).join('')||'<tr><td>Aún no hay registros.</td></tr>'}</table></div>`;
const open_=r=>modal(titulo,F[t],r||{},async o=>{const ok=await save(t,r?.id,o);if(ok)crud(t,titulo,cols,extra);return ok});
if($('#n'))$('#n').onclick=()=>open_();
view.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>open_(data.find(r=>r.id===b.dataset.e)));
view.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>extra.ver(b.dataset.v))}
async function ficha(id){
const[c,s,r,q]=await Promise.all([sb.from('clientes').select('*').eq('id',id).single(),sb.from('sedes').select('*').eq('cliente_id',id),sb.from('reservas').select('*').eq('cliente_id',id).order('fecha',{ascending:false}),sb.from('cotizaciones').select('*').eq('cliente_id',id).order('created_at',{ascending:false})]);
const k=c.data,t=(rows,f)=>`<table>${(rows||[]).map(x=>`<tr>${f(x).map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')||'<tr><td>Sin registros</td></tr>'}</table>`;
const pend=(q.data||[]).filter(x=>x.estado==='aprobada').reduce((a,x)=>a+ +x.total,0);
const html=`<h2>${esc(k.codigo)} · ${esc(k.razon_social)}</h2><p>${esc(k.tipo)} · ${esc(k.documento)} · ${esc(k.estado)}<br>Contacto: ${esc(k.contacto)} ${esc(k.telefono)} ${esc(k.email)}<br>${esc(k.direccion)}, ${esc(k.distrito)}</p><h3>Sedes</h3>${t(s.data,x=>[x.nombre,x.direccion,x.responsable])}<h3>Reservas</h3>${t(r.data,x=>[x.fecha,x.hora_inicio,x.tipo_servicio,x.estado])}<h3>Cotizaciones (aprobadas: ${money(pend)})</h3>${t(q.data,x=>[x.numero,x.estado,money(x.total)])}`;
view.innerHTML=`<div class="bar"><button class="sec" id="b">← Clientes</button><span><button id="ps">Agregar sede</button> <button class="sec" id="pf">Exportar PDF</button></span></div>${html}`;
$('#b').onclick=()=>go('clientes');$('#pf').onclick=()=>imprimir(html);
$('#ps').onclick=()=>modal('Nueva sede',F.sedes,{},async o=>{const ok=await save('sedes',null,{...o,cliente_id:id});if(ok)ficha(id);return ok})}
async function reservas(){
const hoy=new Date().toISOString().slice(0,10);
const[{data},cl,sd,tc]=await Promise.all([sb.from('reservas').select('*,clientes(razon_social),sedes(nombre),tecnicos(nombre)').gte('fecha',hoy).order('fecha').order('hora_inicio'),sb.from('clientes').select('id,razon_social'),sb.from('sedes').select('id,nombre,cliente_id'),sb.from('tecnicos').select('id,nombre')]);
const ed=['admin','comercial','supervisor'].includes(me.rol);let dia='';
view.innerHTML=`<div class="bar"><h2>Calendario de servicios</h2>${ed?'<button id="n">Nueva reserva</button>':''}</div>${(data||[]).map(r=>{const h=r.fecha!==dia?`<h3>${dia=r.fecha}</h3>`:'';return h+`<div class="kpi"><b style="font-size:1rem">${r.hora_inicio.slice(0,5)}–${r.hora_fin.slice(0,5)} · ${esc(r.tipo_servicio)} <span class="tag">${r.estado}</span></b>${esc(r.clientes?.razon_social)} · ${esc(r.sedes?.nombre)} · Técnico: ${esc(r.tecnicos?.nombre||'sin asignar')} ${ed?`<button class="sec" data-e="${r.id}">Editar</button>`:''}</div>`}).join('')||'<p>No hay servicios próximos.</p>'}`;
const f=r=>[['cliente_id','Cliente','select',[['','Elegir…'],...(cl.data||[]).map(x=>[x.id,x.razon_social])],1],['sede_id','Sede','select',[['','Elegir…'],...(sd.data||[]).map(x=>[x.id,x.nombre])]],['tecnico_id','Técnico','select',[['','Sin asignar'],...(tc.data||[]).map(x=>[x.id,x.nombre])]],['tipo_servicio','Tipo de servicio','text',,1],['fecha','Fecha','date',,1],['hora_inicio','Inicio','time',,1],['hora_fin','Fin','time',,1],['estado','Estado','select',['pendiente','confirmada','en_curso','completada','cancelada']]];
const abrir=r=>modal('Reserva',f(),r||{},async o=>{
if(o.hora_fin<=o.hora_inicio){toast('La hora de fin debe ser mayor que la de inicio.');return false}
if(o.tecnico_id&&o.estado!=='cancelada'){let q=sb.from('reservas').select('id').eq('tecnico_id',o.tecnico_id).eq('fecha',o.fecha).neq('estado','cancelada').lt('hora_inicio',o.hora_fin).gt('hora_fin',o.hora_inicio);if(r?.id)q=q.neq('id',r.id);const{data:x}=await q;if(x?.length){toast('Cruce de horario: el técnico ya tiene un servicio en ese rango.');return false}}
const ok=await save('reservas',r?.id,o);if(ok)reservas();return ok});
if($('#n'))$('#n').onclick=()=>abrir();
view.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>abrir(data.find(r=>r.id===b.dataset.e)))}
function calc(items,d){const sub=items.reduce((a,i)=>a+i.cant*i.precio,0),desc=sub*d/100,base=sub-desc,igv=base*0.18;return{subtotal:+sub.toFixed(2),descuento:+desc.toFixed(2),igv:+igv.toFixed(2),total:+(base+igv).toFixed(2)}}
async function cotizaciones(){
const[{data},cl]=await Promise.all([sb.from('cotizaciones').select('*,clientes(razon_social)').order('created_at',{ascending:false}),sb.from('clientes').select('id,razon_social')]);
const ed=['admin','comercial'].includes(me.rol);
view.innerHTML=`<div class="bar"><h2>Cotizaciones</h2>${ed?'<button id="n">Nueva</button>':''}</div><div class="scroll"><table><tr><th>N°</th><th>Cliente</th><th>Estado</th><th>Total</th><th></th></tr>${(data||[]).map(q=>`<tr><td>${esc(q.numero)}</td><td>${esc(q.clientes?.razon_social)}</td><td>${q.estado}</td><td>${money(q.total)}</td><td><button class="sec" data-p="${q.id}">PDF</button> ${ed?`<button class="sec" data-e="${q.id}">Editar</button>`:''}</td></tr>`).join('')||'<tr><td>Aún no hay cotizaciones.</td></tr>'}</table></div>`;
view.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const q=data.find(x=>x.id===b.dataset.p);imprimir(`<h2>Cotización ${esc(q.numero)}</h2><p>Cliente: ${esc(q.clientes?.razon_social)}</p><table><tr><th>Descripción</th><th>Cant.</th><th>P. unit.</th></tr>${q.items.map(i=>`<tr><td>${esc(i.desc)}</td><td>${i.cant}</td><td>${money(i.precio)}</td></tr>`).join('')}</table><p>Subtotal: ${money(q.subtotal)}<br>Descuento: ${money(q.descuento)}<br>IGV (18%): ${money(q.igv)}<br><b>Total: ${money(q.total)}</b></p>`)});
const abrir=q=>{const d=$('#modal');const it=q?.items||[{desc:'',cant:1,precio:0}];
d.innerHTML=`<form method="dialog"><h3>Cotización</h3><label>Cliente<select name="cliente_id" required>${(cl.data||[]).map(c=>`<option value="${c.id}" ${q?.cliente_id===c.id?'selected':''}>${esc(c.razon_social)}</option>`).join('')}</select></label><div id="its"></div><button type="button" class="sec" id="ai">+ Ítem</button><label>Descuento %<input name="dp" type="number" min="0" max="100" step="0.01" value="${q?.dp||0}"></label><label>Estado<select name="estado">${['borrador','enviada','aprobada','rechazada'].map(e=>`<option ${q?.estado===e?'selected':''}>${e}</option>`).join('')}</select></label><p id="tot"></p><div class="row"><button type="button" class="sec" id="x">Cancelar</button><button>Guardar</button></div></form>`;
const pintar=()=>{$('#its').innerHTML=it.map((i,n)=>`<div class="row"><input data-n="${n}" data-k="desc" placeholder="Descripción" value="${esc(i.desc)}"><input data-n="${n}" data-k="cant" type="number" min="1" value="${i.cant}" style="width:70px"><input data-n="${n}" data-k="precio" type="number" min="0" step="0.01" value="${i.precio}" style="width:100px"></div>`).join('');
$('#its').querySelectorAll('input').forEach(e=>e.oninput=()=>{it[e.dataset.n][e.dataset.k]=e.dataset.k==='desc'?e.value:+e.value;tot()});tot()};
const tot=()=>{const c=calc(it,+d.querySelector('[name=dp]').value);$('#tot').innerHTML=`Subtotal ${money(c.subtotal)} · Desc. ${money(c.descuento)} · IGV ${money(c.igv)} · <b>Total ${money(c.total)}</b>`};
d.showModal();pintar();$('#x').onclick=()=>d.close();$('#ai').onclick=()=>{it.push({desc:'',cant:1,precio:0});pintar()};d.querySelector('[name=dp]').oninput=tot;
d.querySelector('form').onsubmit=async e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));const dp=+o.dp;delete o.dp;
if(await save('cotizaciones',q?.id,{...o,dp,items:it,...calc(it,dp)})){d.close();cotizaciones()}}};
if($('#n'))$('#n').onclick=()=>abrir();
view.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>abrir(data.find(x=>x.id===b.dataset.e)))}
async function dashboard(){
const hoy=new Date().toISOString().slice(0,10),n=async(t,f)=>(await f(sb.from(t).select('id',{count:'exact',head:true}))).count??0;
const[a,b,c,d]=await Promise.all([n('clientes',q=>q.eq('estado','activo')),n('reservas',q=>q.eq('fecha',hoy)),n('reservas',q=>q.eq('estado','pendiente')),n('cotizaciones',q=>q.eq('estado','enviada'))]);
view.innerHTML=`<h2>Panel de gestión</h2><div class="kpis"><div class="kpi"><b>${a}</b>Clientes activos</div><div class="kpi"><b>${b}</b>Servicios hoy</div><div class="kpi"><b>${c}</b>Reservas pendientes</div><div class="kpi"><b>${d}</b>Cotizaciones enviadas</div></div>`}
const R={
dashboard,
clientes:()=>crud('clientes','Clientes',[['codigo','Código'],['razon_social','Razón social'],['documento','RUC/DNI'],['telefono','Teléfono'],['estado','Estado']],{ver:ficha}),
reservas,cotizaciones,
tecnicos:()=>crud('tecnicos','Técnicos',[['nombre','Nombre'],['dni','DNI'],['telefono','Teléfono'],['especialidad','Especialidad'],['estado','Estado']],{edit:me.rol==='supervisor'}),
usuarios:()=>crud('profiles','Usuarios',[['nombre','Nombre'],['cargo','Cargo'],['rol','Rol'],['activo','Activo']],{sinNuevo:1})};
function go(r){if(!MENU[me.rol].includes(r))r=MENU[me.rol][0];location.hash=r;
$('#nav').innerHTML=MENU[me.rol].map(m=>`<a href="#${m}" class="${m===r?'on':''}">${m[0].toUpperCase()+m.slice(1)}</a>`).join('');R[r]()}
addEventListener('hashchange',()=>me&&go(location.hash.slice(1)));
async function entrar(session){
if(!session){me=null;$('#app').hidden=true;$('#login').hidden=false;return}
const{data}=await sb.from('profiles').select('*').eq('id',session.user.id).single();
if(!data||!data.activo){await sb.auth.signOut();$('#lerr').textContent='Tu usuario está inactivo o no existe. Contacta al administrador.';return}
me=data;$('#login').hidden=true;$('#app').hidden=false;$('#who').textContent=`${me.nombre||session.user.email} · ${me.rol}`;go(location.hash.slice(1)||'dashboard')}
$('#lf').onsubmit=async e=>{e.preventDefault();$('#lerr').textContent='';const f=new FormData(e.target);
const{error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('pw')});if(error)$('#lerr').textContent='Correo o contraseña incorrectos.'};
$('#rec').onclick=async e=>{e.preventDefault();const m=$('#lf [name=email]').value;if(!m)return $('#lerr').textContent='Escribe tu correo y vuelve a pulsar.';
await sb.auth.resetPasswordForEmail(m,{redirectTo:location.origin});$('#lerr').textContent='Si el correo existe, recibirás un enlace.'};
$('#out').onclick=()=>sb.auth.signOut();
$('#pw').onclick=()=>modal('Cambiar contraseña',[['p','Nueva contraseña (mín. 8)','password',,1]],{},async o=>{if(o.p.length<8){toast('Mínimo 8 caracteres.');return false}const{error}=await sb.auth.updateUser({password:o.p});toast(error?error.message:'Contraseña actualizada');return !error});
sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY')setTimeout(()=>$('#pw').click(),500);entrar(s)});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
