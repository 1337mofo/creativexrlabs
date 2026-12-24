# Creative XR Labs website

A static site with no build step and no dependencies except the Archivo typeface.

- `index.html`, `style.css`: the page
- `app.js`: the headline field and the three instruments' screens
- `lab.js`: the instruments themselves, run in Web Workers

To change where enquiries go, edit `ENQUIRIES_TO` at the top of `app.js`.
It can be hosted anywhere that serves files.
