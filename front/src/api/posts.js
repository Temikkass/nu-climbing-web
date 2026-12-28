import { getDoc, imageUrl, listDocs, paragraphs } from './client.js'
import { withFastPhotos } from '../utils/photos.js'

const pad = n => String(n).padStart(2, '0')

// Backend document -> the shape the pages use. card_date: 29.08.2026
function toPost(doc) {
    const date = new Date(doc.publishedAt)
    return {
        id: doc.id,
        title: doc.title,
        image: imageUrl(doc.image),
        card_date: `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`,
        // Formatted text for the page itself, plain paragraphs for card previews.
        html: withFastPhotos(doc.bodyHtml),
        text: paragraphs(doc.bodyText),
        // Photos for the grid at the end. A photo deleted in the admin has no url: skip it.
        gallery: (doc.gallery ?? []).filter(photo => photo?.url).map(photo => ({
            id: photo.id,
            url: imageUrl(photo),
            alt: photo.alt ?? '',
        })),
    }
}

// Newest first.
export async function getPosts() {
    return (await listDocs('posts', { sort: '-publishedAt' })).map(toPost)
}

export async function getLatestPost() {
    return (await getLatestPosts(1))[0] ?? null
}

export async function getLatestPosts(count) {
    return (await listDocs('posts', { sort: '-publishedAt', limit: count })).map(toPost)
}

export async function getPost(id) {
    const doc = await getDoc('posts', id)
    return doc ? toPost(doc) : null
}
