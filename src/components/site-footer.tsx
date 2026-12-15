import { AUTHOR_URL, REPOSITORY_URL, SAY42_URL } from '../lib/site'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Built by <a href={AUTHOR_URL}>Alexander Kadyrov</a> · <a href={REPOSITORY_URL}>Source on GitHub</a>
      </p>
      <p>
        Also by Alexander: <a href={SAY42_URL}>Say42</a>, post on social media every day, even when your week gets busy.
      </p>
      <p className="small">
        Nothing you drop in is uploaded or stored. The files are made on your device. Icons follow the common modern
        set: an SVG, an <code>.ico</code> fallback, a 180 px iPhone icon, 192 and 512 px manifest icons and a maskable
        Android icon.
      </p>
    </footer>
  )
}
