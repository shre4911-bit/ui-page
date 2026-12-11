import { useEffect, useRef, useState } from 'react'
import './MiaApp.css'

const STORAGE_KEY = 'mia-shopping-links-v1'

function readLinks() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(stored)) throw new Error('Saved links are not a list')

    return stored.filter((link) => {
      if (!link || typeof link !== 'object' || !link.name || !link.url) return false
      try {
        const url = new URL(link.url)
        return url.protocol === 'https:' || url.protocol === 'http:'
      } catch {
        return false
      }
    }).map((link) => ({
      name: String(link.name),
      url: String(link.url),
      description: String(link.description || ''),
    }))
  } catch (error) {
    console.error('Could not load saved shopping links.', error)
    return []
  }
}

function useSavedLinks() {
  const [links, setLinks] = useState(readLinks)

  useEffect(() => {
    const syncLinks = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) setLinks(readLinks())
    }
    window.addEventListener('storage', syncLinks)
    return () => window.removeEventListener('storage', syncLinks)
  }, [])

  function saveLinks(nextLinks) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLinks))
      setLinks(nextLinks)
      return true
    } catch (error) {
      console.error('Could not save shopping links.', error)
      return false
    }
  }

  return [links, saveLinks]
}

function ShoppingBag() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h14l1 12H4L5 8Z" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </svg>
  )
}

function ArrowUpRight() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  )
}

function LinkCard({ link }) {
  return (
    <a className="link-card" href={link.url} target="_blank" rel="noopener noreferrer">
      <span className="link-icon"><ShoppingBag /></span>
      <span className="link-copy">
        <span className="link-title">{link.name}</span>
        <span className="link-description">{link.description || link.url}</span>
      </span>
      <span className="arrow"><ArrowUpRight /></span>
    </a>
  )
}

function ProfileHeader() {
  return (
    <header className="profile">
      <div className="avatar-wrap">
        <div className="avatar" role="img" aria-label="Mia">M</div>
        <span className="status-dot" aria-label="Available" />
      </div>
      <p className="eyebrow">Style, finds & good things</p>
      <h1 id="profile-name">Mia</h1>
      <p className="handle">@shopwithmia</p>
      <p className="bio">Sharing the fashion, beauty, and home finds I love—good style, thoughtful picks, and little things that make every day better. ✨</p>
      <nav className="socials" aria-label="Social profiles">
        <a className="social-link" href="https://instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><span aria-hidden="true">◎</span></a>
        <a className="social-link" href="https://pinterest.com/" target="_blank" rel="noopener noreferrer" aria-label="Pinterest"><span aria-hidden="true">P</span></a>
        <a className="social-link" href="https://linkedin.com/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><span aria-hidden="true">in</span></a>
        <a className="social-link" href="mailto:hello@example.com" aria-label="Email Mia"><span aria-hidden="true">@</span></a>
      </nav>
    </header>
  )
}

function MiaPage() {
  const [links, saveLinks] = useSavedLinks()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [toast, setToast] = useState('')
  const dialogRef = useRef(null)
  const toastTimer = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialogOpen && !dialog.open) dialog.showModal()
    if (!dialogOpen && dialog.open) dialog.close()
  }, [dialogOpen])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  function showToast(message) {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }

  async function sharePage() {
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: window.location.href })
      } catch (error) {
        if (error.name !== 'AbortError') showToast('Could not open the share menu.')
      }
      return
    }

    try {
      await navigator.clipboard.writeText(window.location.href)
      showToast('Page link copied to clipboard')
    } catch {
      showToast("Copy this page's address from your browser")
    }
  }

  function addLink(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name') || '').trim()
    const urlValue = String(formData.get('url') || '').trim()
    const description = String(formData.get('description') || '').trim()
    const urlInput = event.currentTarget.elements.namedItem('url')
    let url

    try {
      url = new URL(urlValue)
    } catch {
      urlInput.setCustomValidity('Enter a complete link starting with http:// or https://.')
      urlInput.reportValidity()
      return
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      urlInput.setCustomValidity('Use a link that starts with http:// or https://.')
      urlInput.reportValidity()
      return
    }

    urlInput.setCustomValidity('')
    if (!saveLinks([...links, { name, url: url.href, description }])) {
      showToast("Couldn't save links in this browser")
      return
    }

    event.currentTarget.reset()
    setDialogOpen(false)
    showToast('Shopping link added')
  }

  return (
    <main className="site-page">
      <div className="topline">
        <button className="share-button" type="button" onClick={sharePage}>
          <span aria-hidden="true">↗</span> Share page
        </button>
      </div>

      <section className="profile-card" aria-labelledby="profile-name">
        <ProfileHeader />
        <div className="divider" />
        <section aria-labelledby="links-heading">
          <div className="section-heading">
            <h2 id="links-heading">Shop my favorites</h2>
            <div className="section-actions">
              <button className="link-create-button" type="button" onClick={() => setDialogOpen(true)}>+ Add a link</button>
              <a className="manage-link" href="manage.html">Manage ↗</a>
            </div>
          </div>
          <div className="links">
            <LinkCard link={{ name: 'Outfit links', description: 'Shop my everyday outfit picks', url: 'https://www.shopltk.com/' }} />
            {links.map((link, index) => <LinkCard key={`${link.url}-${index}`} link={link} />)}
          </div>
        </section>
        <aside className="note">
          <span aria-hidden="true">♡</span>
          <span>Thanks for stopping by. Hope you find something you love.</span>
        </aside>
      </section>
      <footer>Made with a little sunshine ☀️</footer>

      <dialog
        className="link-dialog"
        ref={dialogRef}
        aria-labelledby="dialog-heading"
        onClose={() => setDialogOpen(false)}
      >
        <h2 className="dialog-heading" id="dialog-heading">Add a shopping link</h2>
        <p className="dialog-hint">Name your link and add its destination. You can manage all your links on the next page.</p>
        <form className="link-form" onSubmit={addLink}>
          <label htmlFor="link-name">Name
            <input id="link-name" name="name" maxLength="60" required placeholder="e.g. Summer outfit favorites" />
          </label>
          <label htmlFor="link-url">Destination URL
            <input id="link-url" name="url" type="url" required onChange={(event) => event.currentTarget.setCustomValidity('')} placeholder="https://example.com" />
          </label>
          <label htmlFor="link-description">Short description <span>(optional)</span>
            <input id="link-description" name="description" maxLength="90" placeholder="What will people find?" />
          </label>
          <div className="dialog-actions">
            <button type="button" onClick={() => setDialogOpen(false)}>Cancel</button>
            <button type="submit">Save link</button>
          </div>
        </form>
      </dialog>
      <div className={`toast${toast ? ' visible' : ''}`} role="status" aria-live="polite">{toast}</div>
    </main>
  )
}

