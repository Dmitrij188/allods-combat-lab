/* Batch simulations use the same engine as the interactive arena. */
window.CombatBatch = (function(){
  const empty=()=>({wins:0,losses:0,timeouts:0,damage:0,dps:0,taken:0,healed:0,apm:0,seconds:0,winSeconds:0,hp:0,minDps:Infinity,maxDps:0,decisions:0});
  async function runSeries({engine,base,slots,pvp,n,cancelled,report}){
    const totals=Object.fromEntries(slots.map(v=>[v,empty()]));
    let completed=0,sim=null,reported=-1;
    while(completed<n&&!cancelled()){
      const deadline=performance.now()+20;
      do{
        if(!sim){const seed=((base.seed-1+completed)%4294967295)+1;sim=engine.create({...base,seed});}
        engine.step(sim);
        if(sim.done){
          for(const v of slots){
            const p=sim.players[v],a=totals[v],t=p.end??sim.t,dps=t?p.damage/t:0;
            const win=p.hp>0&&(pvp?sim.winner===v:sim.bosses[v].hp<=0);
            if(win){a.wins++;a.winSeconds+=t;}else if(p.hp<=0)a.losses++;else a.timeouts++;
            a.damage+=p.damage;a.dps+=dps;a.taken+=p.taken;a.healed+=p.healed;a.apm+=t?p.actions*60/t:0;a.seconds+=t;a.hp+=100*p.hp/p.maxHp;a.minDps=Math.min(a.minDps,dps);a.maxDps=Math.max(a.maxDps,dps);a.decisions+=p.aiDecisions||0;
          }
          completed++;sim=null;
        }
      }while(completed<n&&!cancelled()&&performance.now()<deadline);
      if(completed!==reported){report({completed,totals});reported=completed;}
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    return {completed,totals,cancelled:cancelled()};
  }
  function mount({engine,config,slots,names,pvp}){
    const panel=document.createElement('details');
    panel.className='panel result';
    panel.style.margin='12px 0';
    panel.innerHTML='<summary style="font-size:14px;font-weight:650">Серия боёв · пакетная симуляция</summary><div class="toolbar"><label>Количество <select data-count><option>50</option><option>100</option><option>1000</option></select></label><button type="button" class="primary" data-run>Запустить серию</button><button type="button" data-stop disabled>Остановить</button></div><p>Автобой без анимации. Настройки фиксируются при запуске, для каждого прогона используется новый seed. '+(pvp?'Один прогон — одна дуэль.':'Один прогон — один сравнительный сценарий в выбранном режиме босса.')+'</p><progress data-progress value="0" max="1" style="width:100%"></progress><p data-status role="status" aria-live="polite">Готово к запуску.</p><div data-output style="overflow-x:auto"></div>';
    const main=document.querySelector('main');main.append(panel);
    const q=s=>panel.querySelector(s),run=q('[data-run]'),stop=q('[data-stop]'),count=q('[data-count]'),progress=q('[data-progress]'),status=q('[data-status]'),output=q('[data-output]');
    const fmt=(n,d=0)=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:d});

    let cancelled=false,running=false,worker=null;
    stop.addEventListener('click',()=>{cancelled=true;stop.disabled=true;if(worker)worker.postMessage({type:'stop'});});
    run.addEventListener('click',async()=>{
      if(running)return;
      running=true;cancelled=false;run.disabled=true;count.disabled=true;stop.disabled=false;output.replaceChildren();
      const n=Number(count.value);let totals=Object.fromEntries(slots.map(v=>[v,empty()]));
      let completed=0,base,failed=false;
      progress.max=n;progress.value=0;
      function display(){
        if(!completed)return;
        const rows=[
          ['Победы',a=>fmt(a.wins)+' ('+fmt(a.wins*100/completed,1)+'%)'],
          ['Поражения',a=>fmt(a.losses)+' ('+fmt(a.losses*100/completed,1)+'%)'],
          ['Лимит времени / ничья',a=>fmt(a.timeouts)],
          ['Среднее время боя, с',a=>fmt(a.seconds/completed,1)],
          ['Среднее время победы, с',a=>a.wins?fmt(a.winSeconds/a.wins,1):'—'],
          ['Средний DPS',a=>fmt(a.dps/completed)],
          ['Минимальный / максимальный DPS',a=>fmt(a.minDps)+' / '+fmt(a.maxDps)],
          ['Средний нанесённый урон',a=>fmt(a.damage/completed)],
          ['Средний полученный урон',a=>fmt(a.taken/completed)],
          ['Среднее лечение',a=>fmt(a.healed/completed)],
          ['Средний APM',a=>fmt(a.apm/completed,1)],
          ['Среднее число тактических решений',a=>fmt(a.decisions/completed,1)],
          ['Средний остаток HP, %',a=>fmt(a.hp/completed,1)]
        ];
        output.innerHTML='<table class="table"><thead><tr><th>Метрика</th>'+slots.map(v=>'<th>'+names[v]+' · '+(base[v].aiMode==='baseline'?'Baseline':'Тактический AI')+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([label,f])=>'<tr><th>'+label+'</th>'+slots.map(v=>'<td>'+f(totals[v])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
      }
      try{
        base=config();for(const v of slots)base[v].auto=true;
        const report=r=>{completed=r.completed;totals=r.totals;progress.value=completed;status.textContent='Выполнено: '+completed+' / '+n;};
        let result;
        if(typeof Worker!=='undefined'){
          try{
            result=await new Promise((resolve,reject)=>{
              worker=new Worker('combat-batch-worker.js?v=0.54.2');
              worker.onmessage=e=>{const m=e.data;if(m.type==='progress')report(m.result);else if(m.type==='done')resolve(m.result);else if(m.type==='error')reject(Error(m.message));};
              worker.onerror=e=>reject(Error(e.message||'Web Worker недоступен'));
              worker.postMessage({type:'start',base,slots,pvp,n});
            });
          }catch(e){if(completed||cancelled)throw e;status.textContent='Worker недоступен · локальное выполнение';}
          finally{if(worker)worker.terminate();worker=null;}
        }
        if(!result&&!cancelled)result=await runSeries({engine,base,slots,pvp,n,cancelled:()=>cancelled,report});
        if(result)report(result);
      }catch(e){failed=true;status.textContent='Ошибка: '+e.message+' · завершено '+completed+' / '+n;}
      finally{
        display();if(!failed)status.textContent=(cancelled?'Остановлено: ':'Завершено: ')+completed+' / '+n+' · начальный seed '+(base?.seed??'—');
        running=false;run.disabled=false;count.disabled=false;stop.disabled=true;
      }
    });
  }
  return {mount,runSeries};
})();