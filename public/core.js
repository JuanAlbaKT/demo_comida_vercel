(function (root) {
  'use strict';
  const zone = 'America/Argentina/Buenos_Aires';
  const clockFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short', timeStyle: 'medium' });
  const local = n => clockFormat.format(new Date(n)).replace(' ', 'T');
  const dateOf = n => local(n).slice(0, 10);
  const instant = (day, time) => Date.parse(day + 'T' + time + (time.length === 5 ? ':00' : '') + '-03:00');
  const add = (day, delta) => new Date(Date.parse(day + 'T12:00:00Z') + delta * 86400000).toISOString().slice(0, 10);
  const dow = day => new Date(day + 'T12:00:00Z').getUTCDay();
  const validDay = day => /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && add(day, 0) === day;
  const validTime = time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  const displayDay = day => day.split('-').reverse().join('/');
  const uid = () => globalThis.crypto.randomUUID();
  const name = u => u ? u.first + ' ' + u.last : 'Cuenta desconocida';
  const now = s => s.clock ?? Date.now();
  const user = (s, id) => s.users.find(u => u.id === id);
  const staff = s => s.users.filter(u => u.active && u.role === 'employee');
  const fail = message => { throw new Error(message); };
  function actor(s, id, admin = false) {
    const u = user(s, id);
    if (!u?.active || (admin && u.role !== 'admin')) fail('No tenés permiso para realizar esta acción.');
    return u;
  }
  function plan(s, day, at = now(s)) {
    const exception = s.exceptions[day];
    const weekly = s.settings.week[dow(day)];
    const enabled = exception?.enabled ?? weekly?.enabled ?? false;
    const time = exception?.time || weekly?.time || s.settings.cutoff;
    const reopen = s.reopened[day];
    const cutoffDay = reopen ? dateOf(reopen) : exception?.cutoffDay || add(day,-1);
    const cutoff = reopen || instant(cutoffDay,time);
    const status = !enabled ? 'No habilitada' : at >= cutoff ? 'Cerrada' : reopen ? 'Reabierta' : 'Abierta';
    return { id:day, day, enabled, exception, cutoff, cutoffDay, time:reopen ? local(reopen).slice(11,16) : time,
      status, canReopen:status==='Cerrada' && at < instant(add(day,-1),'23:59') };
  }
  function dates(s, at = now(s)) {
    const today = dateOf(at);
    const upcoming = Array.from({ length: s.settings.advance + 1 }, (_, i) => add(today, i)).filter(day => plan(s, day, at).enabled);
    const reopened = Object.keys(s.reopened).filter(day => day < today && plan(s,day,at).status === 'Reabierta');
    return [...upcoming, ...reopened.sort()];
  }
  const order = (s, day, id) => s.orders.find(o => o.day === day && o.user === id);
  const confirmed = (s, day) => s.orders.filter(o => o.day === day && o.status === 'Confirmado');
  function pending(s, day) {
    const ordered = new Set(confirmed(s, day).map(o => o.user));
    return staff(s).filter(u => !ordered.has(u.id));
  }
  const rows = (s, day) => confirmed(s, day).map(o => [o.name, o.dishName, o.details]).sort((a,b) => a[0].localeCompare(b[0], 'es-AR'));
  function counts(list) {
    const grouped = new Map();
    list.forEach(([, dish]) => grouped.set(dish, (grouped.get(dish) || 0) + 1));
    return [...grouped].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es-AR'));
  }
  const plain = list => list.map(row => row.filter(Boolean).join(' — ')).join('\n');
  const signature = list => JSON.stringify(list);
  const latest = (s, day) => s.sends.find(e => e.day === day && e.status !== 'Error de simulación');
  function sendStatus(s, day) {
    const entry = latest(s, day);
    if (entry && entry.signature !== signature(rows(s, day))) return 'Desactualizado';
    return s.sends.find(e => e.day === day)?.status || 'Pendiente de envío';
  }
  function notify(s, ids, message, at = now(s), type = 'Interna') {
    [ids].flat().forEach(id => s.notices.unshift({ id:uid(), user:id, message, at, type, read:false }));
  }
  const admins = s => s.users.filter(u => u.active && u.role === 'admin').map(u => u.id);
  function change(s, actorId, form, at = now(s)) {
    const operator = actor(s, actorId);
    const { day, dish, cancel } = form;
    const id = form.user || operator.id;
    const target = user(s, id);
    if (!validDay(day) || !target || (id !== operator.id && operator.role !== 'admin')) fail('No tenés acceso a ese pedido.');
    const old = order(s, day, id);
    const p = plan(s, day, at);
    if (!p.enabled && !cancel) fail('La jornada no está habilitada.');
    const inWindow = day >= dateOf(at) && day <= add(dateOf(at), s.settings.advance);
    if (operator.role !== 'admin' && p.status !== 'Reabierta' && (p.status !== 'Abierta' || !inWindow)) fail('Ya no podés cambiar pedidos para esta fecha.');
    const wasConfirmed = old?.status === 'Confirmado';
    if (cancel) {
      if (!wasConfirmed) fail('No hay un pedido confirmado para cancelar.');
      old.status = 'Cancelado';
    } else {
      const item = s.dishes.find(d => d.id === dish);
      const details = String(form.details ?? '').trim();
      const keep = wasConfirmed && old.dish === dish;
      if (!target.active && !wasConfirmed) fail('La cuenta está inactiva.');
      if (!item || (!item.active && !keep)) fail('Elegí un plato disponible.');
      if (details.length > 250) fail('Los detalles admiten hasta 250 caracteres.');
      if (keep && details === old.details) return false;
      const values = { day, user: id, name: old?.name || name(target), dish, dishName: keep ? old.dishName : item.name,
        details, status: 'Confirmado', created: wasConfirmed ? old.created : at };
      if (old) Object.assign(old, values);
      else s.orders.push({id:uid(),...values});
    }
    Object.assign(order(s, day, id), { updated: at, by: operator.id, byName: name(operator), byRole: operator.role, modified: Boolean(wasConfirmed || old?.modified) });
    const action = cancel ? 'cancelado' : wasConfirmed ? 'modificado' : 'confirmado';
    notify(s, id, 'Pedido del ' + displayDay(day) + ' ' + action + (operator.role === 'admin' && operator.id !== id ? ' por Administración.' : '.'), at);
    if (sendStatus(s, day) === 'Desactualizado') notify(s, admins(s), 'El listado del ' + displayDay(day) + ' cambió después del envío y requiere reenvío.', at);
    return true;
  }
  const recipients = text => String(text).split(/[\s,;]+/).filter(Boolean);
  const emailOk = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  function preview(s, day) {
    const list = rows(s, day);
    const c = s.catering;
    const body = [c.intro, 'Kopius · ' + displayDay(day), plain(list) || 'Sin pedidos confirmados.',
      ['Resumen de cantidades', ...counts(list).map(([dish, qty]) => dish + ' — ' + qty), 'Total de pedidos: ' + list.length].join('\n'),
      c.signature].filter(Boolean).join('\n\n');
    return { recipients: recipients(c.to), subject: c.subject.replaceAll('{fecha}', displayDay(day)), body, count: list.length, signature: signature(list) };
  }
  function send(s, day, actorId, type = 'Manual', at = now(s)) {
    const auto = type === 'Automático';
    const operator = auto ? null : actor(s, actorId, true);
    if (!validDay(day)) fail('Elegí una fecha válida.');
    const message = preview(s, day);
    const previous = latest(s, day);
    if (auto && s.sends.some(e => e.day === day && e.signature === message.signature && e.status !== 'Error de simulación')) return false;
    const invalid = !message.recipients.length || message.recipients.some(value => !emailOk(value)) || !message.subject.trim();
    const status = invalid ? 'Error de simulación' : previous ? 'Reenviado (simulado)' : 'Enviado (simulado)';
    const entry = { id:uid(), ...message, day, at, type, status, by: operator ? name(operator) : 'Sistema', byId:operator?.id || null };
    s.sends.unshift(entry);
    notify(s, admins(s), invalid ? 'Error de configuración del correo para el ' + displayDay(day) + '.' : status + ' · pedidos del ' + displayDay(day) + '.', at);
    return entry;
  }
  function remind(s, day, actorId, at = now(s), minutes) {
    if (actorId) actor(s, actorId, true);
    const waiting = pending(s, day);
    notify(s, waiting.map(u => u.id), 'Tu pedido del ' + displayDay(day) + ' está pendiente.' + (minutes ? ' Faltan menos de ' + minutes + ' min para el cierre.' : ''), at, 'Recordatorio simulado');
    return waiting.length;
  }
  function tick(s, at = now(s)) {
    const since = s.checked;
    s.checked = at;
    if (at <= since) return at < since;
    let changed = false;
    const today = dateOf(at);
    const first = dateOf(since);
    const candidates = new Set([...Object.keys(s.reopened), ...Object.keys(s.exceptions)]);
    for (let day = add(first,1); day <= add(today,2); day = add(day,1)) candidates.add(day);
    for (const day of [...candidates].sort()) {
      const p = plan(s, day, at);
      if (!p.enabled) continue;
      for (const minutes of s.settings.reminders) {
        const threshold = p.cutoff - minutes * 60000;
        const key = day + '/' + p.cutoff + '/' + minutes;
        if (threshold > since && threshold <= at && at < p.cutoff && !s.jobs[key]) {
          s.jobs[key] = true;
          changed = true;
          const total = remind(s, day, null, at, minutes);
          notify(s, admins(s), 'Cierre en menos de ' + minutes + ' min para el ' + displayDay(day) + '. Pendientes: ' + total + '.', at);
        }
      }
      if (p.cutoff > since && p.cutoff <= at && closeJourney(s,day,p,at)) changed=true;
    }
    return changed;
  }
  function reopen(s, id, day, date, time, at = now(s)) {
    actor(s, id, true);
    const cutoff = validDay(date) && validTime(time) && instant(date, time);
    if (!cutoff || date >= day || !plan(s,day,at).canReopen || cutoff <= at) fail('Elegí una fecha y hora futuras, anteriores al día de entrega.');
    s.reopened[day] = cutoff;
    notify(s, s.users.filter(u => u.active).map(u => u.id), 'Se reabrió la jornada del ' + displayDay(day) + ' hasta el ' + displayDay(date) + ' a las ' + time + ' hs.', at);
  }
  function exception(s, id, day, value, approved = false, at = now(s)) {
    actor(s, id, true);
    if (!validDay(day) || (value?.time && !validTime(value.time))) fail('Revisá la fecha y la hora.');
    if (value?.cutoffDay && (!validDay(value.cutoffDay) || value.cutoffDay >= day)) fail('La fecha límite debe ser anterior al día de entrega.');
    const previous = plan(s,day,at);
    const enabled = value?.enabled ?? s.settings.week[dow(day)]?.enabled;
    const orders = confirmed(s, day);
    if (!enabled && orders.length && !approved) fail('Confirmá la cancelación de los pedidos de esa fecha.');
    if (value) s.exceptions[day] = value;
    else delete s.exceptions[day];
    delete s.reopened[day];
    if (!enabled) {
      orders.forEach(o => change(s, id, { day, user: o.user, cancel: true }, at));
      notify(s, s.users.filter(u=>u.active).map(u=>u.id), 'Se canceló la jornada del ' + displayDay(day) + '.', at);
    }
    reconcile(s,day,previous,at);
  }
  function reconcile(s,day,previous,at=now(s)) {
    const next=plan(s,day,at);
    if(day < dateOf(at) || next.status!=='Cerrada' || (previous.status==='Cerrada' && previous.cutoff===next.cutoff)) return;
    closeJourney(s,day,next,at);
  }
  function closeJourney(s,day,plan,at) {
    const key='cierre/'+day+'/'+plan.cutoff;
    if(s.jobs[key]) return false;
    s.jobs[key]=true;
    notify(s,admins(s),'Cierre automático de pedidos para el '+displayDay(day)+'. Pedidos confirmados: '+confirmed(s,day).length+'.',at);
    if(s.catering.auto) send(s,day,null,'Automático',at);
    return true;
  }
  function migrate(s, at=now(s)) {
    if(s.deadlineVersion===2) return s;
    s.deadlineVersion=2;
    if(s.settings.cutoff==='11:00') s.settings.cutoff='13:00';
    s.settings.advance=Math.max(1,s.settings.advance);
    for(const [day,cutoff] of Object.entries(s.reopened)) if(dateOf(cutoff)>=day) delete s.reopened[day];
    s.checked=Math.min(s.checked,instant(add(dateOf(at),-1),'00:00'));
    return s;
  }
  const dishes = [
    ['Milanesa de carne con papas fritas','Carne rebozada y crocante con papas doradas.','Carne vacuna, pan rallado, huevo, papas','Carnes',''],
    ['Pollo grillado con puré','Pechuga a la plancha con puré de papa cremoso.','Pollo, papa, leche, manteca','Pollo','Sin TACC'],
    ['Ravioles de ricota con salsa fileto','Pasta rellena con salsa de tomate y albahaca.','Harina, ricota, tomate, albahaca','Pastas','Vegetariano'],
    ['Ensalada César con pollo','Lechuga fresca, pollo y croutones con aderezo César.','Lechuga, pollo, parmesano, pan','Ensaladas',''],
    ['Bowl vegetariano de arroz y vegetales','Arroz integral con vegetales asados y un toque de limón.','Arroz, zanahoria, zapallo, garbanzos','Vegetariano','Vegetariano, Sin TACC'],
    ['Hamburguesa completa con papas','Hamburguesa a la plancha con queso, tomate y papas fritas.','Carne, pan, queso, tomate, papas','Carnes',''],
    ['Tarta de verduras con ensalada','Tarta de estación con una ensalada fresca.','Acelga, cebolla, huevo, harina, lechuga','Vegetariano','Vegetariano'],
    ['Bowl vegano de quinoa y vegetales','Quinoa, vegetales de estación y aderezo de limón.','Quinoa, garbanzos, pepino, tomate, limón','Vegano','Vegano, Sin TACC']
  ];
  const names = ['Juan Pérez','María García','Martín López','Lucía Fernández','Sofía Rodríguez','Nicolás Martínez','Camila González','Agustín Romero','Valentina Díaz','Santiago Torres'];
  function seed(at = Date.now()) {
    const today = dateOf(at);
    const s = {
      deadlineVersion:2, clock:null, checked:Math.min(at,instant(add(today,-1),'08:00')), session:null,
      settings: { week: Array.from({length:7}, (_, i) => ({ enabled:i === 2 || i === 4,time:'' })), cutoff:'13:00', advance:30, reminders:[60,15], zone },
      catering: { provider:'Catering Demo', to:'pedidos@example.com', subject:'Pedidos de almuerzo Kopius · {fecha}', intro:'Hola, equipo. Les compartimos los pedidos de almuerzo.', signature:'Equipo de Kopius', auto:true },
      users: [{ id:'admin', first:'Alex', last:'Morgan', login:'admin', password:'1234', email:'admin@example.com', role:'admin', active:true },
        ...names.map((n,i) => { const [first,last] = n.split(' '); return { id:'u'+i, first,last, login:i ? 'empleado'+(i+1) : 'empleado', password:i ? 'demo1234' : '4321', email:'empleado'+(i+1)+'@example.com', role:'employee',active:true }; })],
      dishes: dishes.map(([name,description,ingredients,category,tags],i) => ({id:'d'+i,name,description,ingredients,category,tags,image:'assets/plato-'+(i+1)+'.jpg',active:true})),
      orders:[], sends:[], notices:[], exceptions:{}, reopened:{}, jobs:{}
    };
    if (!plan(s,today,at).enabled) s.exceptions[today] = { enabled:true, time:'', reason:'Jornada de demostración' };
    function sample(day,i,dish,status='Confirmado') {
      const u = s.users[i+1];
      const created = Math.min(at,plan(s,day,at).cutoff-30*60000);
      s.orders.push({ id:uid(),day,user:u.id,name:name(u),dish:'d'+dish,dishName:s.dishes[dish].name,
        details:i%3===1?'Sin cebolla':i%3===2?'Guarnición por separado':'',status,created,updated:created,by:u.id,byRole:'employee' });
    }
    for (let i=1; i<=6; i++) sample(today,i,[0,0,1,1,4,7][i-1]);
    const history = Array.from({length:28},(_,i)=>add(today,-i-1)).filter(day=>plan(s,day,at).enabled);
    history.forEach((day,i) => { for (let j=0;j<5;j++) sample(day,j,(i+j)%8,(i+j)%6===0?'Cancelado':'Confirmado'); });
    history.slice(0,4).reverse().forEach(day=>send(s,day,null,'Automático',plan(s,day,at).cutoff));
    dates(s,at).filter(day=>day>today).slice(0,3).forEach((day,i) => { sample(day,i,i+3); sample(day,i+4,i+1,i===1?'Cancelado':'Confirmado'); });
    return s;
  }
  const api = { zone,local,dateOf,instant,add,dow,validDay,validTime,name,now,user,staff,actor,fail,plan,dates,order,confirmed,pending,rows,counts,plain,sendStatus,latest,notify,admins,change,recipients,emailOk,preview,send,remind,tick,reopen,exception,reconcile,migrate,seed };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Kopius = api;
})(globalThis);

