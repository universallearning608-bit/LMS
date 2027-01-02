/* The connection to Supabase. Without the two VITE_SUPABASE_ settings there is no server: the portals then
   run as the demo they were, on sample data kept in the browser. */
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const server = url && key ? createClient(url, key) : null

/* who is signed in; filled by session.js before any portal code is loaded */
export const account = { id: '', role: '' }

/* Calls one of the lms_ database functions. Throws an Error whose message can be shown to the person. */
export async function call(name, args) {
  const { data, error } = await server.rpc(name, args)
  if (!error) return data
  /* P0001 and 42501 are the functions' own messages; anything else is not written for people */
  const own = ['P0001', '42501'].includes(error.code) && !error.message.startsWith('permission denied')
  if (!own) console.error(name, error)
  throw new Error(own ? error.message : 'The server did not accept this. Check your connection and try again.')
}
