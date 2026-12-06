import gsap from 'gsap';

export const animateSidebar = (element, isCollapsed) => {
  if (!element) return;
  gsap.to(element, {
    width: isCollapsed ? 76 : 240,
    duration: 0.28,
    ease: 'power2.inOut'
  });
};

export const animateCountUp = (element, targetValue, duration = 1.2) => {
  if (!element) return;
  const obj = { val: 0 };
  gsap.to(obj, {
    val: targetValue,
    duration,
    ease: 'power3.out',
    onUpdate: () => {
      if (Number.isInteger(targetValue)) {
        element.innerText = Math.round(obj.val).toLocaleString('en-IN');
      } else {
        element.innerText = obj.val.toFixed(1);
      }
    }
  });
};

export const animateStaggerRows = (containerRef) => {
  if (!containerRef?.current) return;
  const rows = containerRef.current.querySelectorAll('.stagger-item');
  if (rows.length > 0) {
    gsap.fromTo(
      rows,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out' }
    );
  }
};

export const shakeElement = (element) => {
  if (!element) return;
  gsap.fromTo(
    element,
    { x: -8 },
    { x: 8, duration: 0.08, repeat: 4, yoyo: true, ease: 'power1.inOut', onComplete: () => {
      gsap.to(element, { x: 0, duration: 0.05 });
    }}
  );
};

export const animateModalEnter = (modalContent) => {
  if (!modalContent) return;
  gsap.fromTo(
    modalContent,
    { opacity: 0, scale: 0.94, y: 10 },
    { opacity: 1, scale: 1, y: 0, duration: 0.25, ease: 'power2.out' }
  );
};
