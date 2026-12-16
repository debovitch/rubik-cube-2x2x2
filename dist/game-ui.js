export function mountGame(root,model,family,puzzle,catalog){
  const {size}=model;
  const cubic=family==='cubic',vertexTurns=puzzle && !puzzle.shape.faceTurns;
  const title=cubic?'Rubik’s Cube':model.name;
  const subject={cubic:'le cube',tetrahedral:'le tétraèdre',octahedral:'l’octaèdre',dodecahedral:'le dodécaèdre',icosahedral:'l’icosaèdre',cuboctahedral:'le cuboctaèdre'}[family];
  const target=vertexTurns?'une pointe':'une face';
  const vertexPyramids=!!puzzle?.shape.pyramids;
  const faceCount={4:'quatre',6:'six',8:'huit',12:'douze',14:'quatorze',20:'vingt'}[puzzle?.shape.faces.length??6];
  const layerCount=puzzle?.rules.maxDepth?.(size)??Math.ceil(size/2);
  const layerOptions=Array.from({length:layerCount},(_,i)=>{
    const depth=i+1;
    if(vertexTurns){
      const label=['Pointe seule','Deux couches','Trois couches'][i];
      return `<option value="${depth}" ${size===3 && depth===2?'selected':''}>${label}</option>`;
    }
    if(!cubic)return `<option value="${depth}">${depth===1?'Couche extérieure':'Deux couches'}</option>`;
    const label=depth===1?'Extérieure':depth===2?(size===3?'Centrale':'Intérieure'):'Couche '+depth;
    return `<option value="${depth}">${label}</option>`;
  });
  const layerPicker=layerCount===1?'':`<select id="layer-depth" aria-label="Couche à tourner">${layerOptions.join('')}</select>`;
  root.insertAdjacentHTML('beforebegin',`
    <header><div class="wrap topbar">
      <a class="brand" href="../"><img src="../cube.svg" width="33" height="36" alt="">Atelier Cube</a>
      <button class="guide" id="guide"><svg><use href="../icons.svg#icon-help"/></svg>Guide de jeu</button>
    </div></header>`);
  root.innerHTML=`
  <nav class="crumb" aria-label="Fil d’Ariane"><a href="${catalog.path}">${catalog.name}</a><span aria-hidden="true">/</span>${model.name}${cubic?'':' · '+model.label}</nav>
  <div class="intro">
    <div><h1 class="titleline">${title} <span class="size-badge">${model.label}</span></h1><p>${model.objective}</p></div>
    <div class="stats">
      <div class="stat"><span><svg><use href="../icons.svg#icon-clock"/></svg>Temps</span><output id="timer" aria-live="off">00:00</output></div>
      <div class="stat"><span><svg><use href="../icons.svg#icon-moves"/></svg>Coups</span><output id="count" aria-live="off">0</output></div>
    </div>
  </div>
  <div class="play-layout">
    <section class="stage" aria-label="Espace de jeu">
      <canvas id="board" tabindex="0" aria-label="${!cubic?`${title} en trois dimensions. Touchez ${target} ou sa lettre pour la tourner. Glissez pour orienter la vue.`:'Cube en trois dimensions. Le décor indique les couleurs des six faces du cube résolu. À chaque sommet, le repère est entièrement doré si la pièce est bien placée et bien orientée, entièrement argenté si elle est bien placée mais tournée. Si la pièce est ailleurs, seules les trois facettes extérieures portent les couleurs attendues. Une flèche indique le sens de sa torsion. Maintenez un repère pour localiser sa pièce, ou un coin pour faire pulser son repère de destination. Glissez une rangée pour la tourner, ou utilisez les boutons de face. Les flèches du clavier orientent la vue.'}"></canvas>
      <div class="stage-top"><div class="state-group"><span id="status" class="status" role="status">Prêt à jouer</span><span id="mix-progress" hidden></span></div><button class="view-btn" id="view" aria-label="Recentrer la vue" title="Recentrer la vue"><svg><use href="../icons.svg#icon-center"/></svg></button></div>
      <span class="stage-hint"><svg><use href="../icons.svg#icon-hand"/></svg>${!cubic?`Toucher ${target} pour la tourner · Glisser pour pivoter`:'Glisser pour pivoter · Maintenir un coin ou un repère'}</span>
    </section>
    <section class="controls card" aria-labelledby="cmd-title">
      <h2 id="cmd-title"><span class="icon-tile"><svg><use href="../icons.svg#icon-sliders"/></svg></span>Commandes</h2>
      <button class="primary" id="mix"><svg><use href="../icons.svg#icon-shuffle"/></svg>Mélanger ${subject}</button>
      <div id="custom-commands" role="group" aria-label="Séquences de rotations"></div>
      <div class="face-section"><h3>${vertexTurns?'Tourner un sommet':layerCount===1?'Tourner une face':'Tourner une couche'}</h3>
        ${layerPicker}
        <div class="direction" role="group" aria-label="Sens de rotation"><button id="forward" aria-pressed="true"><svg><use href="../icons.svg#icon-cw"/></svg>Horaire</button><button id="reverse" aria-pressed="false"><svg><use href="../icons.svg#icon-ccw"/></svg>Inverse</button></div>
        <div id="face-grid" class="face-grid">${!cubic?'':'<button id="flip" class="flip-cube" type="button" aria-pressed="false">Retourner le cube</button>'}</div>
      </div>
      <div class="secondary-row"><button id="undo" disabled><svg><use href="../icons.svg#icon-undo"/></svg>Annuler</button><button id="reset"><svg><use href="../icons.svg#icon-ccw"/></svg>Réinitialiser</button></div>
    </section>
  </div>
  <section class="history card" aria-labelledby="hist-title"><div class="history-head"><span class="history-icon"><svg><use href="../icons.svg#icon-history"/></svg></span><h2 id="hist-title">Historique</h2></div><div id="history" class="history-list" tabindex="0" aria-label="Coups joués">Aucun coup joué</div></section>
<dialog id="help-dialog"><div class="dialog-head"><h2>Guide de jeu</h2><button class="close" aria-label="Fermer"><svg><use href="../icons.svg#icon-close"/></svg></button></div>
  <p>Appuyez sur <b>Mélanger ${subject}</b>, puis ${vertexPyramids?'replacez chaque face triangulaire devant la paroi de sa couleur':`retrouvez une couleur unie sur chacune des ${faceCount} faces`}. Le chronomètre démarre à votre premier coup.</p>
  <h3>Le modèle ${model.label}</h3>
  <p>${model.guide}</p>
  ${puzzle?.shape.skybox?'<p>Les couleurs du décor indiquent la position des carrés dans le cuboctaèdre résolu. Le plafond jaune correspond à B et le sol blanc à E. Les murs orange, vert, rouge et bleu correspondent respectivement à A, C, D et F.</p>':''}
  ${cubic?cubeGuide(size):vertexPyramids?octahedronVertexGuide():vertexTurns?vertexGuide(puzzle,faceCount):faceTurnGuide(puzzle.shape,faceCount,layerCount)}
  <h3>Séquences</h3>
  <p>Dans <b>Créer ou gérer</b>, séparez les mouvements par des espaces. Reprenez la notation des boutons pour chaque couche. L’apostrophe inverse un mouvement ou une commande. Par exemple, créez P avec <b>T^5 ${cubic?'R':puzzle.rules.moveName(puzzle.shape.axes[0].key,1)}</b>, puis Q avec <b>P^2 T</b>. T⁵ et T¹⁵ répètent la commande initiale cinq et quinze fois.</p>
  <p>Chaque bouton compte pour un seul coup, y compris pour l’annulation. ${cubic?'Les faces suivent votre orientation au moment de l’appui.':'Les lettres restent attachées au solide quand vous changez de vue.'} Les commandes sont enregistrées pour ce jeu dans ce navigateur. Elles ne sont pas modifiables. Si vous en supprimez une, les séquences qui l’appellent conservent ses rotations.</p>
  <button class="primary dialog-end">Jouer</button></dialog>
<dialog id="reset-dialog"><div class="dialog-head"><h2>Réinitialiser ${subject}&nbsp;?</h2><button class="close" aria-label="Fermer"><svg><use href="../icons.svg#icon-close"/></svg></button></div>
  <p>Les faces retrouveront leurs couleurs de départ. Le temps et l’historique de cette partie seront effacés.</p><div class="dialog-actions"><button class="plain dialog-end">Continuer la partie</button><button class="primary" id="confirm-reset">Réinitialiser</button></div></dialog>`;
}

