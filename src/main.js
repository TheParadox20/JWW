import './style.css'
import { inject } from '@vercel/analytics'

inject({ mode: import.meta.env.DEV ? 'development' : 'production' })

const menuToggle = document.querySelector('.menu-toggle')
const navigation = document.querySelector('.site-nav')

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true'
  menuToggle.setAttribute('aria-expanded', String(!isOpen))
  navigation.classList.toggle('is-open', !isOpen)
})

document.querySelectorAll('.site-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false')
    navigation.classList.remove('is-open')
  })
})

document.querySelector('#year').textContent = new Date().getFullYear()

document.querySelectorAll('.brief-comments').forEach((button) => {
  const discussion = document.getElementById(button.getAttribute('aria-controls'))
  const count = discussion.querySelectorAll('.comment').length
  button.querySelector('.brief-comment-count').textContent = count ? String(count) : ''
  discussion.querySelector('.discussion-header h4 span').textContent = `(${count})`

  button.addEventListener('click', () => {
    discussion.hidden = !discussion.hidden
    button.setAttribute('aria-expanded', String(!discussion.hidden))
  })
})

document.querySelectorAll('.collection-search').forEach((form) => {
  const input = form.elements.q
  const clear = form.querySelector('[type="reset"]')
  const count = form.querySelector('[role="status"]')
  const item = form.dataset.item
  const entries = Array.from(form.closest('section').querySelectorAll('article'), (card) => {
    const description = card.querySelector('.brief-description') ?? card
    const fields = description.querySelectorAll('h3, p, .journal-kicker, .feature-meta')
    const text = Array.from(fields, (field) => field.innerText).join(' ').toLowerCase()
    return { card, text }
  })

  function filterEntries() {
    const words = input.value.toLowerCase().trim().split(/\s+/)
    let matches = 0
    for (const { card, text } of entries) {
      const visible = words.every((word) => text.includes(word))
      if (!visible && !card.hidden) card.querySelector('video')?.pause()
      card.hidden = !visible
      if (visible) matches++
    }
    count.textContent = matches ? `${matches} ${item}${matches === 1 ? '' : 's'}` : `No ${item}s found`
    clear.hidden = !input.value
  }

  form.hidden = false
  input.addEventListener('input', filterEntries)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    filterEntries()
  })
  form.addEventListener('reset', (event) => {
    event.preventDefault()
    input.value = ''
    filterEntries()
    input.focus()
  })
  filterEntries()
})

