/* Shared, DOM-free rules. Every action is applied to a copy and committed atomically. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GrailCore = api;
})(globalThis, function () {
  'use strict';
  const HOUR = 3600000, DAY = 24 * HOUR, KEY = 'grail-club-v3';
  const catalog = [
    {id:0,name:'Sculpted Runner',type:'shoe',rarity:'grail',image:'generated_image_1 (18)-clean.png',brand:'ARCHIVE RUNNER'},
    {id:1,name:'Split-Toe Low',type:'shoe',rarity:'rare',image:'generated_image_1-clean.png',brand:'ARCHIVE OBJECT'},
    {id:2,name:'Red Poster Tee',type:'clothing',rarity:'rare',image:'generated_image_1 (14)-clean.png',brand:'GRAPHIC SERIES'},
    {id:3,name:'Shark Zip Hoodie',type:'clothing',rarity:'grail',image:'generated_image_1 (15)-clean.png',brand:'CAMO SERIES'},
    {id:4,name:'Retro Gum-Sole Low',type:'shoe',rarity:'common',image:'generated_image_1 (16)-clean.png',brand:'RUNNER ARCHIVE'},
    {id:5,name:'Utility Overshirt',type:'clothing',rarity:'common',image:'generated_image_1 (13)-clean.png',brand:'TECHNICAL GARMENTS'},
    {id:6,name:'Polar Puffer',type:'clothing',rarity:'exclusive',image:'grail-winter-puffer-v1.png',brand:'WINTER ARCHIVE · SEASON 01'}
  ];
  const rarities = {common:{name:'STANDARD',chance:40,value:5,fee:5},rare:{name:'RARE',chance:30,value:25,fee:10},grail:{name:'GRAIL',chance:30,value:100,fee:20},exclusive:{name:'EXCLUSIVE',chance:0,value:500,fee:50}};
  const capsules = [
    {id:'street',name:'Улица',note:'Графика, камуфляж и громкие силуэты',ids:[4,2,3],reward:50},
    {id:'tech',name:'Техника',note:'Серебро, многослойность и сложная форма',ids:[5,1,0],reward:50},
    {id:'mono',name:'Монохром',note:'Чёрный цвет и спокойная геометрия',ids:[5,1,3],reward:60},
    {id:'retro',name:'Ретро',note:'Классические пары и архивные линии',ids:[4,1,0],reward:60},
    {id:'graphic',name:'Графика',note:'Постерные принты и акцентная обувь',ids:[4,2,0],reward:70},
    {id:'utility',name:'Утилити',note:'Рабочие детали и городские слои',ids:[5,2,3],reward:70}
  ];
  const finishes = ['Archive','Satin','Chrome'];
  const nextRarity = {common:'rare',rare:'grail'};
  const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)+Date.now().toString(36);
  const clone = x => JSON.parse(JSON.stringify(x));
  const day = now => new Date(now + 3 * HOUR).toISOString().slice(0,10);
  const week = now => { const d = new Date(now+3*HOUR);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10); };
  const season = now => new Date(now+3*HOUR).toISOString().slice(0,7);
  const need = (condition,message) => {if(!condition)throw new Error(message)};
  const int = (v,min,max) => Number.isSafeInteger(v)&&v>=min&&v<=max;
  const vip = (p,now) => p.vipUntil>now;
  const limit = (p,now) => vip(p,now)?200:100;
  const level = p => Math.floor(p.xp/100)+1;
  const rank = p => p.found.reduce((n,id)=>n+(rarities[catalog[id]?.rarity]?.value||0),0)+p.stats.duelWins*50;
  function instance(id,owner,now,source='Дроп',makeId=uid) {
    return {uid:makeId(),id,finish:'Archive',created:now,pinned:false,history:[{owner,at:now,action:source}]};
  }
  function player(id,name,now,makeId=uid) {
    return {id,name,balance:2500,rubles:25000,owned:[instance(4,id,now,'Стартовый набор',makeId),instance(5,id,now,'Стартовый набор',makeId)],parts:0,polish:0,cosmetics:[],xp:0,found:[4,5],collected:[],tries:100,hourStart:0,pending:[],
      streak:0,bonusDay:'',shields:0,vipUntil:0,created:now,seen:now,referrer:null,refPaid:false,activeDays:[],
      settings:{quick:false,autoSave:true,sound:false,seasonal:true,notifications:true},style:{accent:'orange',frame:'plain',tagline:'Моя коллекция. Мои правила.',showcase:[],scene:'studio'},scenes:['studio'],looks:[],outfit:{day:day(now),shoe:null,clothing:null,submitted:false},main:null,
      stats:{rolls:0,saves:0,crafts:0,upgrades:0,duels:0,duelWins:0,trades:0,recycles:0,looks:0,bids:0},daily:{day:day(now),rolls:0,saves:0,crafts:0,duels:0,trades:0,looks:0,capsules:[],claimed:[]},weekly:{week:week(now),rolls:0,crafts:0,duels:0,trades:0,claimed:[]},
      claims:[],season:{id:season(now),xp:0,plus:false,claimed:[]},journal:[],best:[],luckyDay:'',wheelDay:'',dailyChestDay:'',league:{week:week(now),points:0},capsule:'all'};
  }
  function createWorld(legacy=null,now=Date.now(),makeId=uid) {
    const me=player('local','Коллекционер',now,makeId),w={schema:3,revision:0,profiles:{local:me},listings:[],auctions:[],offers:[],duels:[],messages:[],reports:[],activity:[]};
    if(legacy&&Array.isArray(legacy.owned)) {
      me.balance=Number.isFinite(legacy.balance)?Math.max(0,Math.floor(legacy.balance)):2500;
      me.rubles=Number.isFinite(legacy.rubles)?Math.max(0,Math.floor(legacy.rubles)):25000;
      me.owned=legacy.owned.filter(o=>catalog[o.id]).map(o=>({...instance(o.id,'local',now,'Прежний архив',makeId),finish:finishes.includes(o.finish)?o.finish:'Archive'}));
      me.parts=Math.max(0,Math.floor(legacy.parts||0));me.polish=Math.max(0,Math.floor(legacy.polish||0));me.cosmetics=Array.isArray(legacy.cosmetics)?legacy.cosmetics.filter(x=>['patch','frame'].includes(x)):[];
      me.found=[...new Set(me.owned.map(o=>o.id))];me.balance=Math.min(me.balance,100000000);me.main=me.owned.find(o=>o.id===legacy.look)?.uid||null;
      if(legacy.vip)me.vipUntil=now+30*DAY;
      if(legacy.bonusDay===day(now)){me.bonusDay=day(now);me.streak=Math.max(1,Math.floor(legacy.streak||1));}
      // Old listings held removed inventory. Return those exact reserved items during migration.
      for(const l of legacy.listings||[])if(l.seller==='You'&&catalog[l.itemId])me.owned.push({...instance(l.itemId,'local',now,'Возврат старого объявления',makeId),finish:finishes.includes(l.finish)?l.finish:'Archive'});
    }
    for(const [id,name]of [['demo-aya','Ая · демо'],['demo-max','Макс · демо'],['demo-mono','Моно · демо']]){
      const p=player(id,name,now,makeId);p.balance=4000;p.rubles=60000;p.owned=[0,1,2,3,4,5,4,5].map(n=>instance(n,id,now,'Демо-коллекция',makeId));p.found=[0,1,2,3,4,5];p.xp=id==='demo-aya'?620:340;w.profiles[id]=p;
    }
    w.listings=[{id:makeId(),seller:'demo-aya',uid:w.profiles['demo-aya'].owned[1].uid,price:140,created:now},{id:makeId(),seller:'demo-max',uid:w.profiles['demo-max'].owned[2].uid,price:160,created:now}];
    w.auctions=[{id:makeId(),seller:'demo-mono',uid:w.profiles['demo-mono'].owned[0].uid,start:80,bid:0,bidder:null,ends:now+HOUR,status:'active',bids:[]}];
    w.messages=[{id:makeId(),owner:'demo-aya',text:'Покажи свой лучший дроп! Здесь локальный клуб: сообщения видны только в этом браузере.',at:now-60000,reply:null}];
    return w;
  }
  function normalizeWorld(raw,now=Date.now()) {
    need(raw&&raw.schema===3&&raw.profiles?.local,'Формат сохранения не поддерживается');
    const w=clone(raw);
    for(const p of Object.values(w.profiles)) {
      need(typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.owned)&&Number.isSafeInteger(p.balance)&&p.balance>=0,'Сохранение повреждено');
      p.owned=p.owned.filter(o=>catalog[o.id]&&typeof o.uid==='string');
      p.name=p.name.slice(0,24);touch(p,now);
    }
    for(const k of ['listings','auctions','offers','duels','messages','reports','activity'])need(Array.isArray(w[k]),'Сохранение повреждено');
    settle(w,now);return w;
  }
  function touch(p,now) {
    if(!Number.isSafeInteger(p.rubles)||p.rubles<0)p.rubles=25000;
    if(typeof p.wheelDay!=='string')p.wheelDay='';
    if(typeof p.dailyChestDay!=='string')p.dailyChestDay='';
    if(!p.league||p.league.week!==week(now))p.league={week:week(now),points:0};
    if(p.daily.day!==day(now))p.daily={day:day(now),rolls:0,saves:0,crafts:0,duels:0,trades:0,looks:0,capsules:[],claimed:[]};
    if(p.weekly.week!==week(now))p.weekly={week:week(now),rolls:0,crafts:0,duels:0,trades:0,claimed:[]};
    if(p.season.id!==season(now))p.season={id:season(now),xp:0,plus:false,claimed:[]};
    if(p.outfit.day!==day(now))p.outfit={day:day(now),shoe:null,clothing:null,submitted:false};
    if(p.hourStart&&now>=p.hourStart+HOUR){p.hourStart=0;p.tries=limit(p,now);}
    p.tries=Math.min(p.tries,limit(p,now));
  }
  function locked(w,owner,itemUid) {
    return w.listings.some(l=>l.seller===owner&&l.uid===itemUid)||w.auctions.some(a=>a.seller===owner&&a.uid===itemUid&&a.status==='active')||w.offers.some(o=>o.status==='pending'&&((o.from===owner&&o.give===itemUid)||(o.to===owner&&o.take===itemUid)))||w.duels.some(d=>d.status==='pending'&&d.from===owner&&d.uid===itemUid);
  }
  function item(p,itemUid){const o=p.owned.find(o=>o.uid===itemUid);need(o,'Вещь больше не находится в архиве');return o}
  function free(w,p,itemUid){const o=item(p,itemUid);need(!locked(w,p.id,itemUid),'Вещь зарезервирована в сделке, дуэли или на торгах');return o}
  function money(p,delta,note,now,makeId=uid){need(Number.isSafeInteger(delta)&&p.balance+delta>=0&&Number.isSafeInteger(p.balance+delta),'Недостаточно ✳ или неверная сумма');p.balance+=delta;p.journal.unshift({id:makeId(),delta,note,at:now});p.journal=p.journal.slice(0,200)}
  function cash(p,delta,note,now,makeId=uid){need(Number.isSafeInteger(delta)&&p.rubles+delta>=0&&Number.isSafeInteger(p.rubles+delta),'Недостаточно виртуальных ₽ или неверная сумма');p.rubles+=delta;p.journal.unshift({id:makeId(),delta:0,cashDelta:delta,currency:'rubles',note,at:now});p.journal=p.journal.slice(0,200)}
  function count(p,key,n=1){p.stats[key]=(p.stats[key]||0)+n;if(key in p.daily)p.daily[key]+=n;if(key in p.weekly)p.weekly[key]+=n}
  function league(p,n){p.league.points=Math.max(0,(p.league.points||0)+n)}
  function xp(p,n,seasonXp=n){p.xp+=n;p.season.xp+=seasonXp}
  function give(p,o,source,now,owner=p.id){o.history.push({owner,at:now,action:source});o.history=o.history.slice(-30);p.owned.unshift(o)}
  function transfer(w,from,to,itemUid,note,now){const a=w.profiles[from],b=w.profiles[to],o=item(a,itemUid);a.owned=a.owned.filter(x=>x.uid!==itemUid);give(b,o,note,now);return o}
  function addFound(p,o,now){p.found=[...new Set([...p.found,o.id])];p.best.unshift({id:o.id,at:now,rarity:catalog[o.id].rarity});p.best=p.best.slice(0,30);count(p,'saves');}
  function settle(w,now) {
    for(const d of w.duels)if(d.status==='pending'&&d.ends<=now)d.status='expired';
    for(const o of w.offers)if(o.status==='pending'&&o.ends<=now){o.status='expired';if(o.extra)money(w.profiles[o.from],o.extra,'Возврат доплаты: обмен истёк',now)}
    for(const a of w.auctions)if(a.status==='active'&&a.ends<=now){a.status=a.bidder?'sold':'expired';if(a.bidder){transfer(w,a.seller,a.bidder,a.uid,'Победа на аукционе',now);money(w.profiles[a.seller],a.bid,'Продажа на аукционе',now);count(w.profiles[a.bidder],'trades');}}
    for(const p of Object.values(w.profiles))if(p.referrer&&!p.refPaid&&p.stats.rolls>=50&&p.activeDays.length>=2&&now-p.created>=18*HOUR&&w.profiles[p.referrer]){const r=w.profiles[p.referrer],n=vip(r,now)?60:30;p.refPaid=true;money(p,n,'Бонус за приглашение',now);money(r,n,'Активный друг',now)}
  }
  function missions(p,now,weekly=false) {
    const s=weekly?p.weekly:p.daily;
    const rows=weekly?[['week-roll','Большая неделя','Открой 50 дропов',s.rolls,50,40,120],['week-craft','Своя мастерская','Заверши 3 крафта',s.crafts,3,50,150],['week-trade','Куратор рынка','Заверши 3 сделки',s.trades,3,40,120],['week-duel','На стиле','Заверши 5 дуэлей',s.duels,5,50,150]]:[
      ['roll-5','Разогрев','Открой 5 дропов',s.rolls,5,4,25],['routes','Без границ стиля','Открой 3 разные капсулы',s.capsules.length,3,5,25],['save-3','Новая полка','Сохрани 3 находки',s.saves,3,4,25],['roll-20','В потоке','Открой 20 дропов',s.rolls,20,7,40],['craft-1','Ручная работа','Заверши один крафт',s.crafts,1,10,50],['duel-1','Лицом к лицу','Заверши одну дуэль',s.duels,1,10,50],['trade-1','Обмен опытом','Заверши одну сделку',s.trades,1,6,30],['look-1','Образ дня','Отправь образ дня',s.looks,1,5,25]];
    return rows.map(([id,title,desc,progress,target,reward,experience])=>({id,title,desc,progress,target,reward,xp:experience,claimed:s.claimed.includes(id)}));
  }
  function achievements(p){return [
    {id:'first',title:'Начало архива',desc:'Сохрани свою первую находку',progress:p.stats.saves,target:1,reward:10},
    {id:'fifty',title:'Первые 50',desc:'Открой 50 дропов',progress:p.stats.rolls,target:50,reward:50},
    {id:'six',title:'Полный силуэт',desc:'Лично найди все шесть базовых вещей',progress:p.found.filter(id=>id<6).length,target:6,reward:100},
    {id:'winner',title:'Свой почерк',desc:'Победи в 3 дуэлях',progress:p.stats.duelWins,target:3,reward:60},
    {id:'maker',title:'Мастер формы',desc:'Заверши 5 крафтов',progress:p.stats.crafts,target:5,reward:80}
  ].map(a=>({...a,claimed:p.claims.includes(a.id)}))}
  function passReward(l,plus=false){if(l===30)return {label:plus?'Polar Puffer + 250 ✳':'Polar Puffer',coins:plus?250:0,item:6};if(l%8===0)return {label:`GRAIL+ · ${plus?6:3} дня`,vipDays:plus?6:3};if(l%5===0)return {label:`${plus?6:3} деталей`,parts:plus?6:3};return {label:`${plus?60:25} ✳`,coins:plus?60:25}}
  function act(world,actor,action,args={},options={}) {
    const w=clone(world),now=options.now??Date.now(),rng=options.rng||Math.random,makeId=options.uid||uid;
    const p=w.profiles[actor];need(p,'Профиль не найден');for(const q of Object.values(w.profiles))touch(q,now);settle(w,now);p.seen=now;
    if(!p.activeDays.includes(day(now)))p.activeDays.push(day(now));
    let result={message:'Готово'};
    const spend=(n,why)=>money(p,-n,why,now,makeId),earn=(n,why)=>money(p,n,why,now,makeId);
    const available=u=>free(w,p,u),baseItem=u=>{const o=available(u);need(catalog[o.id].rarity!=='exclusive','Сезонный эксклюзив защищён от сгорания');return o};
    switch(action){
      case 'drop': {
        const n=args.count??1;need(int(n,1,vip(p,now)?5:1),'Пакеты 2–5 доступны с GRAIL+');need(!p.pending.length,'Сначала сохрани или разбери предыдущие находки');
        need(args.capsule==='all'||capsules.some(c=>c.id===args.capsule),'Выбери существующую капсулу');
        const paid=Math.max(0,n-p.tries);need(p.balance>=paid,'Попытки закончились. Дождись обновления или заработай ✳');if(paid)spend(paid,'Дополнительные дропы');
        if(!p.hourStart)p.hourStart=now;p.tries=Math.max(0,p.tries-n);p.capsule=args.capsule;
        const pool=args.capsule==='all'?catalog.filter(x=>x.id<6):capsules.find(c=>c.id===args.capsule).ids.map(id=>catalog[id]);
        const drops=[];for(let i=0;i<n;i++){const r=rng(),rarity=r<.4?'common':r<.7?'rare':'grail',choices=pool.filter(x=>x.rarity===rarity);need(choices.length,'Для этой капсулы нет вещей выбранной редкости');const selected=choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))],o=instance(selected.id,p.id,now,'Личный дроп',makeId);o.finish=finishes[Math.min(2,Math.floor(rng()*3))];drops.push(o);count(p,'rolls');xp(p,1,5);if(p.settings.autoSave){if(p.owned.some(x=>x.id===o.id))p.parts++;give(p,o,'Сохранено в архив',now);addFound(p,o,now)}else p.pending.push(o);}
        if(args.capsule!=='all'&&!p.daily.capsules.includes(args.capsule))p.daily.capsules.push(args.capsule);
        league(p,n*2);w.activity.unshift({id:makeId(),owner:p.id,item:drops[0].id,at:now});w.activity=w.activity.slice(0,30);result={message:p.settings.autoSave?'Находки уже в архиве':'Выбери, что сохранить',drops:clone(drops)};break;
      }
      case 'collect': {need(p.pending.length,'Нет несохранённых находок');const keep=new Set(args.keep||[]);for(const o of p.pending)if(keep.has(o.uid)){if(p.owned.some(x=>x.id===o.id))p.parts++;give(p,o,'Сохранено в архив',now);addFound(p,o,now)}else p.parts++;p.pending=[];result.message='Выбор сохранён. Остальные находки разобраны на детали';break;}
      case 'daily': {need(p.bonusDay!==day(now),'Сегодня награда уже получена');const gap=p.bonusDay?Math.round((Date.parse(day(now))-Date.parse(p.bonusDay))/DAY):0;
        if(gap===1)p.streak++;else if(gap===2&&p.shields>0){p.shields--;p.streak++;}else p.streak=1;
        p.bonusDay=day(now);let reward=4+(p.streak%7===0?15:0)+(p.streak%30===0?60:0)+(vip(p,now)?25:0);if(p.streak%7===0)p.shields=Math.min(2,p.shields+1);earn(reward,'Серия входов · день '+p.streak);cash(p,100+(p.streak%7===0?250:0),'Серия входов · виртуальные рубли',now,makeId);league(p,2);result.message=`День ${p.streak} · +${reward} ✳ и +${100+(p.streak%7===0?250:0)} ₽`;break;}
      case 'mission': {const weekly=!!args.weekly,m=missions(p,now,weekly).find(x=>x.id===args.id);need(m&&!m.claimed&&m.progress>=m.target,'Задание ещё не выполнено или награда уже получена');(weekly?p.weekly:p.daily).claimed.push(m.id);earn(m.reward,m.title);xp(p,m.xp);league(p,weekly?4:3);result.message=`+${m.reward} ✳ и +${m.xp} XP`;break;}
      case 'daily-chest': {need(p.dailyChestDay!==day(now),'Бонусный контейнер уже получен сегодня');need(p.daily.claimed.length>=3,'Сначала забери три задания дня');p.dailyChestDay=day(now);earn(30,'Ежедневный контейнер за три задания');cash(p,500,'Ежедневный контейнер · виртуальные рубли',now,makeId);p.parts+=3;xp(p,30,20);league(p,5);result.message='Контейнер открыт · +30 ✳, +500 ₽, 3 детали и 30 XP';break;}
      case 'achievement': {const a=achievements(p).find(x=>x.id===args.id);need(a&&!a.claimed&&a.progress>=a.target,'Достижение ещё не открыто или награда получена');p.claims.push(a.id);earn(a.reward,a.title);break;}
      case 'collection': {const c=capsules.find(c=>c.id===args.id);need(c&&!p.collected.includes(c.id)&&c.ids.every(id=>p.found.includes(id)),'Набор ещё не собран или награда уже получена');p.collected.push(c.id);earn(c.reward,'Коллекция «'+c.name+'»');p.parts+=2;xp(p,50);result.message=`Коллекция завершена · +${c.reward} ✳ и 2 детали`;break;}
      case 'lucky': {need(p.settings.seasonal&&p.luckyDay!==day(now),'Звезда появится снова завтра');p.luckyDay=day(now);earn(10,'Счастливая звезда');xp(p,10);league(p,2);result.message='Поймал звезду · +10 ✳';break;}
      case 'wheel': {need(p.wheelDay!==day(now),'Колесо уже крутили сегодня');p.wheelDay=day(now);const r=rng();if(r<.15){earn(30,'Колесо удачи · большой приз');cash(p,1000,'Колесо удачи · виртуальные рубли',now,makeId);result.message='Колесо остановилось на большом призе · +30 ✳ и +1 000 ₽';}else if(r<.65){earn(12,'Колесо удачи · приз');result.message='Колесо удачи · +12 ✳';}else{p.parts+=2;result.message='Колесо удачи · 2 детали';}league(p,2);break;}
      case 'pass-plus': {need(!p.season.plus,'Сезон+ уже открыт');spend(500,'Сезон+ · виртуальная покупка');p.season.plus=true;break;}
      case 'pass-claim': {const l=args.level,key=l+':'+!!args.plus;need(int(l,1,30)&&p.season.xp>=l*100&&!p.season.claimed.includes(key),'Уровень ещё не открыт или награда получена');need(!args.plus||p.season.plus,'Открой Сезон+');p.season.claimed.push(key);const r=passReward(l,args.plus);if(r.coins)earn(r.coins,'Сезон · уровень '+l);if(r.parts)p.parts+=r.parts;if(r.vipDays)p.vipUntil=Math.max(now,p.vipUntil)+r.vipDays*DAY;if(r.item!==undefined)give(p,instance(r.item,p.id,now,'Сезонная награда',makeId),'Сезонная награда',now);result.message='Получено: '+r.label;break;}
      case 'pin': {const o=item(p,args.uid);o.pinned=!o.pinned;break;}
      case 'main': {item(p,args.uid);p.main=args.uid;break;}
      case 'recycle': {need(Array.isArray(args.uids)&&args.uids.length&&new Set(args.uids).size===args.uids.length,'Выбери разные экземпляры');const items=args.uids.map(baseItem);const value=items.reduce((n,o)=>n+({common:2,rare:6,grail:15}[catalog[o.id].rarity]||0),0),rub=value*100; p.owned=p.owned.filter(o=>!args.uids.includes(o.uid));p.parts+=items.length;earn(value,'Обмен вещей игре');cash(p,rub,'Разбор вещей · виртуальные рубли',now,makeId);count(p,'recycles',items.length);result.message=`Разобрано ${items.length} · +${value} ✳, +${rub} ₽ и ${items.length} деталей`;break;}
      case 'craft-parts': {need(p.parts>=3,'Нужно 3 детали');const choices=catalog.filter(i=>i.type==='shoe'&&!p.owned.some(o=>o.id===i.id));need(choices.length,'Все модели обуви уже собраны');p.parts-=3;const o=instance(choices[0].id,p.id,now,'Сборка из деталей',makeId);give(p,o,'Сборка из деталей',now);count(p,'crafts');xp(p,100);league(p,8);result.message='Создано: '+catalog[o.id].name;break;}
      case 'craft': {need(Array.isArray(args.uids)&&args.uids.length===20&&new Set(args.uids).size===20,'Выбери ровно 20 разных экземпляров');const items=args.uids.map(baseItem),rarity=catalog[items[0].id].rarity;need(items.every(o=>catalog[o.id].rarity===rarity),'Нужны вещи одной редкости');p.owned=p.owned.filter(o=>!args.uids.includes(o.uid));const success=rng()<.5;if(success){if(rarity==='grail')p.vipUntil=Math.max(now,p.vipUntil)+30*DAY;else{const pool=catalog.filter(i=>i.rarity===nextRarity[rarity]);const i=pool[Math.floor(rng()*pool.length)];give(p,instance(i.id,p.id,now,'Крафт',makeId),'Крафт',now)}}count(p,'crafts');xp(p,100);league(p,8);result={message:success?'Крафт успешен. Новая награда в архиве':'Крафт не удался. 20 вещей израсходованы',success};break;}
      case 'upgrade': {need(Array.isArray(args.uids)&&int(args.uids.length,1,5)&&new Set(args.uids).size===args.uids.length,'Выбери 1–5 разных экземпляров');const items=args.uids.map(baseItem),s=catalog[items[0].id],target=catalog[args.target];need(items.every(o=>catalog[o.id].rarity===s.rarity&&catalog[o.id].type===s.type),'Для пакета нужны вещи одной категории и редкости');need(target&&target.type===s.type&&target.rarity===nextRarity[s.rarity],'Цель должна быть той же категории и на одну редкость выше');const chance=Math.min(80,40+items.length*10),cost=s.rarity==='rare'?40:20;spend(cost,'Апгрейд · '+chance+'%');p.owned=p.owned.filter(o=>!args.uids.includes(o.uid));const success=rng()*100<chance;if(success)give(p,instance(target.id,p.id,now,'Апгрейд',makeId),'Апгрейд',now);count(p,'upgrades');xp(p,20);result={success,chance,message:success?'Успех · '+target.name:'Неудача · исходные вещи израсходованы'};break;}
      case 'restyle': {const o=available(args.uid);need(finishes.includes(args.finish)&&o.finish!==args.finish,'Выбери другую отделку');spend(40,'Смена отделки');o.finish=args.finish;o.history.push({owner:p.id,at:now,action:'Отделка '+args.finish});result.message='Отделка обновлена. Редкость сохранена';break;}
      case 'list': {available(args.uid);const currency=args.currency==='rubles'?'rubles':'tokens';need(int(args.price,1,1000000),'Цена — целое число от 1 до 1 000 000');need(w.listings.filter(l=>l.seller===actor).length<(vip(p,now)?10:3),'Достигнут лимит объявлений');w.listings.push({id:makeId(),seller:actor,uid:args.uid,price:args.price,currency,created:now});break;}
      case 'cancel-list': {const l=w.listings.find(l=>l.id===args.id);need(l&&l.seller===actor,'Объявление не найдено');w.listings=w.listings.filter(x=>x.id!==l.id);break;}
      case 'buy': {const l=w.listings.find(l=>l.id===args.id);need(l&&l.seller!==actor,'Лот недоступен');const seller=w.profiles[l.seller],currency=l.currency==='rubles'?'rubles':'tokens';item(seller,l.uid);if(currency==='rubles'){cash(p,-l.price,'Покупка на рынке · виртуальные рубли',now,makeId);cash(seller,l.price,'Продажа на рынке · виртуальные рубли',now,makeId)}else{spend(l.price,'Покупка на рынке');money(seller,l.price,'Продажа на рынке',now,makeId)}transfer(w,l.seller,actor,l.uid,'Покупка на рынке',now);w.listings=w.listings.filter(x=>x.id!==l.id);count(p,'trades');count(seller,'trades');xp(p,10);result.message=`Вещь куплена за ${l.price} ${currency==='rubles'?'₽':'✳'} и передана в архив`;break;}
      case 'gift': {const o=available(args.uid),to=w.profiles[args.to];need(to&&to.id!==actor,'Выбери другого коллекционера');spend(rarities[catalog[o.id].rarity].fee,'Передача вещи');transfer(w,actor,to.id,o.uid,'Подарок',now);result.message='Подарок передан: '+to.name;break;}
      case 'offer': {need(w.profiles[args.to]&&args.to!==actor,'Коллекционер не найден');available(args.give);free(w,w.profiles[args.to],args.take);need(int(args.extra||0,0,1000000),'Неверная доплата');if(args.extra)spend(args.extra,'Доплата зарезервирована в обмене');w.offers.push({id:makeId(),from:actor,to:args.to,give:args.give,take:args.take,extra:args.extra||0,status:'pending',created:now,ends:now+DAY});break;}
      case 'offer-resolve': {const o=w.offers.find(x=>x.id===args.id);need(o&&o.status==='pending','Предложение уже закрыто');need(args.accept?o.to===actor:[o.from,o.to].includes(actor),'Это чужое предложение');if(args.accept){item(w.profiles[o.from],o.give);item(w.profiles[o.to],o.take);transfer(w,o.from,o.to,o.give,'Обмен',now);transfer(w,o.to,o.from,o.take,'Обмен',now);if(o.extra)money(p,o.extra,'Доплата при обмене',now,makeId);count(p,'trades');count(w.profiles[o.from],'trades');o.status='accepted';}else{o.status='cancelled';if(o.extra)money(w.profiles[o.from],o.extra,'Возврат доплаты',now,makeId);}break;}
      case 'auction': {available(args.uid);need(int(args.start,1,1000000)&&[1,6,24].includes(args.hours),'Проверь цену и срок торгов');w.auctions.push({id:makeId(),seller:actor,uid:args.uid,start:args.start,bid:0,bidder:null,ends:now+args.hours*HOUR,status:'active',bids:[]});break;}
      case 'bid': {const a=w.auctions.find(x=>x.id===args.id);need(a&&a.status==='active'&&a.ends>now&&a.seller!==actor,'Торги недоступны');need(a.bidder!==actor,'Твоя ставка уже лидирует');need(int(args.amount,a.bid? a.bid+Math.max(1,Math.ceil(a.bid*.05)):a.start,1000000),'Ставка должна быть выше текущей минимум на 5%');spend(args.amount,'Ставка на аукционе · резерв');if(a.bidder)money(w.profiles[a.bidder],a.bid,'Ставка перебита · возврат',now,makeId);a.bid=args.amount;a.bidder=actor;a.bids.push({owner:actor,amount:args.amount,at:now});count(p,'bids');break;}
      case 'auction-cancel': {const a=w.auctions.find(x=>x.id===args.id);need(a&&a.seller===actor&&a.status==='active'&&!a.bidder,'Можно отменить свои торги без ставок');a.status='cancelled';break;}
      case 'duel': {const o=available(args.uid);need(catalog[o.id].rarity!=='exclusive','Эксклюзивы защищены от ставок');need(w.profiles[args.to]&&args.to!==actor,'Выбери соперника');need(p.balance>=rarities[catalog[o.id].rarity].fee,'Не хватает комиссии');w.duels.push({id:makeId(),from:actor,to:args.to,uid:o.uid,status:'pending',created:now,ends:now+HOUR});result.message='Вызов создан на час. До старта отмена бесплатна';break;}
      case 'duel-cancel': {const d=w.duels.find(x=>x.id===args.id);need(d&&d.status==='pending'&&[d.from,d.to].includes(actor),'Вызов уже закрыт');d.status='cancelled';break;}
      case 'duel-accept': {const d=w.duels.find(x=>x.id===args.id);need(d&&d.status==='pending'&&d.to===actor,'Это не твой входящий вызов');const other=w.profiles[d.from],a=item(other,d.uid),b=available(args.uid),r=catalog[a.id].rarity;need(catalog[b.id].rarity===r&&r!=='exclusive','Нужен предмет той же редкости');const fee=rarities[r].fee;need(other.balance>=fee&&p.balance>=fee,'Одному из участников не хватает комиссии');money(other,-fee,'Комиссия дуэли',now,makeId);spend(fee,'Комиссия дуэли');const winner=rng()<.5?d.from:actor;d.winner=winner;d.status='done';d.finished=now;d.opponentUid=b.uid;d.items=[a.id,b.id];if(winner===actor)transfer(w,other.id,actor,a.uid,'Победа в дуэли',now);else transfer(w,actor,other.id,b.uid,'Победа в дуэли',now);count(other,'duels');count(p,'duels');w.profiles[winner].stats.duelWins++;xp(p,15);xp(other,15);result.message='Победитель: '+w.profiles[winner].name+'. Обе вещи у победителя';break;}
      case 'look': {const a=available(args.shoe),b=available(args.clothing);need(catalog[a.id].type==='shoe'&&catalog[b.id].type==='clothing','Выбери обувь и одежду');need(!p.outfit.submitted,'Сегодня образ уже отправлен');p.outfit={day:day(now),shoe:a.uid,clothing:b.uid,submitted:true};earn(50,'Образ дня');count(p,'looks');xp(p,25);result.message='Образ дня отправлен · +50 ✳';break;}
      case 'save-look': {const a=item(p,args.shoe),b=item(p,args.clothing);need(catalog[a.id].type==='shoe'&&catalog[b.id].type==='clothing','Выбери пару обувь + одежда');need(p.looks.length<(vip(p,now)?6:2),'Лимит образов: 2, с GRAIL+ — 6');p.looks.push({id:makeId(),title:String(args.title||'Мой образ').trim().slice(0,40),shoe:a.uid,clothing:b.uid,scene:p.style.scene,created:now});break;}
      case 'delete-look': {p.looks=p.looks.filter(l=>l.id!==args.id);break;}
      case 'exchange-rubles': {const tokens=Number(args.tokens),amount=Number(args.rubles);need(int(tokens,1,1000000)&&int(amount,1,100000000)&&amount===tokens*10,'Курс обмена: 1 ✳ = 10 виртуальных ₽');spend(tokens,'Обмен ✳ на виртуальные рубли');cash(p,amount,'Обмен ✳ на виртуальные рубли',now,makeId);result.message=`Обмен завершён · +${amount} ₽`;break;}
      case 'buy-cosmetic': {const costs={patch:120,frame:180};need(costs[args.id]&&!p.cosmetics.includes(args.id),'Косметика уже есть или не найдена');spend(costs[args.id],'Косметика: '+args.id);p.cosmetics.push(args.id);break;}
      case 'polish': {need(p.owned.length,'Сначала найди вещь');spend(80,'Косметическая отделка');p.polish++;break;}
      case 'buy-scene': {const costs={bunker:180,rooftop:240,snow:320};need(costs[args.id]&&!p.scenes.includes(args.id),'Витрина уже есть или не найдена');spend(costs[args.id],'Фон гардеробной');p.scenes.push(args.id);p.style.scene=args.id;break;}
      case 'vip': {spend(300,'GRAIL+ · 30 дней · демо');const was=vip(p,now);p.vipUntil=Math.max(now,p.vipUntil)+30*DAY;if(!was)p.tries+=100;result.message='GRAIL+ включён на 30 дней за виртуальные ✳';break;}
      case 'profile': {const name=String(args.name||p.name).trim();need(name.length>=2&&name.length<=24,'Имя: от 2 до 24 символов');p.name=name;p.style.tagline=String(args.tagline??p.style.tagline).slice(0,100);if(args.accent){need(['orange','lime','ice'].includes(args.accent),'Неизвестный акцент');p.style.accent=args.accent;}if(args.frame){need(['plain','line','chrome','double','stamp'].includes(args.frame),'Неизвестная рамка');need(args.frame==='plain'||vip(p,now)||p.cosmetics.includes('frame'),'Рамки доступны с GRAIL+ или покупкой рамки');p.style.frame=args.frame;}if(args.scene){need(p.scenes.includes(args.scene),'Сначала открой этот фон');p.style.scene=args.scene;}if(args.showcase){need(Array.isArray(args.showcase)&&args.showcase.length<=(vip(p,now)?4:1),'Слишком много вещей на витрине');args.showcase.forEach(u=>item(p,u));p.style.showcase=[...new Set(args.showcase)];}break;}
      case 'setting': {need(['quick','autoSave','sound','seasonal','notifications'].includes(args.key),'Неизвестная настройка');if(args.key==='quick'&&args.value)need(vip(p,now),'Мгновенные дропы доступны с GRAIL+');p.settings[args.key]=!!args.value;break;}
      case 'chat': {const text=String(args.text||'').trim();need(text.length>0&&text.length<=70,'Сообщение: от 1 до 70 символов');need(!w.messages.some(m=>m.owner===actor&&now-m.at<1500),'Подожди немного перед следующим сообщением');if(args.reply)need(w.messages.some(m=>m.id===args.reply),'Сообщение для ответа не найдено');w.messages.push({id:makeId(),owner:actor,text,at:now,reply:args.reply||null});w.messages=w.messages.slice(-100);break;}
      case 'report': {need(w.messages.some(m=>m.id===args.id&&m.owner!==actor),'Сообщение не найдено');need(!w.reports.some(r=>r.message===args.id&&r.owner===actor),'Жалоба уже сохранена');w.reports.push({message:args.id,owner:actor,at:now});result.message='Жалоба сохранена локально. Отправки администраторам нет';break;}
      case 'new-profile': {const name=String(args.name||'').trim();need(name.length>=2&&name.length<=24,'Имя: от 2 до 24 символов');need(Object.keys(w.profiles).length<120,'Лимит локальных профилей — 120');const id=makeId();w.profiles[id]=player(id,name,now,makeId);if(args.ref&&w.profiles[args.ref])w.profiles[id].referrer=args.ref;result={message:'Локальный профиль создан',profile:id};break;}
      case 'ref-milestone': {const n=args.count,rows={10:50,25:150,50:400,100:1000};need(rows[n]&&Object.values(w.profiles).filter(q=>q.referrer===actor&&q.refPaid).length>=n&&!p.claims.includes('ref-'+n),'Рубеж ещё не достигнут или награда получена');p.claims.push('ref-'+n);earn(rows[n]*(vip(p,now)?2:1),'Награда за друзей');break;}
      case 'refresh': break;
      default: throw new Error('Неизвестное действие');
    }
    w.revision++;return {world:w,result};
  }
  return {KEY,HOUR,DAY,catalog,rarities,capsules,finishes,nextRarity,day,week,season,vip,limit,level,rank,uid,createWorld,normalizeWorld,locked,missions,achievements,passReward,act};
});
