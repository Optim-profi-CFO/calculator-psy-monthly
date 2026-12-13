const $ = id => document.getElementById(id);
const defaults = {rent:20000,tax:4000,superHours:2,superRate:3000,peer:0,study:100000,ads:0,subs:1000,net:800,other:0,fee:0,bank:2,count:40,months:12,duration:50,prep:30,admin:12,income:120000,hour:1500,mode:'month'};
let data={...defaults},step=0;
const key='practice-monthly-v1';
try {
 const saved=localStorage.getItem(key);
 if(saved){
  const previous=JSON.parse(saved);
  for(const k of Object.keys(defaults)){
   if(Object.hasOwn(previous,k)) data[k]=previous[k];
  }
  if(!Object.hasOwn(previous,'duration') && previous.paidHours>0){
   data.duration=Number((previous.paidHours*60/data.count).toFixed(6));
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
function calculate(){
 const d=data;
 const share=d.months/12;
 const sessions=d.count*share;
 const paid=d.count*d.duration/60;
 const prep=d.count*d.prep/60;
 const total=paid+prep+d.admin;
 const learning=d.superHours*d.superRate+d.study/12+d.peer,fixed=learning+d.rent+d.tax+d.ads+d.subs+d.net+d.other;
 const targetIncome=d.mode==='month'?d.income:d.hour*total*share;
 const keep=(1-d.fee/100)*(1-d.bank/100);
 const netPerSession=(fixed+targetIncome)/sessions;
 const base=Math.ceil(netPerSession/keep-1e-9);
 const contribution=base*keep;
 const variable=sessions*base*(1-keep);
 const minimum=fixed===0?0:Math.ceil(fixed/(share*contribution)-1e-10);
 const revenue=sessions*base;
 return {paid,prep,total,fixed,variable,minimum,base,revenue,income:revenue-variable-fixed,
  sessions,targetIncome,keep,netPerSession,contribution};
}
function explainCalculations(r,d){
 const decimal=new Intl.NumberFormat('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
 const n=value=>Math.abs(value-Math.round(value))<1e-9?fmt(value):decimal.format(value);
 const rub=value=>n(value)+' ₽';
 const line=(title,formula)=>'<p><strong>'+title+'</strong><br>'+formula+'</p>';
 const group=(title,...items)=>'<section><h3>'+title+'</h3>'+items.join('')+'</section>';
 const unpaid=r.prep+d.admin;
 const supervision=d.superHours*d.superRate;
 const training=d.study/12;
 const platform=r.revenue*d.fee/100;
 const bank=(r.revenue-platform)*d.bank/100;
 const goal=d.mode==='month'
  ? 'Вы указали '+rub(d.income)+' в месяц. Время работы влияет на загрузку. Цена зависит от числа встреч, расходов и заданного дохода.'
  : rub(d.hour)+' за час × '+n(r.total)+' ч × '+n(d.months)+' мес. ÷ 12 ≈ '+rub(r.targetIncome)+' в среднем за месяц. Учитываем все часы работы.';
 const minimum=r.fixed===0
  ? 'Постоянных расходов нет. Для их покрытия требуется 0 встреч.'
  : 'Годовые постоянные расходы делим на число рабочих месяцев и сумму после комиссий за одну встречу.<br>'+
    rub(r.fixed*12)+' ÷ '+n(d.months)+' ÷ '+n(r.contribution)+' ≈ '+n(r.fixed*12/d.months/r.contribution)+
    '. Округляем вверх до целого числа встреч в рабочем месяце — '+r.minimum+'.';
 return group('Встречи и рабочее время',
   line('Количество сессий',n(d.count)+' в рабочий месяц × '+n(d.months)+' мес. = '+n(d.count*d.months)+' за год. В среднем за календарный месяц — '+n(d.count*d.months)+' ÷ 12 ≈ '+n(r.sessions)+'.'),
   line('Почему делим всегда на 12?', 'Если вы работаете менее 12 месяцев в году, калькулятор предполагает, что остальное время вы отдыхаете, но хотите сохранять доход и покрывать постоянные расходы круглый год.'),
   line('Часы консультаций',n(d.count)+' × '+n(d.duration)+' мин ÷ 60 ≈ '+n(r.paid)+' ч'),
   line('Подготовка и заметки',n(d.count)+' × '+n(d.prep)+' мин ÷ 60 ≈ '+n(r.prep)+' ч'),
   line('Неоплачиваемая работа',n(r.prep)+' ч подготовки + '+n(d.admin)+' ч администрирования ≈ '+n(unpaid)+' ч'),
   line('Всего за рабочий месяц',n(r.paid)+' + '+n(unpaid)+' ≈ '+n(r.total)+' ч'),
   line('Доля неоплачиваемой работы',n(unpaid)+' ÷ '+n(r.total)+' × 100 ≈ '+n(unpaid/r.total*100)+'%'))+
  group('Постоянные расходы в месяц',
   line('Супервизия',n(d.superHours)+' ч × '+rub(d.superRate)+' = '+rub(supervision)),
   line('Обучение',rub(d.study)+' за год ÷ 12 ≈ '+rub(training)),
   line('Сумма постоянных расходов','Аренда + налоги и бухгалтерия + супервизия + интервизии + обучение + продвижение + подписки + связь + прочие расходы.<br>'+
    [d.rent,d.tax,supervision,d.peer,training,d.ads,d.subs,d.net,d.other].map(n).join(' + ')+' ≈ '+rub(r.fixed)))+
  group('Рекомендуемая цена сессии',
   line('Желаемый доход',goal),
   line('Сколько нужно получить за встречу после комиссий','(Постоянные расходы + желаемый доход) ÷ среднее число встреч в месяц.<br>('+n(r.fixed)+' + '+n(r.targetIncome)+') ÷ '+n(r.sessions)+' ≈ '+rub(r.netPerSession)),
   line('Доля выручки после комиссий','(1 − '+n(d.fee)+' / 100) × (1 − '+n(d.bank)+' / 100) = '+n(r.keep*100)+'%'),
   line('Цена для достижения цели',n(r.netPerSession)+' ÷ '+n(r.keep*100)+'% ≈ '+rub(r.netPerSession/r.keep)+'. Округляем вверх до целого рубля и используем эту цену в расчётах — '+money(r.base)+'.'))+
  group('Выручка и чистый доход',
   line('Выручка в месяц',money(r.base)+' × '+n(r.sessions)+' ≈ '+rub(r.revenue)),
   line('Комиссии платформ и сервисов',rub(r.revenue)+' × '+n(d.fee)+'% ≈ '+rub(platform)),
   line('Эквайринг после вычета комиссий платформ и сервисов','('+n(r.revenue)+' − '+n(platform)+') × '+n(d.bank)+'% ≈ '+rub(bank)),
   line('Переменные расходы',rub(platform)+' + '+rub(bank)+' ≈ '+rub(r.variable)),
   line('Чистый доход на руки','Выручка − постоянные расходы − переменные расходы.<br>'+rub(r.revenue)+' − '+rub(r.fixed)+' − '+rub(r.variable)+' ≈ '+rub(r.income)+'. Из-за округления цены вверх доход может немного превысить цель.'))+
  group('Для покрытия расходов',
   line('Сумма, остающаяся от одной сессии после вычета переменных расходов',money(r.base)+' − '+rub(r.variable/r.sessions)+' ≈ '+rub(r.contribution)),
   line('Минимальное число сессий',minimum));
}
function refresh(){
 const output=$('summary') || $('result');
 if($('panel').querySelector('input:invalid')){
  output.textContent='Проверьте выделенное поле, чтобы увидеть расчёт.';
  if($('paidHours')) $('paidHours').value='';
  if($('hours')) $('hours').textContent='';
  return;
 }
 const r=calculate();
 if($('formulas')) $('formulas').innerHTML=explainCalculations(r,data);
 const price=money(r.base);
 output.innerHTML=
  '<h2 style="margin:12px 0">Рекомендуемая цена сессии</h2><div class="amount">'+price+'</div>'+
  row('Цена для достижения цели',price)+
  row('Количество сессий в месяц',fmt(data.count))+
  row('Выручка в месяц',money(r.revenue))+
  row('Постоянные расходы в месяц',money(r.fixed))+
  row('Переменные расходы',money(r.variable))+
  row('<strong>Чистый доход на руки</strong>',money(r.income))+
  row('Для покрытия расходов',r.minimum+' сессий/мес в рабочие месяцы');
 if($('hours')){
  const hours=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ч';
  $('paidHours').value=r.paid.toLocaleString('ru-RU',{maximumFractionDigits:2});
  $('hours').innerHTML=row('Часы консультаций',data.count+' × '+data.duration.toLocaleString('ru-RU')+' мин ÷ 60 ≈ '+hours(r.paid))+row('Неоплачиваемая работа',hours(r.prep+data.admin))+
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
 if(step===0)content='<h2>Расходы практики</h2>'+grid(field('rent','Аренда в месяц'),field('tax','Налоги и бухгалтерия в месяц'),field('superHours','Супервизия, часов в месяц'),field('superRate','Ставка супервизора за час'),...[['peer','Интервизии в месяц'],['study','Обучение за год'],['ads','Продвижение в месяц'],['subs','Подписки в месяц'],['net','Связь в месяц'],['other','Прочие постоянные расходы в месяц'],['fee','Комиссии платформ и сервисов, %',0,99.99],['bank','Эквайринг, %',0,99.99]].map(a=>field(...a)));
 else if(step===1)content='<h2>Загрузка за рабочий месяц</h2>'+
 grid(field('count','Количество встреч в месяц',1,10000),field('months','Рабочих месяцев в году',0.01,12),
 field('prep','Подготовка и заметки, мин на встречу'),field('admin','Администрирование, часов в месяц'),
 field('duration','Продолжительность одной сессии, мин',0.001,1440),
 '<label>Всего часов консультаций в рабочем месяце<input id="paidHours" readonly></label>')+
 '<p>Рабочих месяцев в году - с учётом отпусков и других перерывов</p>'+
 '<p>Администрирование включает запись, переносы, продвижение и бухгалтерию. Подготовку к встречам калькулятор прибавит отдельно.</p><div id="hours"></div>';
 else if(step===2)content='<h2>Доход</h2>'+grid(select('mode','Цель расчёта',[['month','Доход за месяц'],['hour','Доход за рабочий час']]),data.mode==='month'?field('income','Желаемый доход в месяц'):field('hour','Желаемый доход за час'));
 else content='<div id="summary" aria-live="polite"></div>';
 $('result').hidden=step===3;
 $('result').parentElement.style.gridTemplateColumns=step===3?'1fr':'';
 if(step<2){
  content+='<div class="actions"><button class="primary" data-step="'+(step+1)+'">Далее · '+titles[step+1]+'</button></div>';
 }
 if(step===3){
  content+='<details class="breakdown"><summary>Как производились расчёты</summary><div id="formulas"></div></details>'+
   '<div class="actions"><button id="print" class="primary">Печать / PDF</button><button data-step="0">Изменить расчёт</button></div>';
 }
 $('panel').innerHTML=content;
 document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k;el.value=data[k];el.oninput=()=>{if(el.validity.valid){data[k]=typeof defaults[k]==='number'?Number(el.value):el.value;persist()}if(k==='mode')render();else refresh()}});
 document.querySelectorAll('[data-step]').forEach(el=>el.onclick=()=>go(Number(el.dataset.step)));
 if($('print'))$('print').onclick=()=>{if(valid())window.print()};
 refresh();
}
render();