document.querySelectorAll('.video-carousel').forEach((carousel) => {
  const track = carousel.querySelector('.video-carousel-track')
  const slides = Array.from(track.children)
  const previous = carousel.querySelector('.video-carousel-prev')
  const next = carousel.querySelector('.video-carousel-next')
  const count = carousel.querySelector('.video-carousel-count')
  let activeIndex = 0

  const getLayout = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const slideWidth = slides[0].getBoundingClientRect().width
    const step = slideWidth + gap
    const visible = Math.max(1, Math.min(slides.length, Math.round((track.clientWidth + gap) / step)))
    return { step, visible, lastIndex: slides.length - visible }
  }

  const updateCarousel = () => {
    const { step, visible, lastIndex } = getLayout()
    const index = Math.max(0, Math.min(lastIndex, Math.round(track.scrollLeft / step)))
    if (index !== activeIndex) {
      slides[activeIndex].querySelector('video')?.pause()
      activeIndex = index
    }
    previous.disabled = index === 0
    next.disabled = index === lastIndex
    const first = String(index + 1).padStart(2, '0')
    const last = String(index + visible).padStart(2, '0')
    count.textContent = `${visible > 1 ? `${first}–${last}` : first} / ${String(slides.length).padStart(2, '0')}`
  }

  const goToSlide = (index) => {
    const { step, lastIndex } = getLayout()
    track.scrollTo({
      left: Math.max(0, Math.min(lastIndex, index)) * step,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }
  previous.addEventListener('click', () => goToSlide(activeIndex - 1))
  next.addEventListener('click', () => goToSlide(activeIndex + 1))
  track.addEventListener('scroll', updateCarousel, { passive: true })
  window.addEventListener('resize', updateCarousel)
  carousel.classList.add('is-enhanced')
  updateCarousel()
})

const journeyCarousel = document.querySelector('.journey-carousel')
if (journeyCarousel) {
  const track = journeyCarousel.querySelector('.journey-gallery')
  const slides = Array.from(track.children)
  const previous = journeyCarousel.querySelector('.journey-prev')
  const next = journeyCarousel.querySelector('.journey-next')
  const toggle = journeyCarousel.querySelector('.journey-toggle')
  const count = journeyCarousel.querySelector('.journey-count')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !reducedMotion.matches
  let hovering = false
  let focused = false
  let visible = !('IntersectionObserver' in window)

  const getLayout = () => {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const step = slides[0].getBoundingClientRect().width + gap
    const shown = Math.max(1, Math.min(slides.length, Math.floor((track.clientWidth + gap + 1) / step)))
    const lastIndex = slides.length - shown
    const index = Math.max(0, Math.min(lastIndex, Math.round(track.scrollLeft / step)))
    return { step, shown, lastIndex, index }
  }
  const updateCount = () => {
    const { shown, index } = getLayout()
    const first = String(index + 1).padStart(2, '0')
    const last = String(index + shown).padStart(2, '0')
    count.textContent = `${shown > 1 ? `${first}–${last}` : first} / ${String(slides.length).padStart(2, '0')}`
  }
  const updateToggle = () => {
    toggle.hidden = reducedMotion.matches
    toggle.textContent = playing ? 'Pause' : 'Play'
    toggle.setAttribute('aria-label', `${playing ? 'Pause' : 'Start'} automatic photo rotation`)
  }
  const goTo = (index) => {
    const { step, lastIndex } = getLayout()
    track.scrollTo({ left: Math.max(0, Math.min(lastIndex, index)) * step, behavior: reducedMotion.matches ? 'auto' : 'smooth' })
  }
  const stopRotation = () => {
    playing = false
    updateToggle()
  }
  previous.addEventListener('click', () => {
    const { index, lastIndex } = getLayout()
    stopRotation()
    goTo(index === 0 ? lastIndex : index - 1)
  })
  next.addEventListener('click', () => {
    const { index, lastIndex } = getLayout()
    stopRotation()
    goTo(index >= lastIndex ? 0 : index + 1)
  })
  toggle.addEventListener('click', () => {
    playing = !playing
    updateToggle()
  })
  track.addEventListener('pointerdown', stopRotation)
  track.addEventListener('wheel', stopRotation, { passive: true })
  track.addEventListener('keydown', stopRotation)
  track.addEventListener('scroll', updateCount, { passive: true })
  journeyCarousel.addEventListener('mouseenter', () => { hovering = true })
  journeyCarousel.addEventListener('mouseleave', () => { hovering = false })
  journeyCarousel.addEventListener('focusin', () => { focused = true })
  journeyCarousel.addEventListener('focusout', (event) => { focused = journeyCarousel.contains(event.relatedTarget) })
  window.addEventListener('resize', updateCount)
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) playing = false
    updateToggle()
  })
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0.25 }).observe(journeyCarousel)
  }
  window.setInterval(() => {
    if (!playing || hovering || focused || !visible || document.hidden || reducedMotion.matches) return
    const { index, lastIndex } = getLayout()
    goTo(index >= lastIndex ? 0 : index + 1)
  }, 6000)
  journeyCarousel.classList.add('is-enhanced')
  updateToggle()
  updateCount()
}

if (document.querySelector('.hero')) {
  import('./animations.js').then(({ initAnimations }) => initAnimations()).catch(() => {
    // The page remains usable if the optional animation module cannot load.
  })
}