function LinkManager() {
  const [links, saveLinks] = useSavedLinks()
  const [name, setName] = useState('')
  const [urlValue, setUrlValue] = useState('')
  const [description, setDescription] = useState('')
  const [editingIndex, setEditingIndex] = useState(null)
  const [status, setStatus] = useState('')

  function resetForm() {
    setName('')
    setUrlValue('')
    setDescription('')
    setEditingIndex(null)
  }

  function saveLink(event) {
    event.preventDefault()
    let url
    try {
      url = new URL(urlValue.trim())
    } catch {
      setStatus('Enter a complete link starting with http:// or https://.')
      return
    }

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      setStatus('Use a link that starts with http:// or https://.')
      return
    }

    const nextLinks = links.slice()
    const link = { name: name.trim(), url: url.href, description: description.trim() }
    const isEditing = editingIndex !== null
    if (isEditing) nextLinks[editingIndex] = link
    else nextLinks.push(link)

    if (!saveLinks(nextLinks)) {
      setStatus("Couldn't save links in this browser.")
      return
    }
    resetForm()
    setStatus(isEditing ? 'Link updated.' : 'Link added.')
  }

  function editLink(index) {
    const link = links[index]
    setName(link.name)
    setUrlValue(link.url)
    setDescription(link.description)
    setEditingIndex(index)
    setStatus('')
    document.querySelector('#manage-link-name')?.focus()
  }

  function removeLink(index) {
    if (saveLinks(links.filter((_, linkIndex) => linkIndex !== index))) {
      if (editingIndex === index) resetForm()
      else if (editingIndex !== null && editingIndex > index) setEditingIndex(editingIndex - 1)
      setStatus('Link removed.')
    } else {
      setStatus("Couldn't save changes in this browser.")
    }
  }

  return (
    <main className="manager-page">
      <a className="back-link" href="index.html">← Back to Mia's page</a>
      <section className="manager-panel" aria-labelledby="manager-title">
        <h1 id="manager-title">Manage shopping links</h1>
        <p className="manager-intro">Add as many links as you like. Give each one a name, and it will appear on Mia's page.</p>
        <section aria-labelledby="form-title">
          <h2 id="form-title">{editingIndex === null ? 'Add a link' : 'Edit link'}</h2>
          <form className="manager-form" onSubmit={saveLink}>
            <label htmlFor="manage-link-name">Name
              <input id="manage-link-name" value={name} onChange={(event) => setName(event.target.value)} maxLength="60" required placeholder="e.g. Summer outfit favorites" />
            </label>
            <label htmlFor="manage-link-url">Destination URL
              <input id="manage-link-url" value={urlValue} onChange={(event) => setUrlValue(event.target.value)} type="url" required placeholder="https://example.com" />
            </label>
            <label htmlFor="manage-link-description">Short description <span>(optional)</span>
              <input id="manage-link-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength="90" placeholder="What will people find?" />
            </label>
            <div className="manager-form-actions">
              <button className="primary-button" type="submit">{editingIndex === null ? 'Add link' : 'Save changes'}</button>
              {editingIndex !== null && <button type="button" onClick={resetForm}>Cancel edit</button>}
            </div>
          </form>
        </section>
        <div className="divider" />
        <section aria-labelledby="saved-heading">
          <h2 id="saved-heading">Your links</h2>
          <div className="manager-link-list">
            {links.length === 0
              ? <p className="empty-state">No custom links yet. Add one above to get started.</p>
              : links.map((link, index) => (
                <article className="manager-link-item" key={`${link.url}-${index}`}>
                  <span className="manager-link-copy">
                    <span className="manager-link-name">{link.name}</span>
                    <span className="manager-link-description">{link.description || link.url}</span>
                  </span>
                  <div className="manager-item-actions">
                    <button type="button" onClick={() => editLink(index)}>Edit</button>
                    <button type="button" aria-label={`Remove ${link.name}`} onClick={() => removeLink(index)}>Remove</button>
                  </div>
                </article>
              ))}
          </div>
        </section>
        <p className="manager-notice">Links are saved in this browser and appear here when you return on this device.</p>
        <p className="manager-status" role="status" aria-live="polite">{status}</p>
      </section>
    </main>
  )
}

const Page = document.body.dataset.page === 'manage' ? LinkManager : MiaPage

export default Page
