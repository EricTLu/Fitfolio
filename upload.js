(() => {
  // Match the backdrop at the corners. Only whiten connected areas so
  // details inside the garment survive even when they match the backdrop.
  function clean(canvas) {
    const { width: w, height: h } = canvas
    const ctx = canvas.getContext('2d')
    const pixels = ctx.getImageData(0, 0, w, h)
    const data = pixels.data
    const bg = [0, 1, 2].map(channel => {
      const samples = [0, w - 1, w * (h - 1), w * h - 1]
        .map(i => data[4 * i + channel]).sort((a, b) => a - b)
      return (samples[1] + samples[2]) / 2
    })
    const seen = new Uint8Array(w * h)
    const queue = new Uint32Array(w * h)
    let count = 0
    function visit(i) {
      if (seen[i]) return
      seen[i] = 1
      const p = i * 4
      const diff = Math.max(Math.abs(data[p] - bg[0]),
        Math.abs(data[p + 1] - bg[1]), Math.abs(data[p + 2] - bg[2]))
      if (diff > 46) return
      queue[count++] = i
      const blend = Math.min(1, (46 - diff) / 15)
      for (let c = p; c < p + 3; c++) data[c] += (255 - data[c]) * blend
    }
    for (let x = 0; x < w; x++) {
      visit(x)
      visit(w * (h - 1) + x)
    }
    for (let y = 0; y < h; y++) {
      visit(y * w)
      visit(y * w + w - 1)
    }
    for (let j = 0; j < count; j++) {
      const i = queue[j]
      if (i >= w) visit(i - w)
      if (i < w * (h - 1)) visit(i + w)
      if (i % w) visit(i - 1)
      if (i % w !== w - 1) visit(i + 1)
    }
    ctx.putImageData(pixels, 0, 0)
  }

  async function photoVersions(file) {
    if (!file.size || file.size > 25000000) throw new Error('size')
    imagePixels(new Uint8Array(await file.arrayBuffer()))
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      if (image.naturalWidth*image.naturalHeight > 60000000) throw new Error('size')
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 960 / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const original = canvas.toDataURL('image/jpeg', .88)
      clean(canvas)
      return [original, canvas.toDataURL('image/jpeg', .88)]
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  window.addPiece = async () => new Promise(resolve => {
    const dialog = document.createElement('dialog')
    dialog.id = 'piece-upload'
    dialog.setAttribute('aria-labelledby', 'piece-title')
    dialog.innerHTML = `
      <form>
        <header><h2 id="piece-title">Add a piece</h2>
          <button type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </header>
        <label class="piece-photo">
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose photo">
          <img alt="Clothing preview" hidden>
          <span>
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M9 4h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3z"/><circle cx="12" cy="13" r="4"/></svg>
            Choose a photo
          </span>
        </label>
        <small role="status">JPEG, PNG or WebP · Up to 25 MB and 60 megapixels.</small>
        <label class="piece-clean" hidden>Clean background<input type="checkbox"></label>
        <label>Name<input type="text" placeholder="e.g. Navy ribbed crewneck" maxlength="60" required></label>
        <label>Category<select><option>Shirts</option><option>Midlayers</option><option>Jackets</option><option>Bottoms</option><option>Shoes</option><option>Accessories</option></select></label>
        <button type="submit" disabled>Add to wardrobe</button>
      </form>`
    const form = dialog.querySelector('form')
    const [close, file, cleanup, title, category, save] = form.elements
    const preview = form.querySelector('img')
    const status = form.querySelector('small')
    const caption = form.querySelector('span')
    let photos, result = null
    function showPhoto() {
      preview.src = photos[Number(cleanup.checked)]
    }
    cleanup.onchange = showPhoto
    file.onchange = async () => {
      const selected = file.files[0]
      if (!selected) return
      file.value = ''
      file.disabled = save.disabled = true
      cleanup.parentElement.hidden = preview.hidden = true
      caption.textContent = 'Preparing photo…'
      status.textContent = ''
      photos = null
      try {
        photos = await photoVersions(selected)
        cleanup.checked = false
        showPhoto()
        cleanup.parentElement.hidden = preview.hidden = false
        caption.textContent = 'Change photo'
      } catch {
        status.textContent = 'Choose a valid JPEG, PNG or WebP up to 25 MB and 60 megapixels.'
        caption.textContent = 'Choose another photo'
      } finally {
        file.disabled = false
        save.disabled = !photos
      }
    }
    close.onclick = () => dialog.close()
    title.oninput = () => title.setCustomValidity('')
    form.onsubmit = event => {
      event.preventDefault()
      if (!photos) return
      if (!title.value.trim()) {
        title.setCustomValidity('Enter a name for this piece.')
        title.reportValidity()
        return
      }
      result = {
        id: 'piece-' + Date.now() + '-' + Math.random().toString(36).slice(2),
        name: title.value.trim(), category: category.value, src: preview.src
      }
      dialog.close()
    }
    dialog.onclose = () => {
      dialog.remove()
      resolve(result)
    }
    document.body.append(dialog)
    dialog.showModal()
  })
})()