function cubeGuide(size){
  return `<h3>Repères de départ</h3>
  <p>Dans la vue de départ, le mur rouge à gauche correspond à B et le mur bleu à droite à R. Leurs murs opposés sont orange (F) et vert (L). Le sol est blanc (D) et le plafond jaune (U). Le coin rouge-blanc-bleu du cube résolu se trouve en BDR. Lorsque la pièce attendue est ailleurs, les trois facettes extérieures du repère indiquent ses couleurs et les trois facettes intérieures sont sombres. Quand la pièce est au bon sommet, le repère devient entièrement <b>doré</b> si elle est bien orientée, ou entièrement <b>argenté</b> si elle est tournée. Autour du repère argenté, la flèche suit la torsion de 120° autour de la diagonale. Elle va de la direction attendue de l’autocollant jaune ou blanc à sa direction actuelle.</p>
  <h3>Associer une pièce à son repère</h3>
  <p>Maintenez le doigt ou le bouton de la souris sur un petit repère. La pièce attendue à ce sommet pulse là où elle se trouve, même si sa couche est masquée. Les autres pièces visibles deviennent translucides. Inversement, maintenez un coin immobile pour faire pulser le repère du sommet où elle doit aller, même à l’arrière du cube. Relâchez pour retrouver la vue précédente.</p>
  <h3>Masquer une couche</h3>
  <p>Appuyez sur <b>Cacher</b> sous une face pour masquer les ${size*size} pièces de sa couche extérieure. <b>Montrer</b> les réaffiche. ${size===2?'En masquant deux couches opposées, vous pouvez observer les huit repères seuls.':'Masquez deux faces opposées pour observer les couches intérieures.'}</p>
  <h3>Au doigt ou à la souris</h3>
  <p>Glissez une rangée du cube pour la tourner d’un quart de tour. Glissez sur le décor pour regarder le cube sous un autre angle.</p>
  <h3>Avec les commandes</h3>
  <p>${size>2?'Choisissez d’abord la couche à tourner. Le chiffre devant la lettre indique sa profondeur depuis la face choisie. Par exemple, <b>2R</b> tourne uniquement la deuxième couche en partant de la droite. Les boutons Cacher et Montrer agissent sur les faces extérieures. ':''}Choisissez <b>Horaire</b> ou <b>Inverse</b>, puis une face. Le sens se lit en regardant cette face de face. Les boutons L, F, R et B suivent votre position autour du cube. Leur couleur indique la face commandée dans le repère du cube résolu. U reste côté plafond et D côté sol, même en vue plongeante. <b>Retourner le cube</b> effectue un demi-tour autour de l’axe des faces verte et bleue. Le blanc de départ passe en U et le jaune en D. Appuyez de nouveau pour retrouver l’orientation initiale. L’historique note les coups dans le repère de départ.</p>
  <h3>Au clavier</h3>
  <p>Les touches <kbd>U</kbd>, <kbd>R</kbd>, <kbd>F</kbd>, <kbd>D</kbd>, <kbd>L</kbd> et <kbd>B</kbd> suivent les mêmes directions que les boutons. Maintenez <kbd>Maj</kbd> pour inverser le sens sélectionné. Les flèches orientent la vue.</p>`;
}

