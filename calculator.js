const $ = id => document.getElementById(id);
const defaults = {rent:12000,tax:4000,superHours:2,superRate:3000,peer:0,study:24000,ads:0,subs:1000,net:800,other:0,fee:0,bank:2,travel:0,count:60,months:12,duration:50,prep:15,admin:12,income:120000,hour:1500,mode:'month',experience:1,quality:1,format:'online',currency:'₽',officePremium:5};
let data={...defaults},step=0;
const key='practice-monthly-v1';
try{const saved=localStorage.getItem(key);if(saved){const previous=JSON.parse(saved);for(const k of Object.keys(defaults)){if(Object.hasOwn(previous,k))data[k]=previous[k]}if(typeof data.format==='number')data.format=data.format===1?'online':'office';$('save').checked=true}}catch{}
function persist(){try{if($('save').checked)localStorage.setItem(key,JSON.stringify(data));else localStorage.removeItem(key)}catch{$('save').checked=false}}
$('save').onchange=persist;
const fmt=n=>Math.round(n).toLocaleString('ru-RU'), money=n=>fmt(n)+' '+data.currency;
function field(k,title,min=0,max=100000000){return '<label>'+title+'<input required type="number" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+(['count','duration'].includes(k)?1:'any')+'"></label>'}
function select(k,title,options){return '<label>'+title+'<select data-k="'+k+'">'+options.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label>'}
const grid=(...fields)=>'<div class="fields">'+fields.join('')+'</div>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
const format=()=>select('format','Формат',[['online','Онлайн'],['office','В кабинете']]);
function calculate(){
 const d=data;
 const share=d.months/12;
 const sessions=d.count*share;
 const paid=d.count*d.duration/60;
 const prep=d.count*d.prep/60;
 const total=paid+prep+d.admin;
 const learning=d.superHours*d.superRate+d.study/12+d.peer,fixed=learning+d.rent+d.tax+d.ads+d.subs+d.net+d.other;
 const targetIncome=d.mode==='month'?d.income:d.hour*total*share;
 const keep=(1-d.fee/100)*(1-d.bank/100),travel=d.format==='office'?d.travel:0;
 const formatFactor=d.format==='office'?1+d.officePremium/100:1;
 const floor=(fixed/sessions+travel)/keep;
 const goal=((fixed+targetIncome)/sessions+travel)/keep;
 const adjusted=((fixed+targetIncome)/sessions*d.experience*d.quality*formatFactor+travel)/keep;
 const base=Math.ceil(Math.max(floor,adjusted)-1e-9);
 const contribution=base*keep-travel;
 const variable=sessions*(base*(1-keep)+travel);
 const minimum=fixed===0?0:Math.ceil(fixed/(share*contribution)-1e-10);
 const revenue=sessions*base;
 return {goal,paid,prep,total,fixed,variable,minimum,floor,base,revenue,sessions,travel,keep,income:revenue-variable-fixed};
}
function explainMinimum(r){
 const number=value=>value.toLocaleString('ru-RU',{maximumSignificantDigits:9});
 const amount=r.floor.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 const average=data.months===12
  ? 'Число встреч в месяц — '+number(r.sessions)+'.'
  : 'Среднее число встреч в месяц — '+data.count+' × '+number(data.months)+' ÷ 12 = '+number(r.sessions)+'.';
 const travel=r.travel?' Прибавляем дорогу за одну встречу — '+number(r.travel)+' '+data.currency+'.':'';
 const fees=r.keep<1?' После комиссий остаётся '+number(r.keep*100)+'% цены.':'';
 const fixed=number(r.fixed)+' ÷ '+number(r.sessions);
 const costs=r.travel?fixed+' + '+number(r.travel):fixed;
 const formula=r.keep<1?'('+costs+') ÷ '+number(r.keep):costs;
 return '<p>'+average+' Делим постоянные расходы на число встреч.'+travel+fees+'</p>'+
  '<p>'+formula+' ≈ '+amount+' '+data.currency+'. Округляем вверх до '+money(Math.ceil(r.floor-1e-9))+', чтобы покрыть расходы.</p>';
}
function refresh(){
 const output=$('summary') || $('result');
 if($('panel').querySelector('input:invalid')){
  output.textContent='Проверьте выделенное поле, чтобы увидеть расчёт.';
  if($('adjusted')) $('adjusted').textContent='';
  return;
 }
 const r=calculate();
 const minutes=new Intl.PluralRules('ru').select(data.duration);
 const unit={one:'минуту',few:'минуты',many:'минут'}[minutes] || 'минут';
 output.innerHTML=
  '<h2 style="margin:12px 0">Расчёт сессии</h2><div class="amount">'+money(r.base)+'</div>'+
  '<p>за '+data.duration+' '+unit+'</p>'+
  row('Цена для достижения цели',money(Math.ceil(r.goal-1e-9)))+
  row('Средний доход за месяц (выручка)',money(r.revenue))+
  row('Постоянные расходы в месяц',money(r.fixed))+
  row('Переменные расходы',money(r.variable))+
  row('<strong>Чистый доход на руки</strong>',money(r.income))+
  row('Для покрытия годовых расходов',r.minimum+' сессий/мес в рабочие месяцы')+
  row('Минимальная ставка (для покрытия расходов)',money(Math.ceil(r.floor-1e-9))+'/сессию')+
  explainMinimum(r);
 if($('adjusted')){
  $('adjusted').textContent='Доход и переменные расходы рассчитаны по цене '+money(r.base)+' за встречу с учётом опыта, квалификации и формата.';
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
 if(step===0)content='<h2>Расходы практики</h2>'+grid(select('currency','Валюта расчёта',['₽','₸','€','$','Br'].map(v=>[v,v])),field('rent','Аренда в месяц'),field('tax','Налоги и бухгалтерия в месяц'),field('superHours','Супервизия, часов в месяц'),field('superRate','Ставка супервизора за час'))+'<details><summary>Другие расходы и комиссии</summary>'+grid(...[['peer','Интервизии в месяц'],['study','Обучение за год'],['ads','Продвижение в месяц'],['subs','Подписки в месяц'],['net','Связь в месяц'],['other','Прочее в месяц'],['fee','Комиссия платформы, %',0,99.99],['bank','Эквайринг, %',0,99.99],['travel','Дорога за очную сессию']].map(a=>field(...a)))+'</details>';
 else if(step===1)content='<h2>Загрузка за рабочий месяц</h2>'+
 grid(field('count','Оплачиваемых встреч в месяц',1,10000),field('months','Рабочих месяцев в году',0.01,12),
 field('duration','Длительность встречи, мин',1,1440),field('prep','Подготовка и заметки, мин на встречу'),field('admin','Администрирование, часов в месяц'))+
 '<p>Укажите обычный рабочий месяц с учётом отмен. Вычтите из года отпуск и другие перерывы. Можно ввести 10,5 месяца. Если вы уже усреднили загрузку за год, укажите 12.</p>'+
 '<p>Администрирование включает запись, переносы, продвижение и бухгалтерию. Подготовку к встречам калькулятор прибавит отдельно.</p><div id="hours"></div>';
 else if(step===2)content='<h2>Доход и формат</h2>'+grid(select('mode','Цель расчёта',[['month','Доход за месяц'],['hour','Доход за рабочий час']]),data.mode==='month'?field('income','Желаемый доход за календарный месяц'):field('hour','Желаемый доход за час'),select('experience','Опыт',[[.8,'До года · ×0,8'],[1,'1–3 года · ×1'],[1.2,'3–7 лет · ×1,2'],[1.4,'От 7 лет · ×1,4']]),select('quality','Дополнительная квалификация',[[1,'Без надбавки'],[1.1,'+10%'],[1.2,'+20%']]),format(),...(data.format==='office'?[field('officePremium','Надбавка за встречу в кабинете, %')]:[]))+'<p id="adjusted"></p>';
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
