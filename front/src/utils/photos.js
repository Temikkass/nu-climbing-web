import { API_URL } from '../api/client.js'

// Photos in the admin are large. The backend (Next.js) can send a smaller copy of any of them:
// it makes each size once and keeps it, and the browser picks the size that fits the screen.
// The widths and the quality must be allowed in back/next.config.ts.
const PHOTOS = `${API_URL}/api/media/file/`
const WIDTHS = [640, 1080, 1920]
const QUALITY = 85

function resized(url, width) {
    const path = url.slice(API_URL.length)
    return `${API_URL}/_next/image?url=${encodeURIComponent(path)}&w=${width}&q=${QUALITY}`
}

// Attributes for <img>. `sizes` says how wide the photo is on the page, e.g. "(max-width: 720px) 100vw, 330px".
// Pictures that are not from the admin (the default ones) are used as they are.
export function photoAttributes(url, sizes) {
    if (!url?.startsWith(PHOTOS)) return { src: url }
    return {
        sizes,
        srcSet: WIDTHS.map(width => `${resized(url, width)} ${width}w`).join(', '),
        src: resized(url, 1080),
    }
}

// The same for photos inside the text of a post, which arrives from the backend as HTML.
export function withFastPhotos(html) {
    if (!html?.includes('<img')) return html ?? ''
    const template = document.createElement('template')
    template.innerHTML = html
    for (const img of template.content.querySelectorAll('img')) {
        const { src, srcSet, sizes } = photoAttributes(img.getAttribute('src'), '(max-width: 760px) 100vw, 720px')
        img.setAttribute('loading', 'lazy')
        if (srcSet) {
            img.setAttribute('sizes', sizes)
            img.setAttribute('srcset', srcSet)
            img.setAttribute('src', src)
        }
    }
    return template.innerHTML
}

// If a smaller copy cannot be made (for example, Vercel's free monthly limit is used up), show the
// original photo instead. One listener for the whole site, so it also covers photos inside texts.
export function showOriginalIfResizeFails() {
    window.addEventListener('error', event => {
        const img = event.target
        if (!(img instanceof HTMLImageElement) || !img.srcset) return
        const original = new URL(img.src).searchParams.get('url')
        if (!original) return
        img.removeAttribute('srcset')
        img.src = API_URL + original
    }, true)
}
