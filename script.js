// Simple drag & drop logic with placement validation
    const partsContainer = document.getElementById('parts');
    const partEls = [...document.querySelectorAll('.part')];
    const dropzones = [...document.querySelectorAll('.dropzone')];
    const status = document.getElementById('status');
    const placedList = document.getElementById('placedList');
    const powerBtn = document.getElementById('powerBtn');
    const resetBtn = document.getElementById('resetBtn');
    const message = document.getElementById('message');

    let placed = {}; // slot -> type

    // make parts draggable
    partEls.forEach(el => {
      el.addEventListener('dragstart', (e)=>{
        e.dataTransfer.setData('text/plain', el.dataset.type);
        // we also set a data for the dragged element id (unique via type + timestamp maybe)
        e.dataTransfer.setData('text/id', el.dataset.type);
        setTimeout(()=> el.classList.add('dragging'), 0);
      });
      el.addEventListener('dragend', ()=> el.classList.remove('dragging'));
    });

    // allow drop
    dropzones.forEach(zone => {
      zone.addEventListener('dragover', e => {
        e.preventDefault();
        zone.style.opacity = '1';
      });
      zone.addEventListener('dragleave', e => {
        zone.style.opacity = '';
      });

      zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.style.opacity = '';
        const type = e.dataTransfer.getData('text/plain');
        handleDrop(zone, type);
      });
    });

    // also allow dragging placed items back to palette
    function createPlacedElement(type){
      const box = document.createElement('div');
      box.className = 'placed';
      box.draggable = true;
      box.dataset.type = type;
      box.innerHTML = `<div style="width:34px;height:34px;border-radius:6px;display:flex;align-items:center;justify-content:center">${iconFor(type)}</div><div style="margin-left:8px"><b>${labelFor(type)}</b><div style="font-size:12px;color:var(--muted)">Arraste para remover</div></div>`;

      box.addEventListener('dragstart',(e)=>{
        e.dataTransfer.setData('text/plain', box.dataset.type);
        e.dataTransfer.setData('text/fromPlaced','true');
        setTimeout(()=> box.style.opacity='0.2',0);
      });
      box.addEventListener('dragend',()=>box.style.opacity='');
      return box;
    }

    function handleDrop(zone, type){
      const slot = zone.closest('.slot').dataset.slot;
      const accept = zone.dataset.accept.split(',').map(s=>s.trim());
      // if zone already has a placed element, reject or swap
      if(zone.querySelector('.placed')){
        showMsg('Espaço já ocupado. Remova primeiro.', true);
        return;
      }
      if(!accept.includes(type)){
        showMsg('Peça incompatível com este slot.', true);
        return;
      }

      // create placed element and append
      const placedEl = createPlacedElement(type);
      zone.appendChild(placedEl);
      zone.closest('.slot').classList.remove('empty');
      placed[slot] = type;
      updateUI();

      // allow removing by dragging back to palette
      placedEl.addEventListener('dragstart', ()=>{});
    }

    // palette drop: remove placed items
    partsContainer.addEventListener('dragover', e=>{e.preventDefault();});
    partsContainer.addEventListener('drop', e=>{
      e.preventDefault();
      const type = e.dataTransfer.getData('text/plain');
      // find placed element with that type (first occurrence)
      const placedEls = [...document.querySelectorAll('.dropzone .placed')];
      const match = placedEls.find(p=>p.dataset.type === type);
      if(match){
        const parentSlot = match.closest('.slot').dataset.slot;
        match.remove();
        document.querySelector(`[data-slot="${parentSlot}"]`).classList.add('empty');
        delete placed[parentSlot];
        updateUI();
        showMsg('Peça removida.', false);
      }
    });

    function updateUI(){
      const keys = Object.keys(placed);
      status.textContent = `Peças colocadas: ${keys.length}/6`;
      if(keys.length===0) placedList.textContent = 'Nenhum';
      else placedList.innerHTML = keys.map(k=>`<div>${labelFor(placed[k])} <small style="color:var(--muted)">(slot: ${k.replace('-slot','')})</small></div>`).join('');
      message.textContent = keys.length===6 ? 'Montagem completa — pronto para ligar!' : 'Aguardando...';
    }

    powerBtn.addEventListener('click', ()=>{
      const needed = ['cpu-slot','ram-slot','gpu-slot','storage-slot','psu-slot'];
      const missing = needed.filter(s=>!placed[s]);
      if(missing.length>0){
        showMsg('Faltam peças importantes: ' + missing.map(m=>m.replace('-slot','')).join(', '), true);
        return;
      }
      // simple compatibility check example
      // e.g., if cpu is placed but no mobo placed, it's okay for demo
      showMsg('PC ligado com sucesso! ✅ (Apresente: explique cada componente.)', false);
      powerBtn.disabled = true;
      powerBtn.textContent = 'Ligado';
    });

    resetBtn.addEventListener('click', ()=>{
      // remove all placed
      const placedEls = [...document.querySelectorAll('.dropzone .placed')];
      placedEls.forEach(e=>e.remove());
      [...document.querySelectorAll('.slot')].forEach(s=>s.classList.add('empty'));
      placed = {};
      powerBtn.disabled = false;
      powerBtn.textContent = 'Power On';
      updateUI();
      showMsg('Montagem resetada.', false);
    });

    function showMsg(txt, isError=false){
      message.textContent = txt;
      message.style.color = isError ? '#ff7373' : 'var(--muted)';
      setTimeout(()=>{
        // only reset to default if state didn't change
        if(message.textContent === txt) message.textContent = Object.keys(placed).length===6 ? 'Montagem completa — pronto para ligar!' : 'Aguardando...';
        message.style.color = '';
      }, 2200);
    }

    function labelFor(type){
      switch(type){
        case 'cpu': return 'CPU (Processador)';
        case 'ram': return 'Memória RAM';
        case 'gpu': return 'Placa de vídeo (GPU)';
        case 'psu': return 'Fonte (PSU)';
        case 'storage': return 'SSD / HDD';
        case 'mobo': return 'Placa-mãe';
        default: return type;
      }
    }
    function iconFor(type){
      switch(type){
        case 'cpu': return '🧠';
        case 'ram': return '🧩';
        case 'gpu': return '🎮';
        case 'psu': return '⚡';
        case 'storage': return '💾';
        case 'mobo': return '🔌';
        default: return '🔧';
      }
    }

    // small accessibility: allow clicking part to create a clone and place into first matching empty slot
    document.querySelectorAll('.part').forEach(p=>{
      p.addEventListener('dblclick', ()=>{
        const t = p.dataset.type;
        const targetZone = dropzones.find(z=>z.dataset.accept.split(',').includes(t) && !z.querySelector('.placed'));
        if(targetZone) handleDrop(targetZone,t);
        else showMsg('Nenhum espaço vazio compatível.', true);
      });
    });

    // init
    updateUI();