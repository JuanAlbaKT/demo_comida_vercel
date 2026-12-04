(function () {
  'use strict';
  const K = Kopius, V = Views;
  const app = document.getElementById('app');
  const dialog = document.getElementById('dialog');
  const toast = document.getElementById('toast');
  const key = 'kopius-food.v1';
  const personal = new Set(['mine','upcoming','history','notices']);
  const pages = new Set([...personal,'dashboard','orders','menu','employees','calendar','catering','shipments','settings']);
  const adminActions = new Set(['clock','set-clock','order-form','cancel-order','pending','reopen','remind','dish-form','dish-toggle','dish-delete','employee-form','employee-toggle','password','employee-history','month','calendar-day','exception','exception-remove','text-preview','copy','txt','xlsx','send','sent-preview','clear-send','reset-demo']);
  const adminForms = new Set(['schedule-form','catering-form','reminder-form']);
  let displayAt = Date.now();
  let state = K.migrate(read() || K.seed(displayAt));
  let ui = makeUi();
  let modalSubmit = null;
  let toastTimer;
  let returnFocus;
  const themeKey='kopius-food.appearance';
  const darkPreference=matchMedia('(prefers-color-scheme: dark)');
  const mobileViewport=matchMedia('(max-width: 760px)');
  let theme;
  try { theme=localStorage.getItem(themeKey); } catch {}
  function applyTheme() {
    const dark=theme ? theme==='dark' : darkPreference.matches;
    document.documentElement.dataset.theme=dark?'dark':'light';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',dark?'#0a0b20':'#a81746');
  }
  applyTheme();
  darkPreference.addEventListener('change',()=>{if(!theme){applyTheme();render();}});
  function read() {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; }
    catch { return null; }
  }
  function save(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { K.fail('No se pudieron guardar los datos en este navegador. Revisá el almacenamiento disponible.'); }
    state = next;
  }
  function makeUi() {
    const today = K.dateOf(K.now(state));
    const adminDay=K.plan(state,today).enabled ? today : K.dates(state)[0] || today;
    return { page:'', adminDay, myDay:'', calendarDay:today, month:today.slice(0,7), mobile:false,
      category:'',search:'',peopleSearch:'',filterDish:'',filterStatus:'',sort:'recent',historyDay:'',sendDay:'',draft:{dish:'',details:''} };
  }
  const currentUser = () => K.user(state,state.session);
  function route() {
    const u = currentUser();
    const requested = location.hash.slice(1);
    const fallback = u?.role==='admin'?'dashboard':'mine';
    const next = pages.has(requested) && (personal.has(requested) || u?.role==='admin') ? requested : fallback;
    if (u?.active && requested !== next) history.replaceState(null,'','#'+next);
    if (next !== ui.page) {
      Object.assign(ui,{page:next,search:'',filterDish:'',filterStatus:'',sort:'recent',historyDay:'',mobile:false});
      if (next==='mine') loadDraft();
    }
  }
  function go(page) {
    K.actor(state,state.session,!personal.has(page));
    if (location.hash!=='#'+page) history.pushState(null,'','#'+page);
    ui.mobile=false;
    render();
    window.scrollTo(0,0);
    document.getElementById('main')?.focus({preventScroll:true});
  }
  function loadDraft() {
    const u=currentUser();
    const available=K.dates(state);
    if (!available.includes(ui.myDay)) {
      ui.myDay=available.find(day=>K.plan(state,day).status!=='Cerrada') || available[0] || K.dateOf(K.now(state));
    }
    const existing=u && K.order(state,ui.myDay,u.id);
    ui.draft=existing?.status==='Confirmado'?{dish:existing.dish,details:existing.details}:{dish:'',details:''};
  }
  function render() {
    const u=currentUser();
    if (!u?.active) { app.innerHTML=V.login(); return; }
    route();
    const at=K.now(state);
    if (ui.page==='mine' && !K.dates(state,at).includes(ui.myDay) && ui.myDay!==K.dateOf(at)) loadDraft();
    app.innerHTML=V.shell(state,u,ui,V[ui.page](state,u,ui,at));
  }
  function sync(fresh) {
    const at=K.now(fresh);
    const previous=fresh.checked;
    const changed=K.tick(fresh,at);
    if (changed || at-previous>=15000) save(fresh);
    else state=fresh;
    return changed;
  }
  function commit(update) {
    const previous=state.session;
    const draft=structuredClone(read() || state);
    if (draft.session!==previous) { state=draft; render(); K.fail('La sesión cambió en otra pestaña. Volvé a iniciar sesión si hace falta.'); }
    K.tick(draft,K.now(draft));
    const result=update(draft);
    save(draft);
    return result;
  }
  function alert(message) {
    toast.textContent=message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove('visible'),3900);
  }
  const clickAttr = (label, act, attrs='') => V.button(label,act,{attrs});
  function pop(title, content, onSubmit=null, label='Guardar', danger=false) {
    if (!dialog.open) returnFocus=document.activeElement;
    modalSubmit=onSubmit;
    dialog.setAttribute('aria-labelledby','dialog-title');
    dialog.innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+V.esc(title)+'</h2><button class="icon-btn" type="button" data-action="dismiss" aria-label="Cerrar">'+V.icon('close')+'</button></div>'+
      (onSubmit?'<form id="modal-form">':'')+'<div class="dialog-body">'+content+'<p class="form-error" role="alert" id="modal-error" hidden></p></div>'+
      '<div class="dialog-foot">'+clickAttr(onSubmit?'Volver':'Cerrar','dismiss')+(onSubmit?'<button class="btn '+(danger?'destructive':'primary')+'">'+V.esc(label)+'</button>':'')+'</div>'+
      (onSubmit?'</form>':'');
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('input:not([type=hidden]), select, textarea, .dialog-foot button')?.focus();
  }
  function finish(message, reloadDraft=false) {
    const focused=dialog.open ? returnFocus : document.activeElement;
    if(dialog.open) dialog.close();
    if(reloadDraft) loadDraft();
    render();
    const action=focused?.dataset.action;
    const counterpart=action && [...app.querySelectorAll('[data-action]')].find(button=>
      button.dataset.action===action && button.dataset.id===focused.dataset.id && button.dataset.day===focused.dataset.day);
    (counterpart || document.getElementById('main') || app.querySelector('[name=login]'))?.focus({preventScroll:true});
    if (message) alert(message);
  }
  function confirm(title, content, fn, label, danger) { pop(title,content,fn,label,danger); }
  const field = (label,inner) => '<label class="field">'+V.esc(label)+inner+'</label>';
  const input = (label,name,value,type='text',attrs='required') => field(label,'<input type="'+type+'" name="'+name+'" value="'+V.esc(value)+'" '+attrs+'>');
  const textarea = (label,name,value,attrs='') => field(label,'<textarea name="'+name+'" rows="3" '+attrs+'>'+V.esc(value)+'</textarea>');
  const select = (label,name,items,selected) => field(label,'<select name="'+name+'" required>'+items.map(([v,l])=>V.option(v,l,selected)).join('')+'</select>');
  const values = form => Object.fromEntries(new FormData(form));
  const str = (data,k) => String(data[k] ?? '').trim();
  const idAttr = value => 'data-id="'+V.esc(value)+'"';
  function clockModal() {
    const date=K.dateOf(K.now(state));
    const time=K.local(K.now(state)).slice(11,16);
    const plan=K.plan(state,ui.adminDay);
    pop('Simular el paso del tiempo','<p>El reloj de prueba aplica a toda la app y queda guardado. Adelantalo para ejecutar recordatorios, cierres y envíos pendientes.</p>'+
      '<div class="form-grid">'+input('Fecha simulada','day',date,'date')+input('Hora de Argentina','time',time,'time')+'</div>'+
      (plan.enabled?'<p class="hint">Entrega del '+V.date(ui.adminDay)+' · límite el '+V.date(plan.cutoffDay)+' a las '+V.esc(plan.time)+' hs.</p>':'')+
      '<div class="actions wrap">'+clickAttr('Avanzar 15 min','set-clock','data-minutes="15"')+clickAttr('Pasar el cierre','set-clock','data-close="1"')+clickAttr('Volver a hora real','set-clock','data-real="1"')+'</div>',
      data=>{ if (!K.validDay(data.day)||!K.validTime(data.time)) K.fail('Revisá la fecha y la hora.'); setClock(K.instant(data.day,data.time)); },'Aplicar hora simulada');
  }
  function setClock(at) {
    commit(s=>{
      K.actor(s,s.session,true);
      s.clock=at;
      K.tick(s,K.now(s));
    });
    Object.assign(ui,{myDay:''});
    loadDraft();
    finish(at===null?'Restauramos la hora real.':'Actualizamos el reloj de demostración.');
  }
  function review() {
    if (!ui.draft.dish) K.fail('Elegí un plato para continuar.');
    const u=currentUser();
    const day=ui.myDay;
    const {dish,details}=ui.draft;
    const old=K.order(state,day,u.id);
    const item=state.dishes.find(d=>d.id===dish);
    const editing=old?.status==='Confirmado';
    const dishName=editing&&old.dish===dish?old.dishName:item?.name;
    if(!dishName) K.fail('Elegí un plato disponible.');
    confirm(editing?'Revisá los cambios':'Revisá tu pedido',
      '<dl class="details-list"><dt>Empleado</dt><dd>'+V.esc(K.name(u))+'</dd><dt>Fecha de entrega</dt><dd>'+V.esc(V.cap(V.date(day,V.longDay)))+'</dd>'+
      '<dt>Plato</dt><dd>'+V.esc(dishName)+'</dd><dt>Detalles del pedido</dt><dd>'+V.esc(details.trim() || 'Sin aclaraciones')+'</dd></dl>',
      ()=>{ const changed=commit(s=>K.change(s,s.session,{day,dish,details})); finish(changed?(editing?'Guardamos los cambios de tu pedido.':'Tu pedido está confirmado.'):'El pedido ya está actualizado.',true); },
      editing?'Confirmar cambios':'Confirmar pedido');
  }
  function cancelOrder(day,id) {
    const order=K.order(state,day,id);
    if(!order || order.status!=='Confirmado') K.fail('No hay un pedido confirmado para cancelar.');
    confirm('¿Cancelar el pedido?','<p>'+V.esc(order.name)+' · '+V.esc(order.dishName)+' · '+V.date(day)+'</p>',
      ()=>{ commit(s=>K.change(s,s.session,{day,user:id,cancel:true})); finish('Cancelamos el pedido.',true); },'Cancelar pedido',true);
  }
  function showPending() {
    const day=ui.adminDay;
    const list=K.pending(state,day);
    pop('Empleados pendientes · '+V.date(day),list.length?'<ul class="pending-list">'+list.map(u=>'<li><strong>'+V.esc(K.name(u))+'</strong>'+
      (K.plan(state,day).enabled?V.button('Crear pedido','order-form',{kind:'quiet',attrs:idAttr(u.id)}):'')+'</li>').join('')+'</ul>':
      V.empty('Todos hicieron su pedido','No hay empleados activos pendientes.','check'));
  }
  function orderForm(id) {
    const day=ui.adminDay;
    const existing=id&&K.order(state,day,id);
    const candidates=state.users.filter(u=>u.active || u.id===id);
    const dishes=state.dishes.filter(d=>d.active || (existing?.status==='Confirmado' && d.id===existing.dish));
    pop(existing?.status==='Confirmado'?'Editar pedido':'Crear pedido',
      '<p>Jornada del '+V.date(day)+' · '+V.esc(K.plan(state,day).status)+'</p>'+
      (id?'<p><strong>'+V.esc(K.name(K.user(state,id)))+'</strong></p>':select('Empleado','user',[['','Elegí una cuenta'],...candidates.map(u=>[u.id,K.name(u)])],''))+
      select('Plato','dish',[['','Elegí un plato'],...dishes.map(d=>[d.id,d.id===existing?.dish&&existing.status==='Confirmado'?existing.dishName:d.name])],existing?.status==='Confirmado'?existing.dish:'')+
      textarea('Detalles del pedido','details',existing?.status==='Confirmado'?existing.details:'','maxlength="250"'),
      data=>{ if(!id && K.order(state,day,data.user)?.status==='Confirmado') K.fail('Esta persona ya tiene un pedido confirmado. Editalo desde la tabla.');
        commit(s=>{
          K.actor(s,s.session,true);
          if (!id && K.order(s,day,data.user)?.status==='Confirmado') K.fail('Esta persona ya tiene un pedido confirmado.');
          return K.change(s,s.session,{day,user:id || data.user,dish:data.dish,details:data.details});
        }); finish('Guardamos el pedido.'); },'Guardar pedido');
  }
  function reopenForm(day) {
    const at=K.now(state);
    const today=K.dateOf(at);
    if(!K.plan(state,day,at).canReopen) K.fail('La reapertura debe finalizar antes del día de entrega.');
    const suggested=K.local(Math.min(at+3600000,K.instant(K.add(day,-1),'23:59')));
    const wasSent=K.latest(state,day);
    pop('Reabrir jornada','<p>Pedidos del '+V.date(day)+'. Definí un nuevo cierre.</p>'+
      (wasSent?'<div class="callout">'+V.icon('alert',18)+'<span>Ya hay un envío simulado para esta jornada. Los cambios pueden requerir un reenvío.</span></div>':'')+
      '<div class="form-grid">'+input('Fecha del nuevo cierre','date',suggested.slice(0,10),'date','required min="'+today+'" max="'+K.add(day,-1)+'"')+
      input('Nueva hora límite','time',suggested.slice(11,16),'time')+'</div>',
      data=>{commit(s=>K.reopen(s,s.session,day,data.date,data.time));finish('Reabrimos la jornada.');},'Reabrir jornada');
  }
  function dishForm(id) {
    const d=state.dishes.find(item=>item.id===id) || {};
    pop(id?'Editar plato':'Crear plato',
      input('Nombre','name',d.name)+textarea('Descripción','description',d.description,'required')+
      input('Ingredientes principales','ingredients',d.ingredients)+input('Categoría','category',d.category)+
      input('Etiquetas alimentarias','tags',d.tags,'text','placeholder="Separadas por comas"')+
      input('Imagen (URL)','image',d.image?.startsWith('data:')?'':d.image,'text','placeholder="https://…"')+
      field('O cargá una imagen', '<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"><small>Hasta 1 MB. Se guarda en este navegador.</small>'),
      async data=>{
        const entry=Object.fromEntries(['name','description','ingredients','category','tags','image'].map(k=>[k,str(data,k)]));
        const file=data.photo;
        if (!entry.name || !entry.description || !entry.ingredients || !entry.category) K.fail('Completá el nombre, la descripción, la categoría y los ingredientes.');
        if (file?.size) {
          if(file.size>1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)) K.fail('Elegí una imagen JPG, PNG o WebP de hasta 1 MB.');
          entry.image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
        } else if(!entry.image && d.image?.startsWith('data:')) entry.image=d.image;
        if(entry.image&&!V.safeImage(entry.image)) K.fail('Ingresá una URL de imagen válida o cargá un archivo.');
        commit(s=>{
          K.actor(s,s.session,true);
          const previous=s.dishes.find(x=>x.id===id);
          if(id&&!previous) K.fail('El plato ya no está disponible para editar.');
          if(previous) Object.assign(previous,entry);
          else s.dishes.push({...entry,id:crypto.randomUUID(),active:true});
        });
        finish('Guardamos el plato.');
      },'Guardar plato');
  }
  function toggleDish(id) {
    const dish=state.dishes.find(d=>d.id===id);
    if(!dish) K.fail('No encontramos ese plato.');
    const future=state.orders.filter(o=>o.dish===id&&o.day>K.dateOf(K.now(state))&&o.status==='Confirmado');
    const update=()=>{ commit(s=>{
      K.actor(s,s.session,true);
      const entry=s.dishes.find(d=>d.id===id);
      if(!entry) K.fail('No encontramos ese plato.');
      entry.active=!entry.active;
      if(!entry.active&&future.length) K.notify(s,K.admins(s),'El plato «'+entry.name+'» fue deshabilitado y tiene '+future.length+' pedidos futuros.');
    });finish(dish.active?'Deshabilitamos el plato.':'Habilitamos el plato.'); };
    if(dish.active&&future.length) confirm('¿Deshabilitar este plato?','<p>Hay '+future.length+' pedidos futuros con este plato. Revisalos desde Gestión de pedidos.</p>',update,'Deshabilitar plato');
    else update();
  }
  function employeeForm(id) {
    const u=K.user(state,id) || {};
    pop(id?'Editar cuenta':'Crear empleado','<div class="form-grid">'+input('Nombre','first',u.first)+input('Apellido','last',u.last)+'</div>'+
      input('Usuario','login',u.login)+input('Correo electrónico','email',u.email,'email')+
      (!id?input('Contraseña','password','','password','required minlength="4" autocomplete="new-password"'):'')+
      (id===state.session?'<p><strong>Rol</strong> · Administrador</p>':select('Rol','role',[['employee','Empleado'],['admin','Administrador']],u.role || 'employee')),
      data=>{
        const entry=Object.fromEntries(['first','last','login','email'].map(k=>[k,str(data,k)]));
        if(!entry.first||!entry.last||!entry.login||!K.emailOk(entry.email)) K.fail('Revisá el nombre, el usuario y el correo.');
        entry.role=id===state.session?'admin':data.role;
        commit(s=>{
          K.actor(s,s.session,true);
          if(s.users.some(u=>u.id!==id&&u.login.toLowerCase()===entry.login.toLowerCase())) K.fail('Ese nombre de usuario ya está en uso.');
          const prev=K.user(s,id);
          if(id&&!prev) K.fail('No encontramos esa cuenta.');
          if(prev) Object.assign(prev,entry);
          else s.users.push({...entry,id:crypto.randomUUID(),active:true,password:data.password});
        }); finish('Guardamos la cuenta.');
      },'Guardar cuenta');
  }
  function exceptionForm(day, remove=false) {
    const existing=state.exceptions[day];
    const weeklyTime=state.settings.week[K.dow(day)].time || state.settings.cutoff;
    const saveException=data=>{
      const value=remove?null:{enabled:data.enabled==='yes',cutoffDay:data.cutoffDay,time:data.time,reason:str(data,'reason')};
      const enabled=value?.enabled ?? state.settings.week[K.dow(day)].enabled;
      const count=K.confirmed(state,day).length;
      const save=approved=>{
        commit(s=>K.exception(s,s.session,day,value,approved));
        finish(remove?'Quitamos la excepción.':'Guardamos la excepción.');
      };
      if(!enabled&&count) {
        confirm('¿Cancelar la jornada y sus pedidos?','<p>Se cancelarán '+count+' pedidos confirmados del '+V.date(day)+'. Las personas afectadas recibirán una notificación.</p>',()=>save(true),'Cancelar jornada',true);
      } else save(false);
    };
    if(remove) confirm('¿Quitar la excepción?','<p>El '+V.date(day)+' volverá a usar la configuración semanal.</p>',saveException,'Quitar excepción');
    else pop('Configurar jornada · '+V.date(day),
      '<p>Entrega el '+V.date(day)+'. El plazo de carga tiene que terminar antes del día de entrega.</p>'+
      select('Servicio de catering','enabled',[['yes','Habilitado'],['no','Deshabilitado']],existing?.enabled===false?'no':'yes')+
      '<div class="form-grid">'+input('Fecha límite de carga','cutoffDay',existing?.cutoffDay || K.add(day,-1),'date','max="'+K.add(day,-1)+'"')+
      input('Hora límite de carga','time',existing?.time,'time','')+'</div>'+
      '<p class="hint">Si dejás la hora vacía se usa el horario semanal de las '+V.esc(weeklyTime)+' hs.</p>'+
      input('Motivo','reason',existing?.reason,'text','placeholder="Feriado, evento o suspensión"'),saveException,'Guardar excepción');
  }
  function emailView(m) {
    return '<dl class="mail-meta"><dt>Destinatarios</dt><dd>'+V.esc(m.recipients.join(', '))+'</dd><dt>Asunto</dt><dd>'+V.esc(m.subject)+'</dd></dl><pre class="mail-preview">'+V.esc(m.body)+'</pre>';
  }
  function download(data, mime, filename) {
    const url=URL.createObjectURL(new Blob([data],{type:mime}));
    const link=document.createElement('a');
    link.href=url;
    link.download=filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function copyText() {
    const target=dialog.querySelector('#export-text');
    if (!target) return;
    if(navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(target.value); alert('Copiamos el listado.'); return; } catch { /* Use the selected text fallback. */ }
    }
    target.focus();
    target.select();
    alert(document.execCommand('copy')?'Copiamos el listado.':'El listado está seleccionado. Podés copiarlo con el teclado.');
  }
  const actions = {
    nav: b=>go(b.dataset.page),
    skip: ()=>document.getElementById('main')?.focus(),
    theme: ()=>{
      theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
      try { localStorage.setItem(themeKey,theme); } catch {}
      applyTheme();
      render();
      app.querySelector('[data-action=theme]')?.focus({preventScroll:true});
    },
    'select-day': b=>{
      if(!K.dates(state).includes(b.dataset.day)) K.fail('Esa jornada ya no está disponible.');
      ui.myDay=b.dataset.day;
      loadDraft();
      go('mine');
    },
    mobile: ()=>toggleNavigation(!ui.mobile),
    demo: b=>{const form=document.getElementById('login-form');const admin=b.dataset.role==='admin';form.elements.login.value=admin?'admin':'empleado';form.elements.password.value=admin?'1234':'4321';form.requestSubmit();},
    logout: ()=>{commit(s=>{s.session=null;});history.replaceState(null,'',location.pathname+location.search);ui=makeUi();finish('Cerraste sesión.');},
    dismiss: ()=>dialog.close(),
    clock: clockModal,
    'reset-demo': ()=>{
      confirm('¿Restablecer los datos demo?','<p>Se reemplazarán los pedidos, las cuentas, el menú, las configuraciones y los registros que guardaste en este navegador.</p>',
        ()=>{K.actor(read() || state,state.session,true);const next=K.seed();next.session=state.session==='admin'?'admin':null;K.tick(next,K.now(next));save(next);ui=makeUi();finish('Restablecimos los datos demo.');},
        'Restablecer datos demo',true);
    },
    'set-clock': b=>{
      K.actor(state,state.session,true);
      const p=K.plan(state,ui.adminDay);
      if(b.dataset.close && (!p.enabled || p.cutoff<=K.now(state))) K.fail('Seleccioná una jornada habilitada que todavía esté abierta.');
      setClock(b.dataset.real?null:b.dataset.close?p.cutoff+60000:K.now(state)+Number(b.dataset.minutes)*60000);
    },
    review,
    'cancel-mine': ()=>cancelOrder(ui.myDay,state.session),
    'cancel-order': b=>cancelOrder(ui.adminDay,b.dataset.id),
    pending: showPending,
    'order-form': b=>orderForm(b.dataset.id),
    reopen: b=>reopenForm(b.dataset.day || ui.adminDay),
    remind: ()=>{
      const day=ui.adminDay;
      const total=K.pending(state,day).length;
      if(!['Abierta','Reabierta'].includes(K.plan(state,day).status)) K.fail('Los recordatorios se envían para jornadas abiertas.');
      if(!total) { alert('No hay empleados pendientes para esta fecha.'); return; }
      confirm('¿Enviar un recordatorio?','<p>Se registrará una notificación interna simulada para '+total+' empleados pendientes del '+V.date(day)+'.</p>',
        ()=>{const count=commit(s=>{if(!['Abierta','Reabierta'].includes(K.plan(s,day).status)) K.fail('La jornada ya está cerrada.');return K.remind(s,day,s.session);});finish('Registramos '+count+' recordatorios simulados.');},'Enviar recordatorio');
    },
    'dish-form': b=>dishForm(b.dataset.id),
    'dish-toggle': b=>toggleDish(b.dataset.id),
    'dish-delete': b=>{
      const id=b.dataset.id;
      confirm('¿Eliminar este plato?','<p>Se quitará el plato del menú.</p>',()=>{commit(s=>{K.actor(s,s.session,true);if(s.orders.some(o=>o.dish===id)) K.fail('El plato tiene pedidos asociados y debe conservarse.');s.dishes=s.dishes.filter(d=>d.id!==id);});finish('Eliminamos el plato.');},'Eliminar plato',true);
    },
    'employee-form': b=>employeeForm(b.dataset.id),
    'employee-toggle': b=>{
      const id=b.dataset.id;
      const target=K.user(state,id);
      if(!target || id===state.session) K.fail('No podés cambiar el estado de esta cuenta.');
      const save=()=>{commit(s=>{K.actor(s,s.session,true);const u=K.user(s,id);if(!u||s.session===id) K.fail('No podés cambiar el estado de esta cuenta.');u.active=!u.active;});finish(target.active?'Desactivamos la cuenta.':'Activamos la cuenta.');};
      if(target.active) confirm('¿Desactivar la cuenta?','<p>'+V.esc(K.name(target))+' perderá el acceso. Su historial seguirá disponible.</p>',save,'Desactivar cuenta',true);
      else save();
    },
    password: b=>{
      const id=b.dataset.id;
      pop('Restablecer contraseña','<p>'+V.esc(K.name(K.user(state,id)))+'</p>'+input('Nueva contraseña','password','','password','required minlength="4" autocomplete="new-password"'),
        data=>{commit(s=>{K.actor(s,s.session,true);K.user(s,id).password=data.password;});finish('Restablecimos la contraseña.');},'Guardar contraseña');
    },
    'employee-history': b=>{
      const u=K.user(state,b.dataset.id);
      if(!u) K.fail('No encontramos esa cuenta.');
      const orders=state.orders.filter(o=>o.user===u.id).slice().sort((a,b)=>b.day.localeCompare(a.day));
      pop('Historial de '+K.name(u),orders.length?'<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Plato y detalles</th><th>Confirmación</th><th>Estado</th></tr></thead><tbody>'+
        orders.map(o=>'<tr><td>'+V.date(o.day)+'</td><td>'+V.esc(o.dishName)+(o.details?'<small>'+V.esc(o.details)+'</small>':'')+'</td><td>'+V.stamp(o.created)+'</td><td>'+V.badge(o.status)+'</td></tr>').join('')+'</tbody></table></div>':
        V.empty('Sin pedidos','Esta cuenta todavía no tiene pedidos.','history'));
    },
    month: b=>{
      const date=new Date(ui.month+'-01T12:00:00Z');
      date.setUTCMonth(date.getUTCMonth()+Number(b.dataset.step));
      ui.month=date.toISOString().slice(0,7);
      render();
      app.querySelector('[data-action=month][data-step="'+b.dataset.step+'"]')?.focus({preventScroll:true});
    },
    'calendar-day': b=>{
      ui.calendarDay=b.dataset.day;
      ui.adminDay=ui.calendarDay;
      ui.month=ui.calendarDay.slice(0,7);
      render();
      app.querySelector('.date-cell.chosen')?.focus({preventScroll:true});
    },
    exception: ()=>exceptionForm(ui.calendarDay),
    'exception-remove': ()=>exceptionForm(ui.calendarDay,true),
    'text-preview': ()=>{
      const list=K.plain(K.rows(state,ui.adminDay));
      pop('Listado de pedidos · '+V.date(ui.adminDay),field('Vista previa','<textarea id="export-text" rows="8" readonly>'+V.esc(list)+'</textarea>')+
        '<div class="actions wrap">'+clickAttr('Copiar listado','copy',list?'':'disabled')+clickAttr('Descargar TXT','txt')+'</div>');
    },
    copy: copyText,
    txt: ()=>download(K.plain(K.rows(state,ui.adminDay)),'text/plain;charset=utf-8','Pedidos_Kopius_'+ui.adminDay+'.txt'),
    xlsx: ()=>{
      const list=K.rows(state,ui.adminDay);
      download(KopiusXlsx.workbook(list,K.counts(list)),KopiusXlsx.mime,'Pedidos_Kopius_'+ui.adminDay+'.xlsx');
      alert('Descargamos el listado en Excel.');
    },
    send: b=>{
      const day=b.dataset.day || ui.adminDay;
      const message=K.preview(state,day);
      confirm('Enviar al catering','<div class="callout">'+V.icon('mail',18)+'<span>Se registrará una simulación de correo.</span></div>'+emailView(message),
        ()=>{const entry=commit(s=>{if(JSON.stringify(K.preview(s,day))!==JSON.stringify(message)) K.fail('El correo cambió. Cerrá esta vista y revisalo de nuevo.');return K.send(s,day,s.session);});finish(entry.status==='Error de simulación'?'La simulación falló. Revisá la configuración.':'Registramos el envío simulado.');},'Confirmar envío simulado');
    },
    'sent-preview': b=>{
      const entry=state.sends.find(s=>s.id===b.dataset.id) || state.sends[Number(b.dataset.id)];
      if(!entry) K.fail('No encontramos ese envío.');
      pop('Correo simulado · '+V.date(entry.day),emailView(entry));
    },
    'clear-send': ()=>{ui.sendDay='';render();},
    'read-notices': ()=>{commit(s=>{K.actor(s,s.session);s.notices.filter(n=>n.user===s.session).forEach(n=>{n.read=true;});});finish('Marcamos las notificaciones como leídas.');}
  };

  const forms = {
    'login-form': data=>{
      const next=read() || state;
      const user=next.users.find(u=>u.login.toLowerCase()===str(data,'login').toLowerCase()&&u.password===data.password&&u.active);
      if(!user) K.fail('El usuario o la contraseña son incorrectos, o la cuenta está inactiva.');
      K.tick(next,K.now(next));
      next.session=user.id;
      save(next);
      ui=makeUi();
      history.replaceState(null,'','#'+(user.role==='admin'?'dashboard':'mine'));
      render();
    },
    'schedule-form': data=>{
      const cutoff=data.cutoff, advance=Number(data.advance);
      const week=Array.from({length:7},(_,i)=>({enabled:data['day'+i]==='on',time:data['time'+i]}));
      if(!K.validTime(cutoff)||!Number.isInteger(advance)||advance<1||advance>365||week.some(d=>d.time&&!K.validTime(d.time))) K.fail('Revisá el horario y la anticipación.');
      const apply=approved=>{
        commit(s=>{
          K.actor(s,s.session,true);
          const today=K.dateOf(K.now(s));
          const affected=s.orders.filter(o=>o.day>=today&&o.status==='Confirmado'&&!s.exceptions[o.day]&&K.plan(s,o.day).enabled&&!week[K.dow(o.day)].enabled);
          if(affected.length&&!approved) K.fail('Confirmá la cancelación de los pedidos de las fechas afectadas.');
          const dates=[...new Set(affected.map(o=>o.day))];
          const before=Array.from({length:Math.max(advance,s.settings.advance)+1},(_,offset)=>{
            const day=K.add(today,offset);
            return [day,K.plan(s,day)];
          });
          Object.assign(s.settings,{cutoff,advance,week});
          dates.forEach(day=>K.exception(s,s.session,day,null,true));
          before.forEach(([day,plan])=>K.reconcile(s,day,plan));
        });finish('Guardamos el calendario semanal.');
      };
      const today=K.dateOf(K.now(state));
      const affected=state.orders.filter(o=>o.day>=today&&o.status==='Confirmado'&&!state.exceptions[o.day]&&K.plan(state,o.day).enabled&&!week[K.dow(o.day)].enabled);
      if(affected.length) confirm('¿Deshabilitar los días seleccionados?','<p>El cambio cancelará '+affected.length+' pedidos vigentes a partir de hoy.</p>',()=>apply(true),'Deshabilitar días',true);
      else apply(false);
    },
    'catering-form': data=>{
      const to=K.recipients(data.to);
      if(!to.length||!to.every(K.emailOk)||!str(data,'subject')||!str(data,'provider')) {
        commit(s=>K.notify(s,s.session,'No se guardó la configuración del catering. Revisá el proveedor, el asunto y los destinatarios.'));
        K.fail('Revisá el proveedor, el asunto y las direcciones de correo.');
      }
      commit(s=>{K.actor(s,s.session,true);s.catering={provider:str(data,'provider'),to:to.join(', '),subject:str(data,'subject'),intro:str(data,'intro'),signature:str(data,'signature'),auto:data.auto==='on'};});
      finish('Guardamos la configuración del catering.');
    },
    'reminder-form': data=>{
      const raw=str(data,'minutes');
      const minutes=raw?raw.split(',').map(v=>Number(v.trim())):[];
      if(minutes.some(m=>!Number.isInteger(m)||m<1||m>1440)) K.fail('Ingresá minutos enteros de 1 a 1440 separados por comas.');
      commit(s=>{K.actor(s,s.session,true);s.settings.reminders=[...new Set(minutes)].sort((a,b)=>b-a);});finish('Guardamos los recordatorios.');
    }
  };
  function showProblem(error, id) {
    const target=document.getElementById(id);
    const message=error?.message || 'No pudimos completar la acción.';
    if(target){target.textContent=message;target.hidden=false;}
    else alert(message);
  }
  document.addEventListener('click', async event=>{
    const button=event.target.closest('[data-action]');
    if(!button) return;
    const action=button.dataset.action;
    if(action==='skip') event.preventDefault();
    try {
      if(adminActions.has(action)) K.actor(state,state.session,true);
      await actions[action]?.(button);
    } catch(error) { showProblem(error,dialog.open?'modal-error':''); }
  });
  document.addEventListener('submit',async event=>{
    const form=event.target;
    const run=form.id==='modal-form'?modalSubmit:forms[form.id];
    if(!run) return;
    event.preventDefault();
    const submit=form.querySelector('button:not([type=button])');
    if(submit) submit.disabled=true;
    try {
      if(adminForms.has(form.id)) K.actor(state,state.session,true);
      await run(values(form));
    } catch(error) { showProblem(error,form.id==='modal-form'?'modal-error':form.id==='login-form'?'login-error':''); }
    finally { if(submit) submit.disabled=false; }
  });
  document.addEventListener('change',event=>{
    const target=event.target;
    const control=target.dataset.control;
    if(control && Object.hasOwn(ui,control)) {
      if(['adminDay','myDay'].includes(control)&&!K.validDay(target.value)) { render();return; }
      ui[control]=target.value;
      if(control==='myDay') loadDraft();
      if(control==='adminDay') ui.filterDish='';
      render();
      app.querySelector('[data-control="'+control+'"]')?.focus({preventScroll:true});
    } else if(target.type==='radio'&&target.name==='dish') {
      ui.draft.dish=target.value;
      document.querySelectorAll('.dish-card').forEach(card=>card.classList.toggle('picked',card.contains(target)));
      document.querySelector('[data-action="review"]').disabled=false;
    }
  });
  document.addEventListener('input',event=>{
    const target=event.target;
    if(target.id==='details') {
      ui.draft.details=target.value;
      document.getElementById('char-count').textContent=target.value.length+' / 250';
    } else if(['search','peopleSearch'].includes(target.dataset.control)) {
      const control=target.dataset.control;
      const position=target.selectionStart;
      ui[control]=target.value;
      render();
      const updated=app.querySelector('[data-control="'+control+'"]');
      updated.focus({preventScroll:true});
      if(position!==null) updated.setSelectionRange(position,position);
    }
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open) return;
    if(returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  });
  function toggleNavigation(open, restore=true) {
    ui.mobile=open && mobileViewport.matches;
    document.getElementById('layout')?.classList.toggle('mobile-open',ui.mobile);
    const opener=app.querySelector('.hamburger');
    opener?.setAttribute('aria-expanded',String(ui.mobile));
    const content=app.querySelector('.main-shell');
    if(content) content.inert=ui.mobile;
    const skip=app.querySelector('.skip-link');
    if(skip) skip.tabIndex=ui.mobile?-1:0;
    if(ui.mobile) app.querySelector('.drawer-close')?.focus();
    else if(restore) opener?.focus();
  }
  mobileViewport.addEventListener('change',()=>{if(ui.mobile&&!mobileViewport.matches)toggleNavigation(false,false);});
  document.addEventListener('keydown',event=>{
    if(!ui.mobile || dialog.open) return;
    if(event.key==='Escape') {
      event.preventDefault();
      toggleNavigation(false);
    } else if(event.key==='Tab') {
      const buttons=[...app.querySelectorAll('.sidebar button:not([disabled])')];
      const first=buttons[0],last=buttons.at(-1);
      if(event.shiftKey&&document.activeElement===first) {event.preventDefault();last?.focus();}
      if(!event.shiftKey&&document.activeElement===last) {event.preventDefault();first?.focus();}
    }
  });
  window.addEventListener('hashchange',render);
  window.addEventListener('storage',event=>{
    if(event.key!==key) return;
    const next=read();
    if(!next) return;
    const userChanged=next.session!==state.session;
    state=next;
    if(userChanged) { if(dialog.open)dialog.close(); ui=makeUi(); }
    render();
  });
  setInterval(()=>{
    try {
      const before=displayAt;
      const persisted=read() || state;
      const changed=sync(persisted);
      displayAt=K.now(state);
      if(changed || K.dateOf(displayAt)!==K.dateOf(before)) {
        if(!dialog.open && !app.querySelector('form:focus-within')) render();
      }
      for(const timer of app.querySelectorAll('[data-countdown]')) timer.textContent=V.remaining(K.plan(state,timer.dataset.countdown,displayAt),displayAt);
    } catch(error) { alert(error.message); }
  },3000);
  try { K.tick(state,K.now(state)); save(state); }
  catch(error) { alert(error.message); }
  render();
})();

