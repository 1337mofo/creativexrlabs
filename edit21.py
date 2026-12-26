# Turns the v14 form into one that sends by itself. Run inside a copy of the site, only once enquiry.creativexrlabs.com answers
def ed(p, *pairs):
    s = open(p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, a, s.count(a)); s = s.replace(a, b)
    open(p, 'w').write(s)
ed('app.js', ("""  f.addEventListener('submit', e => {
    e.preventDefault(); if (!ready()) return;
    location.href""", """  const send = f.querySelector('.btn.dark');
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (send.disabled || !ready()) return;
    send.disabled = true; note.textContent = 'Sending';
    let sent = false;
    try {
      const r = await fetch('https://enquiry.creativexrlabs.com/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(f))), signal: AbortSignal.timeout(15000) });
      sent = r.ok;
    } catch {}
    send.disabled = false;
    if (sent) { f.reset(); note.textContent = 'Sent. We will answer by email.'; return; }
    location.href"""),
  ("`Your email app should have opened", "`We could not send it from here, so your email app should have opened"))
ed('index.html', ("connect-src 'self' https://see.creativexrlabs.com;", "connect-src 'self' https://see.creativexrlabs.com https://enquiry.creativexrlabs.com;"),
  ('<button class="btn dark">Write the email</button>', '<button class="btn dark">Send it</button>'),
  ('    <p id="ask-note" role="status"></p>', '    <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>\n    <p id="ask-note" role="status">Your message comes to us as an email. This site keeps no copy.</p>'))
open('style.css', 'a').write('\n.trap { position: absolute; left: -9999px }\n')
