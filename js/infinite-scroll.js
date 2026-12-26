function createInfiniteScroll({ 
  sentinel,
  onReach,
  rootMargin = "2000px"
})
 {
  if (!("IntersectionObserver" in window)) {
    return { supported: false, recheck() {}, disconnect() {} };
  }
//IntersectionObserver work in browser and margin was 2000px to load soon as posible
  const observer = new IntersectionObserver(
    (entries) => {
    
      const last = entries[entries.length - 1];
      if (last.isIntersecting) onReach();
    },
    {
      root: null,   
      rootMargin,         
    }
  );

  observer.observe(sentinel); 

  return {
    supported: true,

    recheck() {
      observer.unobserve(sentinel);
      observer.observe(sentinel);
    },
    disconnect() {
      observer.disconnect();
    },
  };
}
export { createInfiniteScroll };