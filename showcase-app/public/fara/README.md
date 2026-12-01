# Paper & Vow V2 release source

The authoritative self-contained V2 artifact is this directory's index.html.
It was imported unchanged from the approved paper-and-vow-v2-source.zip.
Source ZIP SHA-256 is f0f16aa290d1335e374834862af3ead263f97035b392c2b6df1bc136910f58c7.
The visible entry heading is "Made for your day."

Next.js copies this public directory to out/fara during the normal Showcase
export. The postbuild check verifies the exact V2 bytes and route fallback.
Copy that export to showcase/fara when preparing a future scoped release.
Do not replace this artifact with a build of the older standalone Vite demo.

legacy.html preserves the previous live entry point. The existing legacy
assets remain in showcase/fara/assets. The .htaccess fallback routes existing
non-file subpaths such as catalogue, product, editor, invitation, review,
confirmed and management to legacy.html. The root entry loads V2, whose
digital, print, guest and studio views use hash routes.

V2 contains fictional sample data and simulated payments. RSVP and orders are
local to the visitor's browser. Publishing a sample invitation encodes fictional
event details in a guest-link snapshot. No real payment, contact, fulfilment or
notification integration is connected.

For the 2026-12-02 release, upload only showcase/fara/legacy.html,
showcase/fara/.htaccess and showcase/fara/index.html. Publish index.html last.
The public Showcase card already targets /showcase/fara/.
