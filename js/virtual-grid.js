
function createVirtualGrid({ container, getItems, renderItem, buffer = 2 }) {
  let cols = 1;          
  let cardHeight = 0;    
  let rowGap = 0;        
  let lastWidth = 0;    
  let lastKey = "";      
  let ticking = false;   
  let renderedStart = 0; 
  let renderedEnd = 0;  

  function measure(items) {
    container.style.paddingTop = "0px";
    container.style.paddingBottom = "0px";
    const count = Math.min(12, items.length);
    container.innerHTML = items.slice(0, count).map(renderItem).join("");
    renderedStart = 0;       
    renderedEnd = count;

    const first = container.firstElementChild;
    if (!first) return false;

    const style = getComputedStyle(container);
    cols = Math.max(1, style.gridTemplateColumns.split(" ").length);
    rowGap = parseFloat(style.rowGap) || 0;
    cardHeight = first.getBoundingClientRect().height;
    lastWidth = container.clientWidth;
    return cardHeight > 0;
  }

  function clear() {
    container.innerHTML = "";
    container.style.paddingTop = "0px";
    container.style.paddingBottom = "0px";
    lastKey = "";
    renderedStart = 0;
    renderedEnd = 0;
  }

  function paint(start, end, items) {
    const make = (from, to) => items.slice(from, to).map(renderItem).join("");
    const inDom = renderedEnd - renderedStart;
    const overlaps = inDom > 0 && start < renderedEnd && end > renderedStart;
    if (!overlaps || container.children.length !== inDom) {
      container.innerHTML = make(start, end);
    } else {
      for (let i = renderedStart; i < start; i++) container.firstElementChild.remove(); 
      for (let i = end; i < renderedEnd; i++) container.lastElementChild.remove();        
      if (start < renderedStart) container.insertAdjacentHTML("afterbegin", make(start, renderedStart));
      if (end > renderedEnd) container.insertAdjacentHTML("beforeend", make(renderedEnd, end));
    }
    renderedStart = start;
    renderedEnd = end;
  }

  function render(force) {
    const items = getItems();
    if (!items.length) { clear(); return; }
    if (!cardHeight && !measure(items)) return;

    const rowHeight = cardHeight + rowGap;                
    const totalRows = Math.ceil(items.length / cols);   
    const gridTop = container.getBoundingClientRect().top + window.scrollY;
    const scrolledInside = window.scrollY - gridTop;      
    const firstVisible = Math.floor(scrolledInside / rowHeight);
    const lastVisible = Math.floor((scrolledInside + window.innerHeight) / rowHeight);

    let firstRow = Math.max(0, firstVisible - buffer);
    let lastRow = Math.min(totalRows - 1, lastVisible + buffer);
    if (lastRow < firstRow) {                           
      firstRow = Math.min(firstRow, totalRows - 1);
      lastRow = firstRow;
    }

    const start = firstRow * cols;
    const end = Math.min(items.length, (lastRow + 1) * cols);

    const key = [start, end, cols, items.length].join("-");
    if (!force && key === lastKey) return;
    lastKey = key;

    container.style.paddingTop = firstRow * rowHeight + "px";
    container.style.paddingBottom = (totalRows - 1 - lastRow) * rowHeight + "px";

    paint(start, end, items);
  }

  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      render(false);
    });
  }

  function onResize() {
    if (container.clientWidth === lastWidth) return;
    cardHeight = 0; 
    lastKey = "";
    schedule();
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", onResize);

  return {
    refresh() { render(true); },  
    reset() { clear(); },     
    destroy() {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
    },
  };
}
export { createVirtualGrid };