function octahedronVertexGuide(){
  return `<h3>Lire le décor et les pyramides</h3>
    <p>Chaque paroi triangulaire du décor donne la couleur de la face qui lui fait face dans l’octaèdre résolu. Les six petites pyramides restent fixes pendant les rotations.</p>
    <p>Une pyramide <b>dorée</b> indique que les quatre couleurs du sommet sont à leur place. Elle devient <b>argentée</b> si les quatre bonnes couleurs sont réunies mais que leur orientation doit encore être corrigée. S’il manque une couleur, les quatre facettes de la pyramide montrent les couleurs attendues.</p>
    <h3>Choisir un sommet</h3>
    <p>Touchez un sommet, sa pyramide ou sa lettre. Les boutons et les touches <kbd>U</kbd> (haut), <kbd>D</kbd> (bas), <kbd>L</kbd> (gauche), <kbd>R</kbd> (droite), <kbd>F</kbd> (avant) et <kbd>B</kbd> (arrière) commandent les mêmes quarts de tour. Maintenez <kbd>Maj</kbd> pour inverser le sens. Glissez sur le plateau ou utilisez les flèches du clavier pour orienter la vue.</p>`;
}

function vertexGuide({size,shape,rules},faceCount){
  const degrees=Math.round(shape.turnAngle*180/Math.PI);
  const layerCount=rules.maxDepth(size),key=shape.axes[0].key;
  const notation=[`<b>${rules.moveName(key,1)}</b> pour la pointe seule`,
    `<b>${rules.moveName(key,2)}</b> pour deux couches`,
    `<b>${rules.moveName(key,3)}</b> pour trois couches`].slice(0,layerCount);
  const shortcuts=shape.axes.length===4
    ? 'les touches <kbd>U</kbd> (haut), <kbd>L</kbd> (gauche), <kbd>R</kbd> (droite) et <kbd>B</kbd> (arrière)'
    : `les touches <kbd>${shape.axes[0].key}</kbd> à <kbd>${shape.axes.at(-1).key}</kbd>`;
  return `<h3>Tourner un sommet</h3>
    <p>Chaque coup tourne de ${degrees}° autour de l’axe qui relie le sommet au centre du solide. Le sens horaire se lit en regardant depuis la pointe vers le centre.</p>
    <p>${layerCount>1?'Choisissez le nombre de couches à tourner depuis le sommet. ':''}L’historique indique ${notation.join(', ')}. Le signe prime (′) indique le sens inverse.</p>
    <h3>Au doigt, à la souris ou au clavier</h3>
    <p>Touchez une pointe ou sa lettre pour la tourner. Vous pouvez aussi utiliser le bouton correspondant ou ${shortcuts}. Les lettres suivent les sommets quand vous changez de vue. Maintenez <kbd>Maj</kbd> pour inverser le sens sélectionné.</p>
    <p>Glissez sur le plateau ou utilisez les flèches du clavier pour observer les ${faceCount} faces.</p>`;
}

function faceTurnGuide(shape,faceCount,layerCount){
  const first=shape.axes[0].key,last=shape.axes.at(-1).key;
  const rotation=shape.turnAngle?' de '+Math.round(shape.turnAngle*180/Math.PI)+'°':'';
  return `<h3>Tourner une face</h3>
    <p>Les lettres ${first} à ${last} repèrent les ${faceCount} faces. Touchez une face, sa lettre ou le bouton correspondant pour la tourner${rotation}. Le sens horaire se lit en regardant cette face de face.</p>
    ${layerCount>1?'<p>Choisissez <b>Couche extérieure</b> pour tourner une seule couche, ou <b>Deux couches</b> pour entraîner aussi sa voisine. Dans l’historique, 2A désigne les deux couches du côté de A.</p>':''}
    <h3>Observer et jouer au clavier</h3>
    <p>Glissez sur le plateau ou utilisez les flèches du clavier pour observer toutes les faces. Chaque lettre reste attachée à sa face. Les touches <kbd>${first}</kbd> à <kbd>${last}</kbd> tournent les faces. Maintenez <kbd>Maj</kbd> pour inverser le sens sélectionné.</p>`;
}
