export function mountCommands(container,library,play){
  const {addCommand,loadCommands,saveCommands,removeCommand,notation,layers,caseSensitive}=library;
  const example=layers[0][0];
  const layerLabels=Array.from(document.querySelectorAll('#layer-depth option'),option=>option.textContent);

  container.innerHTML=`
    <div id="command-buttons"></div>
    <button id="manage-commands">＋ Créer ou gérer</button>
    <dialog id="commands-dialog">
      <div class="dialog-head"><h2>Mes commandes</h2>
        <button class="close" aria-label="Fermer"><svg><use href="../icons.svg#icon-close"/></svg></button>
      </div>
      <form autocomplete="off">
        <label>Nom<input name="symbol" placeholder="P" autocapitalize="characters" spellcheck="false" autofocus></label>
        <label>Séquence<input name="sequence" placeholder="T^5 ${example}" autocapitalize="${caseSensitive?'off':'characters'}" autocorrect="off" spellcheck="false" required></label>
        <p>Séparez les coups par des espaces. Tapez ${example}' pour ${example}′ et T^5 pour T⁵. Pour une puissance seule, le nom est facultatif.</p>
        <p>${layers.map((moves,i)=>`<b>${layerLabels[i]??'Mouvements'}</b> · ${moves.join(' ')}`).join('<br>')}</p>
        <div class="power-tools">
          <input name="exponent" aria-label="Exposant" inputmode="numeric" placeholder="5" value="2">
          <button type="button" class="plain" id="insert-power">Insérer la puissance</button>
        </div>
        <output id="command-preview"></output>
        <button class="primary">Enregistrer</button>
      </form>
      <p role="alert"></p>
      <div id="command-list"></div>
    </dialog>`;
  const dialog=container.querySelector('dialog'),form=dialog.querySelector('form');
  const {symbol,sequence,exponent}=form.elements;
  const error=dialog.querySelector('[role=alert]');
  const buttons=container.querySelector('#command-buttons'),list=dialog.querySelector('#command-list');
  let commands=loadCommands();
  function preview(){
    error.textContent='';
    const name=symbol.value.trim();
    form.querySelector('output').textContent=notation((name?name+' = ':'')+sequence.value);
  }
  form.oninput=preview;
  form.querySelector('#insert-power').onclick=()=>{
    if(!/^[1-9]\d*$/.test(exponent.value)){
      error.textContent='Choisissez un exposant entier positif.';
      exponent.focus();
      return;
    }
    const end=sequence.selectionEnd;
    const pos=sequence.value.slice(0,end).trimEnd().length;
    sequence.setRangeText('^'+exponent.value,pos,pos,'end');
    sequence.focus();
    preview();
  };
  container.querySelector('#manage-commands').onclick=()=>{
    form.reset();
    preview();
    dialog.showModal();
  };
  function commit(next){
    try{saveCommands(next);}
    catch{
      error.textContent='Enregistrement impossible. Vérifiez le stockage local du navigateur.';
      return false;
    }
    commands=next;
    render();
    return true;
  }
  form.onsubmit=event=>{
    event.preventDefault();
    try{
      if(commit(addCommand(commands,symbol.value,sequence.value)))dialog.close();
    }catch(e){error.textContent=e.message;}
  };
  function render(){
    buttons.replaceChildren();
    list.replaceChildren();
    for(const {name,source,moves} of commands){
      const label=notation(name);
      const definition=label+' = '+notation(name===source?moves.join(' '):source);
      const button=document.createElement('button');
      button.dataset.command=name;
      button.title=definition;
      button.textContent=name.includes('^')?label:definition;
      button.onclick=()=>play(name,moves);
      buttons.append(button);
      const row=document.createElement('div'),description=document.createElement('span');
      description.textContent=definition;
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='Supprimer';
      remove.setAttribute('aria-label','Supprimer '+label);
      remove.onclick=()=>{
        if(!confirm('Supprimer '+label+' ? Les séquences qui l’utilisent conserveront tous leurs mouvements.'))return;
        preview();
        commit(removeCommand(commands,name));
      };
      row.append(description,remove);
      list.append(row);
    }
  }
  render();
}
