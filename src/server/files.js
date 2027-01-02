/* Uploaded files of signed-in teachers, in the private lms-files bucket as <college>/<teacher>/<random name>.
   A student can open one only once it is part of something published in their class; the server decides that. */
import { tenant } from '../portals/teacher/services/tenant'
import { account, server } from './client'

const bucket = () => server.storage.from('lms-files')

/* a server file's id is its path; files kept in the browser have short ids without a slash */
export const isServerFile = (id) => String(id).includes('/')
export const filesOnServer = () => Boolean(server && account.role === 'teacher')

/* The type is set from the extension and not from what the uploader sent: a web page named notes.pdf must not
   open as a page, where it could act as the person reading it. */
const kinds = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', txt: 'text/plain', csv: 'text/csv',
}
const extension = (name) => name.match(/\.([a-z0-9]{1,8})$/i)?.[1].toLowerCase() ?? ''
const kindOf = (name) => kinds[extension(name)] ?? 'application/octet-stream'

export async function upload(file) {
  const ext = extension(file.name)
  const path = `${tenant.id}/${account.id}/${crypto.randomUUID()}${ext && `.${ext}`}`
  const { error } = await bucket().upload(path, new Blob([file], { type: kindOf(file.name) }), { contentType: kindOf(file.name) })
  if (error) throw error
  return path
}

export async function fetchFile(path) {
  const { data, error } = await bucket().download(path)
  if (error) throw error
  return new Blob([data], { type: kindOf(path) })
}

export async function removeFile(path) {
  const { error } = await bucket().remove([path])
  if (error) throw error
}
