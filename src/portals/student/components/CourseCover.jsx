/* Each course has its own colour and a line diagram of what the subject studies. */
const at = (points) => points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="var(--fill)" />)

const diagrams = {
  // balanced search tree
  tree: <>
    <path d="M236 20 196 46M236 20l40 26M196 46l-20 30M196 46l20 30M276 46l-20 30M276 46l20 30" />
    {at([[236, 20], [196, 46], [276, 46], [176, 76], [216, 76], [256, 76], [296, 76]])}
  </>,
  // two related tables
  database: <>
    <path d="M164 18h58v62h-58zM164 33h58M164 49h58M164 65h58M250 34h58v46h-58zM250 49h58M250 65h58M222 41h14v16h14" />
  </>,
  // processes scheduled on a timeline
  chip: <>
    <path d="M168 14v68h140" />
    <path d="M168 22h42v11h-42zM210 40h28v11h-28zM238 58h52v11h-52z" fill="currentColor" fillOpacity="0.18" />
    <path d="M210 22v60M238 40v42M290 58v24" strokeDasharray="2 4" />
  </>,
  // routers and links
  globe: <>
    <path d="m174 58 38-36 40 24 44-26M174 58l52 18 26-30 34 30 10-56M212 22l14 54M226 76h60" />
    {at([[174, 58], [212, 22], [252, 46], [296, 20], [226, 76], [286, 76]])}
  </>,
  // subset lattice
  solids: <>
    <path d="m238 14-38 22v26l38 22 38-22V36zM200 36l38 22 38-22M238 58v26M200 62l38-22 38 22M238 14v26" />
    {at([[238, 14], [200, 36], [276, 36], [238, 58], [200, 62], [276, 62], [238, 84]])}
  </>,
  // page layout
  browser: <path d="M172 16h132v66H172zM172 30h132M208 30v52M218 42h74M218 52h52M218 62h64M182 42h16M182 52h16" />,
  // sentence structure
  speech: <path d="M168 28h64M242 28h46M168 46h38M216 46h82M168 64h90M268 64h30M168 34h64M216 52h82" />,
}

/* [bright, deep] for each subject: bright behind the diagram, deep behind the text */
const colours = {
  tree: ['#12b886', '#05603f'],
  database: ['#3d8bff', '#1c2fb8'],
  chip: ['#ff8a1f', '#a8330a'],
  globe: ['#9b6bff', '#4a1fa8'],
  solids: ['#ff5ca8', '#9d1256'],
  browser: ['#17c3da', '#075a75'],
  speech: ['#ff6b6b', '#98162f'],
}

export default function CourseCover({ name, className = '', children }) {
  const [bright, deep] = colours[name] ?? colours.browser
  return (
    <div className={`relative isolate overflow-hidden text-white ${className}`} style={{ background: `linear-gradient(205deg, ${bright}, ${deep} 72%)`, '--fill': bright }}>
      <svg aria-hidden viewBox="150 0 170 96" preserveAspectRatio="xMidYMid meet" className="absolute top-12 right-3 -z-10 h-20 w-36 rotate-[-6deg] opacity-40 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        {diagrams[name]}
      </svg>
      {children}
    </div>
  )
}
