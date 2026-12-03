import {Tetrahedron} from './tetrahedron.js';
import {Octahedron} from './octahedron.js';
import {Dodecahedron} from './dodecahedron.js';
import {Icosahedron} from './icosahedron.js';
import {Cuboctahedron} from './cuboctahedron.js';

export const dimensions=size=>[size,size,size].join('×');

const cubes=[
  {
    size:2, name:'Pocket Cube', palette:'apricot',
    objective:'Retrouvez une couleur unie sur chacune des six faces.',
    description:'Huit coins à placer et à orienter pour former six faces unies.',
    guide:'Le 2×2×2 est composé de huit coins. Chacun porte trois couleurs qui indiquent les trois faces auxquelles il appartient.'
  },
  {
    size:3, name:'Cube classique', palette:'mint',
    objective:'Alignez les coins et les arêtes autour des six centres.',
    description:'Six centres, douze arêtes et huit coins à faire coïncider.',
    guide:'Chaque face a un centre. Pour résoudre le cube, faites correspondre les deux couleurs de chaque arête et les trois couleurs de chaque coin aux centres voisins.'
  },
  {
    size:4, name:'Rubik’s Revenge', palette:'lavender',
    objective:'Reconstituez les centres et réunissez les arêtes par paires.',
    description:'Quatre couches pour former les centres et réunir les arêtes par paires.',
    guide:'Chaque face a quatre pièces centrales et chaque arête se compose de deux pièces. Les rotations des couches intérieures permettent de réunir les centres de même couleur et de former les douze paires d’arêtes.'
  }
];

const tetrahedra=[
  {
    size:2, palette:'peach',
    objective:'Orientez les quatre pointes pour retrouver une couleur par face.',
    description:'Deux segments par arête et quatre triangles par face. Chaque pointe tourne indépendamment.',
    guide:'Chaque face contient un triangle central et trois triangles de pointe. Les quatre triangles centraux donnent les couleurs à retrouver.'
  },
  {
    size:3, palette:'sage',
    objective:'Alignez les arêtes et les pointes pour reformer les quatre faces.',
    description:'Trois segments par arête et neuf triangles par face. Faites tourner une pointe ou deux couches ensemble.',
    guide:'Les coupes parallèles aux faces partagent chaque arête en trois segments égaux. Une rotation sur deux couches déplace aussi les pièces des arêtes.'
  }
];

function polyhedralSeries(id,Puzzle,name,slug,models){
  return {id,Puzzle,models:models.map(model=>({
    ...model,name,slug:slug+'-'+model.size,label:'Ordre '+model.size
  }))};
}

const octahedra=[
  {
    size:1,palette:'honey',
    objective:'Replacez les huit faces aux couleurs indiquées par le décor.',
    description:'Un quart de tour autour d’un sommet fait pivoter quatre faces triangulaires entières.',
    guide:'Choisissez l’un des six sommets. Vu depuis ce sommet, un coup fait pivoter la moitié de l’octaèdre de 90° dans le sens choisi. Le carré qui passe par le centre sépare les quatre faces mobiles des quatre faces fixes.'
  },
  {
    size:2,palette:'sky',
    objective:'Retrouvez une couleur unie sur chacune des huit faces.',
    description:'Deux segments par arête et quatre triangles par face. Faites pivoter une moitié de l’octaèdre.',
    guide:'Un tour entraîne la moitié de l’octaèdre autour du centre de la face choisie. Les quatre triangles de cette face tournent ensemble et les couleurs changent sur les faces voisines.'
  },
  {
    size:3,palette:'lilac',
    objective:'Réunissez les neuf triangles de même couleur sur chaque face.',
    description:'Trois segments par arête et neuf triangles par face. Tournez une couche ou deux à la fois.',
    guide:'Les coupes parallèles aux faces partagent l’octaèdre en trois couches dans la direction choisie. Vous pouvez faire tourner la couche extérieure seule ou avec la couche centrale.'
  }
];

const dodecahedra=[
  {
    size:2,palette:'honey',
    objective:'Réunissez les cinq pièces de même couleur sur chacune des douze faces.',
    description:'Deux segments par arête et vingt coins à placer pour reconstituer les douze pentagones.',
    guide:'Cinq pièces de coin se rejoignent au centre de chaque pentagone. Chaque coin porte trois couleurs. Tourner une face déplace ses cinq coins ensemble.'
  },
  {
    size:3,palette:'rose',
    objective:'Réunissez les coins et les arêtes autour des douze centres.',
    description:'Trois segments par arête. Alignez les coins et les arêtes autour de chaque centre pentagonal.',
    guide:'Un centre pentagonal indique la couleur à retrouver sur chaque face. Chaque rotation déplace cinq coins et cinq pièces d’arête autour de ce centre.'
  }
];

const icosahedra=[
  {
    size:2,palette:'lagoon',
    objective:'Reformez les vingt faces unies en tournant une ou deux couches.',
    description:'Deux segments par arête et quatre triangles par face. Tournez une pointe seule ou les deux couches ensemble.',
    guide:'Une pointe seule entraîne un triangle sur chacune des cinq faces qui se rejoignent au sommet. Avec deux couches, ces cinq faces tournent ensemble, y compris leurs triangles centraux.'
  },
  {
    size:3,palette:'linen',
    objective:'Réunissez les neuf triangles de même couleur sur chacune des vingt faces.',
    description:'Trois segments par arête et neuf triangles par face. Tournez une, deux ou trois couches autour d’un sommet.',
    guide:'Une pointe seule entraîne un triangle par face. Avec deux couches, quatre triangles tournent sur chacune des cinq faces voisines du sommet. Avec trois couches, les cinq faces tournent en entier.'
  }
];

export const series=[
  polyhedralSeries('tetrahedral',Tetrahedron,'Tétraèdre','tetraedre',tetrahedra),
  {id:'cubic',models:cubes.map(model=>({
    ...model,slug:dimensions(model.size).replaceAll('×','x'),label:dimensions(model.size)
  }))},
  polyhedralSeries('octahedral',Octahedron,'Octaèdre','octaedre',octahedra),
  polyhedralSeries('dodecahedral',Dodecahedron,'Dodécaèdre','dodecaedre',dodecahedra),
  polyhedralSeries('icosahedral',Icosahedron,'Icosaèdre','icosaedre',icosahedra)
];

export const catalogs={
  platon:{name:'Solides de Platon',path:'../platon/',series},
  archimede:{name:'Solides d’Archimède',path:'../archimede/',series:[
    polyhedralSeries('cuboctahedral',Cuboctahedron,'Cuboctaèdre','cuboctaedre',[{
      size:1,palette:'honey',
      objective:'Reformez une couleur unie sur chacune des quatorze faces.',
      description:'Faites pivoter une moitié du cuboctaèdre autour du centre d’un carré ou d’un triangle.',
      guide:'La moitié du solide du côté de la face choisie pivote, tandis que la moitié opposée reste en place. Autour d’un carré (A à F), le mouvement est de 90°. Autour d’un triangle (G à N), il est de 120°. Les triangles et les arêtes restent entiers. Les carrés sont divisés par leurs deux diagonales.'
    },{
      size:2,palette:'sage',
      objective:'Reformez une couleur unie sur chacune des quatorze faces.',
      description:'Six carrés et huit triangles équilatéraux. Tournez une couche autour de la face de votre choix.',
      guide:'Chaque arête est divisée en deux. Les faces carrées (A à F) tournent de 90° et les faces triangulaires (G à N) de 120°. Chaque tour entraîne aussi les pièces voisines situées dans la même couche.'
    }])
  ]}
};
