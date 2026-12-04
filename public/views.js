(function () {
  'use strict';
  const K = Kopius;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const cap = value => value.charAt(0).toUpperCase() + value.slice(1);
  const dayNames = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const dtf = options => new Intl.DateTimeFormat('es-AR', {timeZone:K.zone, ...options});
  const longDay = dtf({weekday:'long', day:'2-digit', month:'2-digit', year:'numeric'});
  const shortDay = dtf({day:'2-digit',month:'2-digit',year:'numeric'});
  const fmtStamp = dtf({day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const monthFmt = dtf({month:'long',year:'numeric'});
  const date = (day, fmt = shortDay) => fmt.format(K.instant(day,'12:00'));
  const stamp = n => n == null ? '—' : fmtStamp.format(n) + ' hs';
  const iconPaths = {
    brand:'M4 4v6a3 3 0 0 0 6 0V4M7 4v16m10-16c-2 3-3 6-3 9h5m0-9v16', dashboard:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z', bag:'M5 7h14l1 14H4L5 7zm4 2V6a3 3 0 1 1 6 0v3', menu:'M4 19h16M5 16a7 7 0 0 1 14 0M3 16h18M12 7V5', users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zm4-4a4 4 0 0 1 0 8', calendar:'M3 6h18v15H3zM3 10h18M7 3v5m10-5v5m-10 7h3m4 0h3', mail:'M3 5h18v14H3zm0 1 9 7 9-7', history:'M3 12a9 9 0 1 1 3 6.7M3 18v-6h6m3-5v5l3 2', bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zm5 3h4', logout:'M10 3H4v18h6m4-14 5 5-5 5m-5-5h10', clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9-5v5l3 2', plus:'M12 5v14m-7-7h14', check:'m5 12 4 4L19 6', arrow:'m9 18 6-6-6-6', left:'m15 18-6-6 6-6', search:'m21 21-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', close:'m6 6 12 12M18 6 6 18', settings:'M4 7h16M4 17h16M8 4v6m8 4v6', export:'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5', edit:'m4 16-1 5 5-1L20 8l-4-4zm9-9 4 4', alert:'M12 4 2 21h20L12 4zm0 6v4m0 3v1', nav:'M3 6h18M3 12h18M3 18h18'
  };
  const icon = (key, size=20) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[key]+'"/></svg>';
  const button = (label, action, options={}) => '<button type="button" class="btn '+(options.kind || 'secondary')+'" data-action="'+action+'" '+(options.attrs || '')+'>'+(options.icon ? icon(options.icon,17) : '')+esc(label)+'</button>';
  const option = (value,label,selected) => '<option value="'+esc(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+esc(label)+'</option>';
  const dateInput = (value,id,label='Fecha de entrega') => '<label class="field compact">'+esc(label)+'<input type="date" data-control="'+id+'" value="'+esc(value)+'" required></label>';
  const badge = value => {
    const kind = /Cancelad|Error/.test(value) ? 'red' : /Desactual|Cerrad|Pendiente/.test(value) ? 'amber' : /Confirm|Abierta|Reabierta|simulado|Activ/.test(value) ? 'green' : 'gray';
    return '<span class="badge '+kind+'">'+esc(value)+'</span>';
  };
  const empty = (title,message, symbol='menu') => '<div class="empty"><span>'+icon(symbol,24)+'</span><h3>'+esc(title)+'</h3><p>'+esc(message)+'</p></div>';
  const heading = (title, subtitle, extra='') => '<div class="page-head"><div><h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div>'+extra+'</div>';
  const initials = user => esc((user.first[0] || '') + (user.last[0] || ''));
  const safeImage = value => /^(https?:\/\/|assets\/[\w.-]+$|data:image\/(?:png|jpeg|webp);base64,)/i.test(value || '') ? value : '';
  const image = (d, loading='lazy') => '<span class="food-image">'+icon('menu',38)+(safeImage(d.image) ? '<img loading="'+loading+'" src="'+esc(safeImage(d.image))+'" alt=""><span class="photo-caption">Foto ilustrativa</span>' : '')+'</span>';
  const nav = [
    ['dashboard','Dashboard','dashboard'], ['orders','Pedidos','bag'], ['menu','Menú','menu'], ['employees','Empleados','users'],
    ['calendar','Calendario y horarios','calendar'], ['catering','Catering','mail'], ['shipments','Historial de envíos','history'],
    ['notices','Notificaciones','bell'], ['settings','Configuración','settings'], ['mine','Mi pedido','bag'],
    ['upcoming','Próximos pedidos','calendar'], ['history','Mi historial','history']
  ];
  const navLabel = page => nav.find(n=>n[0]===page)?.[1] || 'Kopius Food';
  function logo() {
    return '<span class="brand-lockup"><img class="brand-logo" src="assets/kopius-logo.png" alt="Kopius" width="1140" height="280"><img class="brand-logo-dark" src="assets/kopius-logo.png" alt="" width="1140" height="280"></span><span class="brand-food">Food</span>';
  }
  function themeButton() {
    const dark=document.documentElement.dataset.theme==='dark';
    return '<button type="button" class="btn theme-toggle quiet" data-action="theme" aria-pressed="'+dark+'" aria-label="Modo oscuro" title="'+(dark?'Activar modo claro':'Activar modo oscuro')+'">'+
      (dark?'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/></svg>':
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20.7 15.1A9 9 0 0 1 8.9 3.3a9 9 0 1 0 11.8 11.8Z"/></svg>')+
      '<span>Modo oscuro</span></button>';
  }
  function login() {
    return '<main class="login-layout"><section class="login-panel"><div class="login-top"><div class="brand">'+logo()+'</div>'+themeButton()+'</div><div class="login-content">'+
      '<p class="label">PEDIDOS INTERNOS</p><h1>El almuerzo,<br>resuelto.</h1><p>Ingresá para elegir tu plato o gestionar los pedidos de tu equipo.</p>'+
      '<form id="login-form"><label class="field">Usuario<input name="login" required autocomplete="username" placeholder="Tu usuario"></label>'+
      '<label class="field">Contraseña<input name="password" type="password" required autocomplete="current-password" placeholder="Tu contraseña"></label>'+
      '<p id="login-error" class="form-error" role="alert" hidden></p><button class="btn primary wide">Iniciar sesión</button></form>'+
      '<div class="demo"><span class="label">CUENTAS DE DEMOSTRACIÓN</span><div class="demo-options">'+
      '<button data-action="demo" data-role="admin">'+icon('dashboard',17)+'<span><strong>Administrador</strong><small>admin / 1234</small></span></button>'+
      '<button data-action="demo" data-role="employee">'+icon('users',18)+'<span><strong>Empleado</strong><small>empleado / 4321</small></span></button></div></div></div>'+
      '<div class="login-foot">Kopius · Portal interno de almuerzos</div></section>'+
      '<div class="login-art"><span class="photo-caption">Foto ilustrativa</span></div></main>';
  }
  function shell(s, actor, ui, content) {
    const admin = actor.role === 'admin';
    const unread = s.notices.filter(n=>n.user===actor.id && !n.read).length;
    const links = subset => subset.map(([key,label,glyph])=>'<button type="button" data-action="nav" data-page="'+key+'" class="nav-link'+(ui.page===key?' selected':'')+'" '+(ui.page===key?'aria-current="page"':'')+'>'+icon(glyph,19)+'<span>'+label+'</span>'+(key==='notices'&&unread?'<span class="unread">'+unread+'</span>':'')+'</button>').join('');
    return '<div class="layout'+(ui.mobile?' mobile-open':'')+'" id="layout"><a class="skip-link" href="#main" data-action="skip"'+(ui.mobile?' tabindex="-1"':'')+'>Saltar al contenido principal</a><button class="scrim" type="button" data-action="mobile" tabindex="-1" aria-hidden="true"></button>'+
      '<aside class="sidebar" id="navigation"><div class="sidebar-top"><div class="brand">'+logo()+'</div><button class="icon-btn drawer-close" type="button" data-action="mobile" aria-label="Cerrar navegación">'+icon('close')+'</button></div><nav aria-label="Navegación principal">'+
      (admin?'<p class="nav-label">ADMINISTRACIÓN</p>'+links(nav.slice(0,9)):'')+
      '<p class="nav-label">'+(admin?'MI ESPACIO':'PEDIDOS')+'</p>'+links(nav.slice(9))+(admin?'':links(nav.slice(7,8)))+'</nav>'+
      '<div class="sidebar-foot"><span class="avatar">'+initials(actor)+'</span><span><strong>'+esc(K.name(actor))+'</strong><small>'+(admin?'Administrador':'Empleado')+'</small></span>'+
      '<button class="icon-btn" data-action="logout" title="Cerrar sesión" aria-label="Cerrar sesión">'+icon('logout',18)+'</button></div></aside>'+
      '<div class="main-shell"'+(ui.mobile?' inert':'')+'><header class="topbar"><div class="topbar-title"><button class="icon-btn hamburger" data-action="mobile" aria-label="Abrir navegación" aria-controls="navigation" aria-expanded="'+ui.mobile+'">'+icon('nav')+'</button><span>'+navLabel(ui.page)+'</span></div>'+
      '<div class="topbar-right">'+(s.clock!==null?'<span class="mode">Reloj simulado</span>':'')+
      (admin?button('Simular tiempo','clock',{icon:'clock',kind:'quiet'}):'')+
      themeButton()+
      '<button class="icon-btn notice-button" data-action="nav" data-page="notices" title="Notificaciones" aria-label="Notificaciones'+(unread?', '+unread+' sin leer':'')+'">'+icon('bell')+(unread?'<i></i>':'')+'</button>'+
      '<span class="avatar top-avatar" aria-hidden="true">'+initials(actor)+'</span></div></header><main id="main" tabindex="-1">'+content+'</main></div></div>';
  }
  function remaining(plan, at) {
    if (!plan.enabled) return 'Fuera del calendario';
    const minutes = Math.ceil((plan.cutoff-at)/60000);
    if (minutes <= 0) return 'Cierre alcanzado';
    const hours = Math.floor(minutes/60);
    const days = Math.floor(hours/24);
    if (days) return 'Faltan '+days+' d '+(hours%24)+' h';
    if (hours) return 'Faltan '+hours+' h '+(minutes%60)+' min';
    return 'Faltan '+minutes+' min';
  }
  const timer = (p,day,at) => '<span data-countdown="'+esc(day)+'">'+remaining(p,at)+'</span>';
  const cutoffLabel = p => 'Límite de carga: '+date(p.cutoffDay)+' a las '+p.time+' hs';
  function dashboard(s,u,ui,at) {
    const day = ui.adminDay;
    const p = K.plan(s,day,at);
    const list = K.rows(s,day);
    const stats = K.counts(list);
    const employees = K.staff(s).length;
    const waiting = K.pending(s,day).length;
    const ordered = employees - waiting;
    const percent = employees ? Math.round(ordered/employees*100) : 0;
    const group = [
      ['Empleados activos',employees,'users','blue','Cuentas de empleados habilitadas'],
      ['Con pedido confirmado',ordered,'check','green',percent+'% de los empleados activos'],
      ['Pendientes',waiting,'clock','amber','Empleados sin pedido vigente'],
      ['Platos solicitados',list.length,'menu','violet','Pedidos vigentes de la jornada']
    ];
    return heading('Dashboard','Consultá y gestioná los pedidos de almuerzo de tu equipo.',dateInput(day,'adminDay'))+
      '<section class="day-banner"><div class="banner-text"><span class="banner-label">'+icon('calendar',16)+' DÍA DE ENTREGA</span><h2>'+cap(date(day,longDay))+'</h2><div class="banner-meta">'+badge(p.status)+'<span>'+icon('clock',16)+' '+(p.enabled?cutoffLabel(p):'Sin servicio')+'</span><span>'+timer(p,day,at)+'</span></div></div>'+
      '<div class="banner-art">'+icon('menu',155)+'</div></section>'+
      '<div class="stats">'+group.map(([label,num,glyph,tone,detail])=>'<section class="panel stat"><span class="stat-icon '+tone+'">'+icon(glyph,20)+'</span><div class="stat-number">'+num+'</div><h3>'+label+'</h3><p>'+detail+'</p></section>').join('')+'</div>'+
      '<div class="dashboard-bottom"><section class="panel chart"><div class="section-head"><div><h2>Distribución de pedidos</h2><p>Platos confirmados para la fecha seleccionada</p></div><span class="total-chip">'+list.length+' '+(list.length===1?'plato':'platos')+'</span></div>'+
      (stats.length?'<div class="bars">'+stats.map(([dish,qty])=>'<div class="bar-row"><div><span>'+esc(dish)+'</span><strong>'+qty+'</strong></div><div class="track"><div style="width:'+100*qty/stats[0][1]+'%"></div></div></div>').join('')+'</div>':empty('Sin pedidos confirmados','La distribución aparece cuando hay pedidos vigentes.'))+'</section>'+
      '<section class="panel quick"><div class="section-head"><div><h2>Gestión de la jornada</h2><p>Envío al catering y acciones rápidas</p></div></div>'+
      '<div class="send-state">'+icon('mail')+'<div><strong>'+esc(s.catering.provider)+'</strong>'+badge(K.sendStatus(s,day))+'</div></div>'+
      button('Gestionar pedidos','nav',{icon:'bag',attrs:'data-page="orders"'})+
      button('Exportar y enviar','nav',{icon:'export',attrs:'data-page="catering"'})+
      button('Recordar a pendientes','remind',{icon:'bell'})+
      (p.canReopen?button('Reabrir jornada','reopen',{icon:'clock'}):'')+'</section></div>';
  }
  function mine(s,u,ui,at) {
    const available = K.dates(s,at);
    const day = ui.myDay;
    const today = K.dateOf(at);
    const p = K.plan(s,day,at);
    const o = K.order(s,day,u.id);
    const editable = p.enabled && (u.role==='admin' || ['Abierta','Reabierta'].includes(p.status));
    const dishes = s.dishes.filter(d=>d.active || (o?.status==='Confirmado'&&d.id===o.dish));
    const filtered = dishes.filter(d=>!ui.category || d.category===ui.category);
    const categories = [...new Set(dishes.map(d=>d.category))];
    return heading('Hola, '+u.first,'Elegí tu almuerzo y consultá tus pedidos.')+
      '<section class="day-banner personal"><div class="banner-text"><span class="banner-label">'+icon('calendar',16)+' HOY · '+esc(cap(date(today,longDay)))+'</span><h2>Mi pedido</h2><div class="banner-meta">'+badge(p.status)+'<span>'+icon('clock',16)+' '+(p.enabled?cutoffLabel(p):'Sin servicio')+'</span>'+timer(p,day,at)+'</div></div><div class="banner-art">'+icon('menu',155)+'</div></section>'+
      '<section class="panel my-date"><label class="field compact">Fecha de entrega<select data-control="myDay">'+(available.length?available.map(d=>option(d,cap(date(d,longDay))+(K.plan(s,d,at).status==='Cerrada'?' · cerrada':''),day)).join(''):option(day,'Sin fechas disponibles',day))+'</select></label>'+
      '<div><span class="label">ESTADO DEL PEDIDO</span><div>'+badge(o?.status || 'Sin pedido')+'</div></div>'+
      (o?.status==='Confirmado'?'<div class="order-current"><strong>'+esc(o.dishName)+'</strong>'+(o.details?'<small>'+esc(o.details)+'</small>':'')+'</div>':'')+'</section>'+
      (!editable?'<div class="callout">'+icon('alert',19)+'<span>'+(p.enabled?'La jornada cerró. Podés consultar tu pedido desde Mi historial.':'No hay servicio de catering para esta fecha.')+'</span></div>':'')+
      '<div class="menu-head"><div><h2>Menú disponible</h2><p>Seleccioná un plato para esta fecha.</p></div><label class="field compact">Categoría<select data-control="category">'+option('','Todas las categorías',ui.category)+categories.map(c=>option(c,c,ui.category)).join('')+'</select></label></div>'+
      '<div class="dish-grid" role="group" aria-label="Elegí un plato">'+(filtered.length?filtered.map(d=>'<label class="dish-card'+(ui.draft.dish===d.id?' picked':'')+'">'+image(d)+'<span class="dish-description"><span class="dish-category">'+esc(d.category)+'</span>'+
      '<span class="dish-title">'+esc(d.name)+'</span><span>'+esc(d.description)+'</span><small>'+esc(d.ingredients)+'</small><span class="tags">'+d.tags.split(',').map(t=>t.trim()).filter(Boolean).map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+(!d.active?badge('Inactivo'):'')+'</span></span>'+
      '<input aria-label="'+esc(d.name)+'" type="radio" name="dish" value="'+esc(d.id)+'" '+(ui.draft.dish===d.id?'checked':'')+' '+(!editable?'disabled':'')+'></label>').join(''):empty('Sin platos disponibles','Consultá al equipo de Administración.'))+'</div>'+
      (editable?'<section class="panel review"><div><h2>Detalles del pedido</h2><p>Las solicitudes especiales están sujetas a la disponibilidad del catering y no garantizan la ausencia de alérgenos.</p></div>'+
      '<label class="field"><span class="sr-only">Detalles del pedido</span><textarea id="details" maxlength="250" rows="3" placeholder="Por ejemplo, sin cebolla">'+esc(ui.draft.details)+'</textarea><small id="char-count">'+ui.draft.details.length+' / 250</small></label>'+
      '<div class="actions">'+(o?.status==='Confirmado'?button('Cancelar pedido','cancel-mine',{kind:'danger'}):'')+
      button(o?.status==='Confirmado'?'Revisar cambios':'Revisar pedido','review',{kind:'primary',icon:'check',attrs:ui.draft.dish?'':'disabled'})+'</div></section>':'');
  }
  function filters(ui, dishes, own=false) {
    return '<div class="filter-row">'+(own?'<label class="field compact">Fecha del pedido<input type="date" data-control="historyDay" value="'+esc(ui.historyDay)+'"></label>':
      '<label class="field compact">Buscar empleado<input type="search" data-control="search" placeholder="Nombre o apellido" value="'+esc(ui.search)+'"></label>')+
      '<label class="field compact">Plato<select data-control="filterDish">'+option('','Todos los platos',ui.filterDish)+dishes.map(d=>option(d,d,ui.filterDish)).join('')+'</select></label>'+
      '<label class="field compact">Estado<select data-control="filterStatus">'+option('','Todos los estados',ui.filterStatus)+['Confirmado','Cancelado'].map(v=>option(v,v,ui.filterStatus)).join('')+'</select></label>'+
      '<label class="field compact">Ordenar<select data-control="sort">'+(own?[['recent','Fecha más reciente'],['old','Fecha más antigua'],['dish','Plato de A a Z'],['status','Estado de A a Z']]:[['recent','Carga más reciente'],['old','Carga más antigua'],['name','Empleado de A a Z'],['dish','Plato de A a Z'],['status','Estado de A a Z']]).map(([v,l])=>option(v,l,ui.sort)).join('')+'</select></label></div>';
  }
  const normalize = v => v.toLocaleLowerCase('es-AR').normalize('NFD').replace(/\p{Diacritic}/gu,'');
  function tableOrders(s,u,ui,at,own=false) {
    const today = K.dateOf(at);
    const scope = s.orders.filter(o=>own?o.user===u.id:o.day===ui.adminDay);
    const list = scope.filter(o=>(!ui.filterDish || o.dishName===ui.filterDish) && (!ui.filterStatus || o.status===ui.filterStatus) &&
      (own ? !ui.historyDay || o.day===ui.historyDay : normalize(o.name).includes(normalize(ui.search))));
    const compare = (a,b) => own?a.day.localeCompare(b.day):a.created-b.created;
    const keys = {name:'name',dish:'dishName',status:'status'};
    list.sort((a,b)=>keys[ui.sort]?a[keys[ui.sort]].localeCompare(b[keys[ui.sort]],'es-AR'):ui.sort==='old'?compare(a,b):compare(b,a));
    return filters(ui,[...new Set(scope.map(o=>o.dishName))].sort((a,b)=>a.localeCompare(b,'es-AR')),own)+
      (list.length?'<div class="table-wrap"><table><thead><tr><th>'+(own?'Fecha':'Empleado')+'</th><th>Plato</th><th>Detalles del pedido</th><th>'+(own?'Confirmación':'Fecha y hora de carga')+'</th>'+
      (!own?'<th>Última modificación</th>':'')+'<th>Estado</th>'+(!own?'<th>Acciones</th>':'')+'</tr></thead><tbody>'+
      list.map(o=>'<tr><td><strong>'+(own?date(o.day):esc(o.name))+'</strong>'+(own&&o.day>today?'<small class="future">Pedido futuro</small>':'')+'</td><td>'+esc(o.dishName)+'</td><td>'+esc(o.details || '—')+'</td><td>'+stamp(o.created)+'</td>'+
      (!own?'<td>'+stamp(o.updated)+(o.modified?'<small>'+esc(o.byName || K.name(K.user(s,o.by)))+(o.byRole==='admin'?' · Administración':'')+'</small>':'')+'</td>':'')+
      '<td>'+badge(o.status)+'</td>'+(!own?'<td><div class="row-actions">'+button('Editar','order-form',{kind:'quiet',attrs:'data-id="'+esc(o.user)+'"'})+(o.status==='Confirmado'?button('Cancelar','cancel-order',{kind:'quiet danger-text',attrs:'data-id="'+esc(o.user)+'"'}):'')+'</div></td>':'')+'</tr>').join('')+'</tbody></table></div>':
      empty('Sin pedidos para mostrar','Probá con otra fecha o ajustá los filtros.','bag'));
  }
  function orders(s,u,ui,at) {
    const p = K.plan(s,ui.adminDay,at);
    const waiting = K.pending(s,ui.adminDay);
    const totals = K.counts(K.rows(s,ui.adminDay));
    return heading('Gestión de pedidos','Consultá y actualizá los almuerzos de cada jornada.',dateInput(ui.adminDay,'adminDay'))+
      '<div class="toolbar">'+badge(p.status)+badge(K.sendStatus(s,ui.adminDay))+'<div class="actions">'+
      (p.enabled?'<span class="order-deadline">'+esc(cutoffLabel(p))+'</span>':'')+(p.canReopen?button('Reabrir jornada','reopen',{icon:'clock'}):'')+button('Ver pendientes ('+waiting.length+')','pending',{icon:'users'})+
      button('Crear pedido','order-form',{kind:'primary',icon:'plus',attrs:p.enabled?'':'disabled'})+'</div></div>'+
      '<section class="panel table-panel">'+tableOrders(s,u,ui,at)+'</section>'+
      '<section class="panel summary"><div class="section-head"><div><h2>Resumen de cantidades</h2><p>'+K.rows(s,ui.adminDay).length+' pedidos confirmados</p></div>'+button('Exportar y enviar','nav',{attrs:'data-page="catering"',icon:'export'})+'</div>'+
      (totals.length?'<div class="summary-items">'+totals.map(([d,n])=>'<span><strong>'+n+'</strong>'+esc(d)+'</span>').join('')+'</div>':'')+'</section>';
  }
  function history(s,u,ui,at) {
    return heading('Mi historial','Revisá tus pedidos anteriores, futuros y cancelados.')+'<section class="panel table-panel">'+tableOrders(s,u,ui,at,true)+'</section>';
  }
  function upcoming(s,u,ui,at) {
    const today=K.dateOf(at);
    const dates=K.dates(s,at).filter(day=>day>today);
    return heading('Próximos pedidos','Elegí una fecha habilitada y reservá tu almuerzo con anticipación.')+
      (dates.length?'<div class="upcoming-list">'+dates.map(day=>{
        const p=K.plan(s,day,at);
        const order=K.order(s,day,u.id);
        return '<article class="panel upcoming-row"><span class="stat-icon blue">'+icon('calendar',19)+'</span><div><h2>'+esc(cap(date(day,longDay)))+'</h2><p>'+esc(cutoffLabel(p))+(order?.status==='Confirmado'?' · '+esc(order.dishName):'')+'</p></div>'+
          badge(p.status==='Cerrada'?'Cerrada':order?.status || 'Sin pedido')+button(order?.status==='Confirmado'||p.status==='Cerrada'?'Ver jornada':'Elegir plato','select-day',{attrs:'data-day="'+day+'"'})+'</article>';
      }).join('')+'</div>':'<section class="panel">'+empty('Sin próximas fechas habilitadas','Las próximas jornadas aparecen al habilitarlas en el calendario.','calendar')+'</section>');
  }
  function settings(s) {
    return heading('Configuración','Administrá el reloj y los datos locales del prototipo.')+
      '<div class="settings-grid"><section class="panel config"><h2>Reloj de demostración</h2><p>Zona horaria de Buenos Aires. Hora actual de la app · '+stamp(K.now(s))+'</p>'+
      '<div class="actions">'+button('Simular tiempo','clock',{icon:'clock',kind:'primary'})+'</div></section>'+
      '<section class="panel config"><h2>Datos de demostración</h2><p>Restaurá el menú, las cuentas, los pedidos y las configuraciones iniciales de este navegador.</p>'+
      '<div class="actions">'+button('Restablecer datos demo','reset-demo',{kind:'danger'})+'</div></section></div>';
  }
  function menu(s,u,ui,at) {
    const today=K.dateOf(at);
    return heading('Gestión del menú','Administrá los platos disponibles para todas las jornadas.',button('Crear plato','dish-form',{kind:'primary',icon:'plus'}))+
      '<div class="dish-grid admin-dishes">'+s.dishes.map(d=>{
        const linked=s.orders.some(o=>o.dish===d.id);
        const future=s.orders.filter(o=>o.dish===d.id&&o.status==='Confirmado'&&o.day>today).length;
        return '<article class="dish-card">'+image(d)+'<div class="dish-description"><span class="dish-category">'+esc(d.category)+' '+badge(d.active?'Activo':'Inactivo')+'</span><h3>'+esc(d.name)+'</h3><p>'+esc(d.description)+'</p><small>'+esc(d.ingredients)+'</small>'+
          (d.tags?'<div class="tags">'+esc(d.tags)+'</div>':'')+(!d.active&&future?'<p class="form-error">'+future+' pedidos futuros requieren revisión.</p>':'')+
          '<div class="row-actions">'+button('Editar','dish-form',{kind:'quiet',attrs:'data-id="'+esc(d.id)+'"'})+
          button(d.active?'Deshabilitar':'Habilitar','dish-toggle',{kind:'quiet',attrs:'data-id="'+esc(d.id)+'"'})+
          (!linked?button('Eliminar','dish-delete',{kind:'quiet danger-text',attrs:'data-id="'+esc(d.id)+'"'}):'')+'</div></div></article>';
      }).join('')+'</div>';
  }
  function employees(s,u,ui) {
    const list=s.users.filter(account=>normalize(K.name(account)+' '+account.login+' '+account.email).includes(normalize(ui.peopleSearch)));
    return heading('Gestión de empleados','Creá cuentas, actualizá sus permisos y consultá sus pedidos.',button('Crear empleado','employee-form',{kind:'primary',icon:'plus'}))+
      '<section class="panel table-panel"><div class="filter-row"><label class="field compact">Buscar empleados<input type="search" data-control="peopleSearch" value="'+esc(ui.peopleSearch)+'" placeholder="Nombre, usuario o correo"></label></div>'+
      (list.length?'<div class="table-wrap"><table><thead><tr><th>Nombre y apellido</th><th>Usuario</th><th>Correo electrónico</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>'+
      list.map(account=>'<tr><td><strong>'+esc(K.name(account))+'</strong></td><td>'+esc(account.login)+'</td><td>'+esc(account.email)+'</td><td>'+(account.role==='admin'?'Administrador':'Empleado')+'</td><td>'+badge(account.active?'Activo':'Inactivo')+'</td>'+
      '<td><div class="row-actions">'+[['Editar','employee-form'],['Contraseña','password'],['Historial','employee-history'],...(account.id===u.id?[]:[[account.active?'Desactivar':'Activar','employee-toggle']])].map(([label,key])=>button(label,key,{kind:'quiet',attrs:'data-id="'+esc(account.id)+'"'})).join('')+'</div></td></tr>').join('')+
      '</tbody></table></div>':empty('Sin resultados','Probá con otro nombre, usuario o correo.','users'))+'</section>';
  }
  function calendar(s,u,ui,at) {
    const first=ui.month+'-01';
    const start=K.add(first,-((K.dow(first)+6)%7));
    const days=Array.from({length:42},(_,i)=>K.add(start,i));
    const p=K.plan(s,ui.calendarDay,at);
    const symbols={open:'✓',closed:'×',off:'−',extra:'+',holiday:'!'};
    return heading('Calendario y horarios','Configurá los días de entrega y sus fechas límite de carga.')+
      '<div class="settings-grid"><section class="panel month"><div class="section-head"><h2>'+esc(cap(date(first,monthFmt)))+'</h2><div class="actions">'+
      button('Mes anterior','month',{attrs:'data-step="-1"'})+button('Mes siguiente','month',{attrs:'data-step="1"'})+'</div></div>'+
      '<div class="calendar-grid">'+['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(v=>'<span class="weekday">'+v+'</span>').join('')+
      days.map(day=>{const plan=K.plan(s,day,at);const tone=plan.exception?(plan.enabled?'extra':'holiday'):plan.enabled?(plan.status==='Cerrada'?'closed':'open'):'off';
        const classes=(day===ui.calendarDay?' chosen':'')+(day.slice(0,7)!==ui.month?' other':'')+' '+tone;
        return '<button class="date-cell'+classes+'" type="button" data-action="calendar-day" data-day="'+day+'" '+(day===ui.calendarDay?'aria-pressed="true"':'aria-pressed="false"')+' aria-label="'+esc(cap(date(day,longDay))+', '+plan.status+(plan.exception?', '+(plan.exception.reason || 'Excepción'):''))+'">'+Number(day.slice(-2))+'<span class="date-status" aria-hidden="true">'+symbols[tone]+'</span></button>';}).join('')+'</div>'+
      '<div class="legend">'+[['open','Abierta'],['closed','Cerrada'],['off','No habilitada'],['extra','Extraordinaria'],['holiday','Feriado o excepción']].map(([tone,label])=>'<span class="dot"><span class="legend-symbol" aria-hidden="true">'+symbols[tone]+'</span>'+label+'</span>').join('')+'</div>'+
      '<div class="calendar-selection"><strong>Entrega · '+esc(cap(date(ui.calendarDay,longDay)))+'</strong>'+badge(p.status)+(p.enabled?'<p class="order-deadline">'+esc(cutoffLabel(p))+'</p>':'')+(p.exception?'<p>'+esc(p.exception.reason || 'Excepción')+'</p>':'')+'<div class="actions">'+
      button(p.enabled?'Configurar jornada':'Agregar jornada','exception',{icon:'edit'})+(p.exception?button('Quitar excepción','exception-remove',{kind:'danger'}):'')+
      (p.canReopen?button('Reabrir jornada','reopen',{attrs:'data-day="'+ui.calendarDay+'"',icon:'clock'}):'')+'</div></div></section>'+
      '<section class="panel config"><h2>Configuración semanal</h2><p>El plazo semanal vence el día anterior a la entrega. Hora de Buenos Aires (UTC−03:00).</p><form id="schedule-form">'+
      '<div class="form-grid"><label class="field">Hora límite general<input type="time" name="cutoff" value="'+esc(s.settings.cutoff)+'" required></label><label class="field">Anticipación (días)<input type="number" name="advance" min="1" max="365" value="'+s.settings.advance+'" required></label></div>'+
      [1,2,3,4,5,6,0].map(i=>'<div class="weekly-row"><label class="check-field"><input type="checkbox" name="day'+i+'" '+(s.settings.week[i].enabled?'checked':'')+'>'+dayNames[i]+'</label><label class="field compact"><span class="sr-only">Hora de '+dayNames[i]+'</span><input type="time" name="time'+i+'" value="'+esc(s.settings.week[i].time)+'"></label></div>').join('')+
      '<p class="hint">Los días sin horario propio usan la hora límite general.</p><button class="btn primary">Guardar calendario</button></form></section></div>';
  }
  function catering(s,u,ui) {
    const c=s.catering;
    const m=K.preview(s,ui.adminDay);
    return heading('Configuración del catering','Prepará el listado y gestioná los envíos simulados.',dateInput(ui.adminDay,'adminDay'))+
      '<div class="settings-grid"><section class="panel config"><h2>Proveedor y correo</h2><form id="catering-form">'+
      '<label class="field">Proveedor<input name="provider" required value="'+esc(c.provider)+'"></label>'+
      '<label class="field">Destinatarios<input name="to" required value="'+esc(c.to)+'"><small>Separá las direcciones con comas.</small></label>'+
      '<label class="field">Asunto<input name="subject" required value="'+esc(c.subject)+'"><small>Usá {fecha} para agregar la fecha de los pedidos.</small></label>'+
      '<label class="field">Mensaje introductorio<textarea name="intro" rows="3">'+esc(c.intro)+'</textarea></label>'+
      '<label class="field">Firma<textarea name="signature" rows="2">'+esc(c.signature)+'</textarea></label>'+
      '<label class="check-field"><input type="checkbox" name="auto" '+(c.auto?'checked':'')+'> Envío automático simulado al cierre</label><button class="btn primary">Guardar catering</button></form></section>'+
      '<section class="panel config"><div class="section-head"><div><h2>Envío al catering</h2><p>'+m.count+' pedidos confirmados de la jornada</p></div>'+badge(K.sendStatus(s,ui.adminDay))+'</div>'+
      '<div class="callout">'+icon('mail',18)+'<span>Envío simulado. Se registra en el historial local.</span></div>'+
      '<dl class="mail-meta"><dt>Destinatarios</dt><dd>'+esc(m.recipients.join(', '))+'</dd><dt>Asunto</dt><dd>'+esc(m.subject)+'</dd></dl><pre class="mail-preview">'+esc(m.body)+'</pre>'+
      '<div class="actions wrap">'+button('Vista previa del texto','text-preview',{icon:'export'})+button('Descargar Excel','xlsx',{icon:'export'})+
      button(K.sendStatus(s,ui.adminDay)==='Desactualizado'?'Reenviar al catering':'Enviar al catering','send',{kind:'primary',icon:'mail'})+'</div></section></div>';
  }
  function shipments(s,u,ui) {
    const sends=s.sends.map((e,i)=>({e,i})).filter(({e})=>!ui.sendDay||e.day===ui.sendDay);
    return heading('Historial de envíos','Consultá los listados simulados y el contenido original de cada envío.')+
      '<section class="panel table-panel"><div class="filter-row">'+dateInput(ui.sendDay,'sendDay','Filtrar por fecha').replace(' required','')+button('Ver todos','clear-send')+'</div>'+
      (sends.length?'<div class="table-wrap"><table><thead><tr><th>Fecha de pedidos</th><th>Fecha y hora del envío</th><th>Destinatarios</th><th>Pedidos</th><th>Tipo</th><th>Estado</th><th>Responsable</th><th>Acciones</th></tr></thead><tbody>'+
      sends.map(({e,i})=>'<tr><td><strong>'+date(e.day)+'</strong></td><td>'+stamp(e.at)+'</td><td>'+esc(e.recipients.join(', '))+'</td><td>'+e.count+'</td><td>'+e.type+'</td><td>'+badge(K.latest(s,e.day)===e&&K.sendStatus(s,e.day)==='Desactualizado'?'Desactualizado':e.status)+'</td><td>'+esc(e.by)+'</td><td><div class="row-actions">'+button('Ver correo','sent-preview',{kind:'quiet',attrs:'data-id="'+esc(e.id || i)+'"'})+
      (K.latest(s,e.day)===e&&K.sendStatus(s,e.day)==='Desactualizado'?button('Reenviar','send',{kind:'quiet',attrs:'data-day="'+e.day+'"'}):'')+'</div></td></tr>').join('')+'</tbody></table></div>':
      empty('Sin envíos para mostrar','Los envíos simulados aparecerán en esta sección.','mail'))+'</section>';
  }
  function notices(s,u,ui) {
    const list=s.notices.filter(n=>n.user===u.id);
    return heading('Notificaciones y recordatorios','Consultá las novedades de tus jornadas de almuerzo.',button('Marcar como leídas','read-notices',{icon:'check',attrs:list.some(n=>!n.read)?'':'disabled'}))+
      (u.role==='admin'?'<div class="settings-grid notices-grid">':'')+
      '<section class="panel config"><h2>Notificaciones internas</h2>'+(list.length?'<ul class="notifications">'+list.map(n=>'<li class="'+(!n.read?'new':'')+'"><span class="stat-icon blue">'+icon('bell',17)+'</span><div><strong>'+esc(n.message)+'</strong><small>'+stamp(n.at)+' · '+esc(n.type)+'</small></div></li>').join('')+'</ul>':empty('Estás al día','Acá vas a ver las novedades de tus pedidos.','bell'))+'</section>'+
      (u.role==='admin'?'<section class="panel config"><h2>Recordatorios simulados</h2><form id="reminder-form"><label class="field">Minutos antes del cierre<input name="minutes" value="'+esc(s.settings.reminders.join(', '))+'" placeholder="60, 15"><small>Separá los valores con comas.</small></label><button class="btn primary">Guardar recordatorios</button></form>'+
      '<div class="notice-manual">'+dateInput(ui.adminDay,'adminDay')+button('Recordar a pendientes','remind',{icon:'bell'})+'</div></section></div>':'');
  }
  window.Views={esc,cap,dayNames,date,longDay,stamp,icon,button,option,badge,empty,heading,login,shell,remaining,dashboard,mine,history,upcoming,settings,orders,menu,employees,calendar,catering,shipments,notices,safeImage};
})();

