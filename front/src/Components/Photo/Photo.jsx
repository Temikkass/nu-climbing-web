import { photoAttributes } from '../../utils/photos.js'

// An <img> that loads a photo from the admin in the size it is shown. `sizes`: its width on the page.
// Photos load when they are about to be seen; `first` is for the main one at the top of a page.
function Photo({ src, sizes, first = false, ...rest }) {
    return (
        <img
            loading={first ? 'eager' : 'lazy'}
            fetchPriority={first ? 'high' : 'auto'}
            {...photoAttributes(src, sizes)}
            {...rest}
        />
    );
}

export default Photo
