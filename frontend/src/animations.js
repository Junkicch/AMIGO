/* global Lenis */
gsap.registerPlugin(MotionPathPlugin, ScrollTrigger)

function runLoadAnimations() {
  gsap.from('.navbar', {
    y: '-100%',
    duration: 0.8,
    ease: 'power2.out'
  })

  gsap.from('.nav-link', {
    y: 20,
    opacity: 0,
    duration: 0.5,
    stagger: 0.1,
    delay: 0.5,
    ease: 'power2.out'
  })

  gsap.from('.navbar-logo', {
    y: 20,
    opacity: 0,
    duration: 0.5,
    stagger: 0.1,
    delay: 0.5,
    ease: 'power2.out'
  })

  gsap.from('.slider', {
    y: 20,
    opacity: 0,
    duration: 0.8,
    stagger: 0.1,
    delay: 0.5,
    ease: 'power2.out'
  })

  gsap.to('.slider-controls', {
    opacity: 1,
    duration: 1,
    delay: 0.8,
    ease: 'power2.out'
  })
}

function setupSections() {
  gsap.utils.toArray('section').forEach(section => {
    gsap.fromTo(section,
      { opacity: 0, y: 60 },
      {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 80%',
          toggleActions: 'play none none reverse'
        }
      }
    )
  })
}

export function initAnimations() {
  const lenis = new window.Lenis();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      runLoadAnimations()
      setupSections()
    })
  })

  window.addEventListener('hashchange', () => {
    setTimeout(() => {
      ScrollTrigger.refresh()
      setupSections()
    }, 100)
  })
}
