const $ = id => document.getElementById(id);
const defaults = {rent:12000,tax:4000,superHours:2,superRate:3000,peer:0,study:24000,ads:0,subs:1000,net:800,other:0,fee:0,bank:2,travel:0,count:60,months:12,paidHours:50,prep:15,admin:12,income:120000,hour:1500,mode:'month',experience:1,quality:1,format:'online',officePremium:5};
let data={...defaults},step=0;
const key='practice-monthly-v1';
try {
 const saved=localStorage.getItem(key);
 if(saved){
  const previous=JSON.parse(saved);
  for(const k of Object.keys(defaults)){
   if(Object.hasOwn(previous,k)) data[k]=previous[k];
  }
  if(!Object.hasOwn(previous,'paidHours') && previous.duration>0){
   data.paidHours=Number((data.count*previous.duration/60).toFixed(6));
  }
  $('save').checked=true;
 }
}catch{}
function persist(){try{if($('save').checked)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key)}catch{$('save').checked=false}}
$('save').onchange=persist;
const fmt=n=>Math.round(n).toLocaleString('ru-RU'), money=n=>fmt(n)+' ₽';
function field(k,title,min=0,max=100000000){return '<label>'+title+'<input required type="number" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+(k==='count'?1:'any')+'"></label>'}
function select(k,title,options){return '<label>'+title+'<select data-k="'+k+'">'+options.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label>'}
const grid=(...fields)=>'<div class="fields">'+fields.join('')+'</div>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const format=()=>select('format','Формат',[['online','Онлайн'],['office','В кабинете']]);
function calculate(){
 const d=data;
 const share=d.months/12;
 const plannedSessions=d.count*share;
 const paid=d.paidHours;
 const prep=d.count*d.prep/60;
 const total=paid+prep+d.admin;
 const learning=d.superHours*d.superRate+d.study/12+d.peer,fixed=learning+d.rent+d.tax+d.ads+d.subs+d.net+d.other;
 const targetIncome=d.mode==='month'?d.income:d.hour*total*share;
 const keep=(1-d.fee/100)*(1-d.bank/100),travel=d.format==='office'?d.travel:0;
 const formatFactor=d.format==='office'?1+d.officePremium/100:1;
 const factor=d.experience*d.quality*formatFactor;
 const adjusted=(fixed+targetIncome)*factor/plannedSessions;
 const netPerSession=d.mode==='month'?adjusted:Math.max(fixed/plannedSessions,adjusted);
 const base=(netPerSession+travel)/keep;
 // A monthly target allows the average workload to vary with the price.
 const sessions=d.mode==='month'?plannedSessions/factor:plannedSessions;
 const contribution=netPerSession;
 const variable=sessions*(base*(1-keep)+travel);
 const minimum=fixed===0?0:Math.ceil(fixed/(share*contribution)-1e-10);
 const revenue=sessions*base;
 return {meetings:sessions/share,paid,prep,total,fixed,variable,minimum,base,revenue,income:revenue-variable-fixed};
}
function refresh(){
 const output=$('summary') || $('result');
 if($('panel').querySelector('input:invalid')){
  output.textContent='Проверьте выделенное поле, чтобы увидеть расчёт.';
  if($('adjusted')) $('adjusted').textContent='';
  return;
 }
 const r=calculate();
 const price=r.base.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
 const workload=r.meetings.toLocaleString('ru-RU',{maximumFractionDigits:3});
 const plan=data.mode==='month'?'<p>Для желаемого дохода в среднем нужно '+workload+' сессий за рабочий месяц.</p>':'';
 output.innerHTML=
  '<h2 style="margin:12px 0">Рекомендуемая цена сессии</h2><div class="amount">'+price+'</div>'+
  row('Цена для достижения цели',price)+plan+
  row('Выручка в месяц',money(r.revenue))+
  row('Постоянные расходы в месяц',money(r.fixed))+
  row('Переменные расходы',money(r.variable))+
  row('<strong>Чистый доход на руки</strong>',money(r.income))+
  row('Для покрытия годовых расходов',r.minimum+' сессий/мес в рабочие месяцы');
 if($('adjusted')){
  $('adjusted').textContent=data.mode==='month'
   ? 'Базовая загрузка — '+data.count+' сессий в рабочий месяц. Для расчёта загрузки под выбранный доход делим её на коэффициенты опыта, квалификации и формата. Чем выше цена, тем меньше встреч нужно.'
   : 'При почасовой оплате расчёт ведётся по введённой загрузке с учётом опыта, квалификации и формата.';
 }
 if($('hours')){
  const hours=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ч';
  $('hours').innerHTML=row('Консультации',hours(r.paid))+row('Неоплачиваемая работа',hours(r.prep+data.admin))+
   row('Всего за рабочий месяц',hours(r.total))+row('Доля неоплачиваемого времени',fmt(100*(1-r.paid/r.total))+'%')+
   row('Встреч за год',(data.count*data.months).toLocaleString('ru-RU'));
 }
}
function valid(){const input=$('panel').querySelector('input:invalid');if(input)input.reportValidity();return !input}
function go(i){if(valid()){step=i;render()}}
function render(){
 const titles=['Расходы','Время','Доход','Результат'];
 $('steps').innerHTML=titles.map((s,i)=>'<button data-step="'+i+'" class="'+(i===step?'active':'')+'">'+s+'</button>').join('');
 let content;
 if(step===0)content='<h2>Расходы практики</h2>'+grid(field('rent','Аренда в месяц'),field('tax','Налоги и бухгалтерия в месяц'),field('superHours','Супервизия, часов в месяц'),field('superRate','Ставка супервизора за час'),...[['peer','Интервизии в месяц'],['study','Обучение за год'],['ads','Продвижение в месяц'],['subs','Подписки в месяц'],['net','Связь в месяц'],['other','Прочее в месяц'],['fee','Комиссия платформы, %',0,99.99],['bank','Эквайринг, %',0,99.99],['travel','Дорога за очную сессию']].map(a=>field(...a)));
 else if(step===1)content='<h2>Загрузка за рабочий месяц</h2>'+
 grid(field('count','Базовая загрузка, встреч в месяц',1,10000),field('months','Рабочих месяцев в году',0.01,12),
 field('prep','Подготовка и заметки, мин на встречу'),field('admin','Администрирование, часов в месяц'),
 field('paidHours','Всего часов консультаций в рабочем месяце',0.01,744))+
 '<p>Рабочих месяцев в году - с учётом отпусков и других перерывов</p>'+
 '<p>Администрирование включает запись, переносы, продвижение и бухгалтерию. Подготовку к встречам калькулятор прибавит отдельно.</p><div id="hours"></div>';
 else if(step===2)content='<h2>Доход и формат</h2>'+grid(select('mode','Цель расчёта',[['month','Доход за месяц'],['hour','Доход за рабочий час']]),data.mode==='month'?field('income','Желаемый доход в месяц'):field('hour','Желаемый доход за час'),select('experience','Опыт',[[.8,'До года · ×0,8'],[1,'1–3 года · ×1'],[1.2,'3–7 лет · ×1,2'],[1.4,'От 7 лет · ×1,4']]),select('quality','Дополнительная квалификация',[[1,'Без надбавки'],[1.1,'+10%'],[1.2,'+20%']]),format(),...(data.format==='office'?[field('officePremium','Надбавка за встречу в кабинете, %')]:[]))+'<p id="adjusted"></p>';
 else content='<div id="summary" aria-live="polite"></div>';
 $('result').hidden=step===3;
 $('result').parentElement.style.gridTemplateColumns=step===3?'1fr':'';
 $('panel').innerHTML=content+'<div class="actions">'+(step===3?'<button id="print" class="primary">Печать / PDF</button><button data-step="0">Изменить расчёт</button>':'<button class="primary" data-step="'+(step+1)+'">'+(step===2?'Рассчитать':'Далее · '+titles[step+1])+'</button>')+'</div>';
 document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k;el.value=data[k];el.oninput=()=>{if(el.validity.valid){data[k]=typeof defaults[k]==='number'?Number(el.value):el.value;persist()}if(['mode','format'].includes(k))render();else refresh()}});
 document.querySelectorAll('[data-step]').forEach(el=>el.onclick=()=>go(Number(el.dataset.step)));
 if($('print'))$('print').onclick=()=>{if(valid())window.print()};
 refresh();
}
render();
