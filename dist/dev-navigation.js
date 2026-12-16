// Old static servers could leave fresh HTML in the browser cache for days.
// Use a distinct URL for Vite navigation so its revalidation headers take over.
if(import.meta.hot){
  document.addEventListener('DOMContentLoaded',()=>{
    for(const link of document.querySelectorAll('a[href]')){
      if(link.origin===location.origin && link.pathname.endsWith('/') && !link.search && !link.hash){
        link.search='?dev=vite';
      }
    }
  });
}
