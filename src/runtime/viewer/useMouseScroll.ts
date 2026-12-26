import { watch, type Ref } from 'vue'

// Both strips can be remounted, and the series list becomes horizontal on small screens.
export function useMouseScroll(target: Ref<HTMLElement | undefined>) {
  watch(target, (el, _, cleanup) => {
    if (!el) return
    const events = new AbortController()
    const { signal } = events
    let drag: { id: number, x: number, y: number, left: number, top: number } | undefined
    let moved = false
    let frame = 0
    let speed = 0

    function stopEdge() {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const advance = () => {
      const before = el.scrollLeft
      el.scrollLeft += speed
      frame = el.scrollLeft === before ? 0 : requestAnimationFrame(advance)
    }

    el.addEventListener('pointerdown', (event) => {
      stopEdge()
      moved = false
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop }
    }, { signal })

    el.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return
      const horizontal = el.scrollWidth > el.clientWidth
      if (drag && drag.id === event.pointerId) {
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        if (!moved && Math.abs(horizontal ? dx : dy) < 5) return
        if (!moved) {
          el.setPointerCapture?.(event.pointerId)
          el.classList.add('dragging')
          moved = true
        }
        if (horizontal) el.scrollLeft = drag.left - dx
        else el.scrollTop = drag.top - dy
        return
      }
      if (!horizontal || event.buttons || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return stopEdge()
      const bounds = el.getBoundingClientRect()
      const x = event.clientX - bounds.left
      const edge = Math.min(42, bounds.width / 6)
      const distance = Math.min(x, bounds.width - x)
      if (distance >= edge) return stopEdge()
      speed = (x < edge ? -1 : 1) * Math.ceil(9 * (1 - distance / edge))
      if (!frame) frame = requestAnimationFrame(advance)
    }, { signal })

    function finish() {
      drag = undefined
      el?.classList.remove('dragging')
      stopEdge()
    }
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
      el.addEventListener(name, finish, { signal })
    }
    el.addEventListener('click', (event) => {
      if (moved && event.detail > 0) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
      moved = false
    }, { capture: true, signal })

    el.addEventListener('wheel', (event) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) || el.scrollWidth <= el.clientWidth) return
      stopEdge()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientWidth : 1
      const before = el.scrollLeft
      el.scrollLeft += event.deltaY * unit * (getComputedStyle(el).direction === 'rtl' ? -1 : 1)
      if (before !== el.scrollLeft) event.preventDefault()
    }, { passive: false, signal })

    cleanup(() => {
      events.abort()
      finish()
    })
  }, { flush: 'post' })
}
