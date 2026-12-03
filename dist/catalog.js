import {catalogs} from './models.js';
import {previewPolyhedron} from './polyhedron-view.js';

function cubePreview(size){
  const tiles='<i></i>'.repeat(size*size);
  return `<div class="preview" aria-hidden="true">
    <div class="model-shadow"></div>
    <div class="mini-cube" style="--size:${size}">
      <div class="mini-face mini-top">${tiles}</div>
      <div class="mini-face mini-front">${tiles}</div>
      <div class="mini-face mini-right">${tiles}</div>
    </div>
  </div>`;
}

const catalog=catalogs[document.querySelector('main').dataset.catalog??'platon'];
for(const family of catalog.series){
  const list=document.getElementById(family.id);
  for(const {size,name,description,palette,slug,label} of family.models){
    const item=document.createElement('li');
    item.innerHTML=`
      <a class="model-card ${palette}" href="../${slug}/" aria-labelledby="model-${slug}">
        ${family.Puzzle?'<div class="preview polyhedron-preview" aria-hidden="true"><div class="model-shadow"></div><canvas></canvas></div>':cubePreview(size)}
        <div class="model-info">
          <h3 id="model-${slug}">${name} <span class="size-badge">${label}</span></h3>
          <p>${description}</p>
          <span class="play-link"><span class="play-icon" aria-hidden="true"></span>Jouer</span>
        </div>
      </a>`;
    list.append(item);
    if(family.Puzzle)previewPolyhedron(item.querySelector('canvas'),new family.Puzzle(size));
  }
}
