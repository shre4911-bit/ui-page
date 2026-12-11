import { useEffect, useRef, useState } from 'react'
import './MiaApp.css'

const PAGES_STORAGE_KEY = 'mia-shopping-pages-v1'
const LEGACY_LINKS_KEY = 'mia-shopping-links-v1'
const OUTFIT_PAGE = {
  id: 'outfit-links',
  name: 'Outfit links',
  description: 'Clothes and outfit picks',
  links: [],
}

function isValidLink(link) {
  if (!link || typeof link !== 'object' || !link.name || !link.url) return false
  try {
    const url = new URL(link.url)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function readLegacyLinks() {
  try {
    const stored = JSON.parse(localStorage.getItem(LEGACY_LINKS_KEY) || '[]')
    return Array.isArray(stored)
      ? stored.filter(isValidLink).map((link) => ({
        name: String(link.name),
        url: String(link.url),
        description: String(link.description || ''),
      }))
      : []
  } catch (error) {
    console.error('Could not migrate saved shopping links.', error)
    return []
  }
}

function readPages() {
  try {
    const raw = localStorage.getItem(PAGES_STORAGE_KEY)
    if (raw === null) return [{ ...OUTFIT_PAGE, links: readLegacyLinks() }]

    const stored = JSON.parse(raw)
    if (!Array.isArray(stored)) throw new Error('Saved pages are not a list')
    const pages = stored.filter((page) => page && page.id && page.name).map((page) => ({
      id: String(page.id),
      name: String(page.name),
      description: String(page.description || ''),
      links: Array.isArray(page.links)
        ? page.links.filter(isValidLink).map((link) => ({
          name: String(link.name),
          url: String(link.url),
          description: String(link.description || ''),
        }))
        : [],
    }))
    return pages.length ? pages : [{ ...OUTFIT_PAGE }]
  } catch (error) {
    console.error('Could not load Mia’s shopping pages.', error)
    return [{ ...OUTFIT_PAGE }]
  }
}

function usePages() {
  const [pages, setPages] = useState(readPages)

  useEffect(() => {
    const syncPages = (event) => {
      if (event.key === PAGES_STORAGE_KEY || event.key === LEGACY_LINKS_KEY || event.key === null) {
        setPages(readPages())
      }
    }
    window.addEventListener('storage', syncPages)
    return () => window.removeEventListener('storage', syncPages)
  }, [])

  function savePages(nextPages) {
    try {
      localStorage.setItem(PAGES_STORAGE_KEY, JSON.stringify(nextPages))
      setPages(nextPages)
      return true
    } catch (error) {
      console.error('Could not save Mia’s shopping pages.', error)
      return false
    }
  }

  return [pages, savePages]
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

function CategoryCard({ page }) {
  return (
    <a className="category-card" href={`?page=${encodeURIComponent(page.id)}`}>
      <span className="category-icon"><ShoppingBag /></span>
      <span className="category-copy">
        <span className="category-title">{page.name}</span>
        <span className="category-description">{page.description || 'A collection of Mia’s favorite finds'}</span>
        <span className="category-count">{page.links.length} {page.links.length === 1 ? 'link' : 'links'}</span>
      </span>
      <span className="arrow"><ArrowUpRight /></span>
    </a>
  )
}

function MiaLanding({ pages }) {
  return (
    <main className="site-page">
      <div className="topline">
        <span className="small-brand">MIA’S PICKS</span>
        <a className="manage-link" href="manage.html">Create a page +</a>
      </div>
      <section className="profile-card" aria-labelledby="profile-name">
        <ProfileHeader />
        <div className="divider" />
        <section aria-labelledby="pages-heading">
          <div className="section-heading">
            <h2 id="pages-heading">Shop by collection</h2>
            <span>Pick a page to explore</span>
          </div>
          <div className="category-list">
            {pages.map((page) => <CategoryCard key={page.id} page={page} />)}
          </div>
        </section>
        <aside className="note">
          <span aria-hidden="true">♡</span>
          <span>Thanks for stopping by. Hope you find something you love.</span>
        </aside>
      </section>
      <footer>Made with a little sunshine ☀️</footer>
    </main>
  )
}

function PageManager({ pages, savePages }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [status, setStatus] = useState('')

  function resetForm() {
    setName('')
    setDescription('')
    setEditingId(null)
  }

  function submitPage(event) {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) return

    if (editingId) {
      const nextPages = pages.map((page) => page.id === editingId
        ? { ...page, name: cleanName, description: description.trim() }
        : page)
      if (savePages(nextPages)) {
        resetForm()
        setStatus('Page updated.')
      } else {
        setStatus('Could not save changes in this browser.')
      }
      return
    }

    const baseId = cleanName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'collection'
    let id = baseId
    let suffix = 2
    while (pages.some((page) => page.id === id)) {
      id = `${baseId}-${suffix}`
      suffix += 1
    }
    const newPage = { id, name: cleanName, description: description.trim(), links: [] }

    if (savePages([...pages, newPage])) {
      window.location.href = `index.html?page=${encodeURIComponent(id)}`
    } else {
      setStatus('Could not save the new page in this browser.')
    }
  }

  function editPage(page) {
    setName(page.name)
    setDescription(page.description)
    setEditingId(page.id)
    setStatus('')
    document.querySelector('#page-name')?.focus()
  }

  function removePage(page) {
    if (pages.length === 1) {
      setStatus('Keep at least one collection page.')
      return
    }
    if (savePages(pages.filter((item) => item.id !== page.id))) {
      if (editingId === page.id) resetForm()
      setStatus(`${page.name} page removed.`)
    } else {
      setStatus('Could not remove the page in this browser.')
    }
  }

  return (
    <main className="manager-page">
      <a className="back-link" href="index.html">← Back to Mia’s pages</a>
      <section className="manager-panel" aria-labelledby="manager-title">
        <p className="eyebrow">YOUR COLLECTIONS</p>
        <h1 id="manager-title">Create a page</h1>
        <p className="manager-intro">Make a page for each kind of find—like Clothes, Toys, or Home. Add product links inside each page.</p>
        <form className="manager-form" onSubmit={submitPage}>
          <label htmlFor="page-name">Page name
            <input id="page-name" value={name} onChange={(event) => setName(event.target.value)} maxLength="50" required placeholder="e.g. Toys" />
          </label>
          <label htmlFor="page-description">Short description <span>(optional)</span>
            <input id="page-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength="90" placeholder="What kind of links are in this page?" />
          </label>
          <div className="manager-form-actions">
            <button className="primary-button" type="submit">{editingId ? 'Save page' : 'Create page'}</button>
            {editingId && <button type="button" onClick={resetForm}>Cancel edit</button>}
          </div>
        </form>
        <div className="divider" />
        <section aria-labelledby="saved-heading">
          <h2 id="saved-heading">Your pages</h2>
          <div className="manager-link-list">
            {pages.map((page) => (
              <article className="manager-link-item" key={page.id}>
                <span className="manager-link-copy">
                  <span className="manager-link-name">{page.name}</span>
                  <span className="manager-link-description">{page.links.length} {page.links.length === 1 ? 'link' : 'links'} · {page.description || 'No description'}</span>
                </span>
                <div className="manager-item-actions">
                  <a className="text-button" href={`index.html?page=${encodeURIComponent(page.id)}`}>Open</a>
                  <button type="button" onClick={() => editPage(page)}>Rename</button>
                  <button type="button" aria-label={`Remove ${page.name} page`} onClick={() => removePage(page)}>Remove</button>
                </div>
              </article>
            ))}
          </div>
        </section>
        <p className="manager-notice">Your pages and links are saved in this browser on this device.</p>
        <p className="manager-status" role="status" aria-live="polite">{status}</p>
      </section>
    </main>
  )
}

function CategoryPage({ page, pages, savePages }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [formValues, setFormValues] = useState({ name: '', url: '', description: '' })
  const [status, setStatus] = useState('')
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialogOpen && !dialog.open) dialog.showModal()
    if (!dialogOpen && dialog.open) dialog.close()
  }, [dialogOpen])

  function startLinkForm(index = null) {
    setEditingIndex(index)
    setFormValues(index === null
      ? { name: '', url: '', description: '' }
      : { ...page.links[index] })
    setDialogOpen(true)
  }

  function submitLink(event) {
    event.preventDefault()
    let url
    try {
      url = new URL(formValues.url.trim())
    } catch {
      setStatus('Enter a complete link starting with http:// or https://.')
      return
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      setStatus('Use a link that starts with http:// or https://.')
      return
    }

    const nextLinks = page.links.slice()
    const nextLink = { ...formValues, name: formValues.name.trim(), url: url.href, description: formValues.description.trim() }
    const isEditing = editingIndex !== null
    if (isEditing) nextLinks[editingIndex] = nextLink
    else nextLinks.push(nextLink)
    const nextPages = pages.map((item) => item.id === page.id ? { ...item, links: nextLinks } : item)

    if (savePages(nextPages)) {
      setDialogOpen(false)
      setEditingIndex(null)
      setFormValues({ name: '', url: '', description: '' })
      setStatus(isEditing ? 'Link updated.' : 'Link added.')
    } else {
      setStatus('Could not save this link in your browser.')
    }
  }

  function removeLink(index) {
    const nextLinks = page.links.filter((_, linkIndex) => linkIndex !== index)
    const nextPages = pages.map((item) => item.id === page.id ? { ...item, links: nextLinks } : item)
    if (savePages(nextPages)) setStatus('Link removed.')
    else setStatus('Could not remove this link in your browser.')
  }

  return (
    <main className="category-page">
      <div className="category-topline">
        <a className="back-link" href="index.html">← All pages</a>
        <a className="manage-link" href="manage.html">Create a page +</a>
      </div>
      <section className="category-detail-card" aria-labelledby="category-title">
        <p className="eyebrow">MIA’S COLLECTION</p>
        <h1 id="category-title">{page.name}</h1>
        <p className="category-intro">{page.description || 'Mia’s favorite finds, all in one place.'}</p>
        <div className="category-toolbar">
          <h2>Links in this page <span>({page.links.length})</span></h2>
          <button className="link-create-button" type="button" onClick={() => startLinkForm()}>+ Add a link</button>
        </div>
        <div className="category-links">
          {page.links.length === 0
            ? <div className="empty-state">
              <p>No links here yet.</p>
              <button type="button" onClick={() => startLinkForm()}>Add the first link</button>
            </div>
            : page.links.map((link, index) => (
              <div className="category-link-row" key={`${link.url}-${index}`}>
                <a className="link-card" href={link.url} target="_blank" rel="noopener noreferrer">
                  <span className="link-icon"><ShoppingBag /></span>
                  <span className="link-copy">
                    <span className="link-title">{link.name}</span>
                    <span className="link-description">{link.description || link.url}</span>
                  </span>
                  <span className="arrow"><ArrowUpRight /></span>
                </a>
                <div className="manager-item-actions">
                  <button type="button" onClick={() => startLinkForm(index)}>Edit</button>
                  <button type="button" aria-label={`Remove ${link.name}`} onClick={() => removeLink(index)}>Remove</button>
                </div>
              </div>
            ))}
        </div>
        <p className="manager-notice">Links are saved in this browser on this device.</p>
        <p className="manager-status" role="status" aria-live="polite">{status}</p>
      </section>

      <dialog className="link-dialog" ref={dialogRef} aria-labelledby="link-dialog-title" onClose={() => setDialogOpen(false)}>
        <h2 className="dialog-heading" id="link-dialog-title">{editingIndex === null ? 'Add a link' : 'Edit link'}</h2>
        <p className="dialog-hint">Add a product or shop link to your {page.name} page.</p>
        <form className="link-form" onSubmit={submitLink}>
          <label htmlFor="link-name">Link name
            <input id="link-name" value={formValues.name} onChange={(event) => setFormValues({ ...formValues, name: event.target.value })} maxLength="60" required placeholder="e.g. Favorite denim jacket" />
          </label>
          <label htmlFor="link-url">Destination URL
            <input id="link-url" value={formValues.url} onChange={(event) => setFormValues({ ...formValues, url: event.target.value })} type="url" required placeholder="https://example.com/product" />
          </label>
          <label htmlFor="link-description">Short description <span>(optional)</span>
            <input id="link-description" value={formValues.description} onChange={(event) => setFormValues({ ...formValues, description: event.target.value })} maxLength="90" placeholder="Size, color, or why you love it" />
          </label>
          <div className="dialog-actions">
            <button type="button" onClick={() => setDialogOpen(false)}>Cancel</button>
            <button type="submit">{editingIndex === null ? 'Add link' : 'Save changes'}</button>
          </div>
        </form>
      </dialog>
    </main>
  )
}

function App() {
  const [pages, savePages] = usePages()
  const pageId = new URLSearchParams(window.location.search).get('page')
  const selectedPage = pages.find((page) => page.id === pageId)

  if (document.body.dataset.page === 'manage') {
    return <PageManager pages={pages} savePages={savePages} />
  }
  if (pageId) {
    return selectedPage
      ? <CategoryPage page={selectedPage} pages={pages} savePages={savePages} />
      : <main className="not-found"><h1>Page not found</h1><a href="index.html">Back to Mia’s pages</a></main>
  }
  return <MiaLanding pages={pages} />
}

export default App
