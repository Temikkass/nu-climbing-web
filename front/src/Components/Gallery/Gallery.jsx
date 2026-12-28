import { useEffect, useRef, useState } from 'react'
import Photo from '../Photo/Photo.jsx'
import styles from './Gallery.module.css'

// A grid of photos. Clicking one opens it large; arrows (or arrow keys) switch photos, Esc closes.
function Gallery({ photos }) {
    const dialog = useRef(null)
    const [index, setIndex] = useState(null)
    const isOpen = index !== null
    const many = photos.length > 1

    useEffect(() => {
        if (isOpen && !dialog.current.open) dialog.current.showModal()
    }, [isOpen])

    const move = step => setIndex(i => (i + step + photos.length) % photos.length)

    function onKeyDown(event) {
        if (event.key === 'ArrowLeft') move(-1)
        if (event.key === 'ArrowRight') move(1)
    }

    // A click on the dark area around the photo closes it.
    function onClick(event) {
        if (event.target === dialog.current) dialog.current.close()
    }

    return (
        <section className={styles.gallery}>
            <h2>Photos</h2>
            <div className={styles.grid}>
                {photos.map((photo, i) => (
                    <button
                        key={photo.id}
                        type="button"
                        className={styles.thumb}
                        onClick={() => setIndex(i)}
                        aria-label={`Open photo ${i + 1} of ${photos.length}`}
                    >
                        <Photo src={photo.url} alt={photo.alt} sizes="(max-width: 720px) 50vw, 330px" />
                    </button>
                ))}
            </div>

            {isOpen && (
                <dialog
                    ref={dialog}
                    className={styles.viewer}
                    aria-label="Photo viewer"
                    onClose={() => setIndex(null)}
                    onKeyDown={onKeyDown}
                    onClick={onClick}
                >
                    <Photo src={photos[index].url} alt={photos[index].alt} sizes="100vw" first />
                    <button type="button" className={styles.close} onClick={() => dialog.current.close()} aria-label="Close">×</button>
                    {many && (
                        <>
                            <button type="button" className={styles.previous} onClick={() => move(-1)} aria-label="Previous photo">‹</button>
                            <button type="button" className={styles.next} onClick={() => move(1)} aria-label="Next photo">›</button>
                            <span className={styles.count}>{index + 1} / {photos.length}</span>
                        </>
                    )}
                </dialog>
            )}
        </section>
    );
}

export default Gallery
