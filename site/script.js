const status = document.querySelector('#status')
document.addEventListener('click', async e => {
  const button = e.target.closest('[data-copy]')
  if (!button || button.dataset.label) return
  button.dataset.label = button.textContent
  try {
    await navigator.clipboard.writeText(button.dataset.copy)
    button.textContent = 'Copied'
  } catch {
    button.textContent = 'Copy failed'
  }
  status.textContent = button.textContent
  setTimeout(() => {
    button.textContent = button.dataset.label
    delete button.dataset.label
  }, 1500)
})

// Home: pointing at a name shows its scene and tagline.
const scene = document.querySelector('#scene')
if (scene) {
  const tagline = document.querySelector('#tagline')
  let current = document.querySelector('nav a').dataset.name
  const show = async e => {
    const link = e.target.closest?.('nav a')
    if (!link || link.dataset.name === current) return
    current = link.dataset.name
    tagline.textContent = link.dataset.tagline
    const img = new Image()
    img.alt = ''
    img.src = `art/${link.dataset.name}.svg`
    await img.decode().catch(() => {})
    if (link.dataset.name !== current) return
    scene.append(img)
    const old = [...scene.children].slice(0, -1)
    setTimeout(() => old.forEach(o => o.remove()), 700)
  }
  document.addEventListener('pointerover', show)
  document.addEventListener('focusin', show)
}
