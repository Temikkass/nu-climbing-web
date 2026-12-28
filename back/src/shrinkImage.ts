import { getStorageFilePath } from '@payloadcms/plugin-cloud-storage/utilities'
import { del } from '@vercel/blob'
import type { CollectionAfterChangeHook, CollectionBeforeOperationHook } from 'payload'
import sharp from 'sharp'

// Photos straight from a camera are 15-25 MB. Every uploaded image is made smaller here, so little
// that the difference cannot be seen on the site. The settings were chosen by measuring real photos.
const MAX_SIDE = 2560 // pixels; the widest photo on the site is the full-width one on the home page
const SMALL_ENOUGH = 500 * 1024 // bytes; smaller images are kept exactly as uploaded

type Crop = { x: number; y: number; width: number; height: number } // x, y in %, the rest in pixels

// Returns the smaller image, or null if the original should be kept.
export async function shrinkImage(input: Buffer | string, inputSize: number, crop?: Crop) {
  const { autoOrient, format, pages = 1 } = await sharp(input).metadata()
  if (pages > 1) return null // animated: shrinking would keep only the first frame

  const tooLarge = Math.max(autoOrient.width, autoOrient.height) > MAX_SIDE
  if (!crop && !tooLarge && inputSize <= SMALL_ENOUGH) return null

  // autoOrient: phones save photos sideways plus a "rotate me" note, which is not kept.
  let image = sharp(input).autoOrient()
  if (crop) {
    const left = Math.min(Math.floor((crop.x / 100) * autoOrient.width), autoOrient.width - 1)
    const top = Math.min(Math.floor((crop.y / 100) * autoOrient.height), autoOrient.height - 1)
    image = image.extract({
      left,
      top,
      width: Math.max(1, Math.min(Math.round(crop.width), autoOrient.width - left)),
      height: Math.max(1, Math.min(Math.round(crop.height), autoOrient.height - top)),
    })
  }
  image = image.resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })

  // PNG and WebP can be transparent, JPEG cannot. PNG photos are huge, so they become WebP.
  const jpeg = format === 'jpeg'
  const data = await (jpeg
    ? image.jpeg({ quality: 85, mozjpeg: true, chromaSubsampling: '4:4:4' })
    : image.webp({ quality: 90, smartSubsample: true })
  ).toBuffer()

  if (!crop && data.length >= inputSize) return null
  return { data, mimetype: jpeg ? 'image/jpeg' : 'image/webp', extension: jpeg ? 'jpg' : 'webp' }
}

// "photo.png" -> "photo.webp"; "photo.JPG" and "photo.jpeg" already say what they are.
function rename(name: string, extension: string) {
  const current = name.match(/\.([^.]+)$/)?.[1].toLowerCase()
  if (current === extension || (current === 'jpeg' && extension === 'jpg')) return name
  return `${name.replace(/\.[^.]+$/, '')}.${extension}`
}

// Runs before Payload saves an upload. On Vercel the browser has already put the original into Blob
// and Payload has downloaded it to a temporary file. We hand Payload the small image instead, without
// clientUploadContext ("already stored"), so it is written to Blob over the original.
//
// Do not replace this with `resizeOptions` in Media.ts: for files uploaded straight to Blob,
// Payload 3.91 + storage-vercel-blob would then overwrite the image with an empty file.
export const shrinkUpload: CollectionBeforeOperationHook = async ({ args, req }) => {
  const { file } = req
  // This runs before Payload checks permissions: do no work for strangers, they get refused next.
  if (!file || (!req.user && req.payloadAPI !== 'local')) return args

  const edits = req.query?.uploadEdits as
    | { crop?: { x: number; y: number }; widthInPixels?: number; heightInPixels?: number }
    | undefined
  const crop = edits?.crop && {
    x: Number(edits.crop.x),
    y: Number(edits.crop.y),
    width: Number(edits.widthInPixels),
    height: Number(edits.heightInPixels),
  }

  let small: Awaited<ReturnType<typeof shrinkImage>>
  try {
    small = await shrinkImage(file.tempFilePath || file.data, file.size, crop)
  } catch (err) {
    // Not a readable image, or something unusual: Payload checks the file itself and decides.
    req.payload.logger.warn({ err, msg: `Could not shrink ${file.name}, keeping it as it is` })
    return args
  }
  if (!small) return args

  // The crop is done. Payload saves the document twice, and would crop again if it still saw this.
  if (crop) delete req.query.uploadEdits
  const name = rename(file.name, small.extension)
  const { clientUploadContext } = file as { clientUploadContext?: unknown }
  if (clientUploadContext) {
    // For deleteReplacedOriginal below.
    const path = await getStorageFilePath({
      clientUploadContext,
      collection: req.payload.collections.media.config,
      filename: file.name,
      req,
    })
    req.context.shrunkOriginal = { name: file.name, path }
  }
  req.file = { name, data: small.data, mimetype: small.mimetype, size: small.data.length }
  return args
}

// The small image normally overwrites the large original in Blob. If it was saved under another name
// (photo.png -> photo.webp), the original would stay there forever, so delete it.
export const deleteReplacedOriginal: CollectionAfterChangeHook = async ({ doc, req }) => {
  const original = req.context.shrunkOriginal as { name: string; path: string } | undefined
  delete req.context.shrunkOriginal
  if (original && original.name !== doc.filename) {
    try {
      await del(original.path, { token: process.env.BLOB_READ_WRITE_TOKEN })
    } catch (err) {
      req.payload.logger.warn({ err, msg: `Could not delete the large original ${original.path} from Blob` })
    }
  }
  return doc
}
