/* Runs JavaScript test cases in a background worker, stopped after two seconds. */
const source = `onmessage = ({ data: { code, tests } }) => postMessage(tests.map((t) => {
  try {
    const got = JSON.stringify(new Function(code + '\\n;return (' + t.call + ')')())
    const want = JSON.stringify(new Function('return (' + t.expect + ')')())
    return { pass: got === want, got: String(got) }
  } catch (e) { return { pass: false, got: String(e.message) } }
}))`

export function runTests(code, tests) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    const worker = new Worker(url)
    const end = (result) => { clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); resolve(result) }
    const timer = setTimeout(() => end(tests.map(() => ({ pass: false, got: 'Stopped after 2 seconds. Check for an endless loop.' }))), 2000)
    worker.onmessage = (e) => end(e.data)
    worker.onerror = (e) => { e.preventDefault(); end(tests.map(() => ({ pass: false, got: e.message }))) }
    worker.postMessage({ code, tests })
  })
}
