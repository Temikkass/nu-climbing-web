import { getGlobal, imageUrl } from './client.js'

// The top of the home page, edited under "Home page" in the admin. Null if the backend is unreachable.
export async function getHome() {
    const doc = await getGlobal('home')
    if (!doc) return null
    return {
        title: doc.title,
        text: doc.text,
        image: doc.image ? imageUrl(doc.image) : null,
    }
}
