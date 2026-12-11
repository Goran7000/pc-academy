# PC Academy

A pretend Windows 10 computer in the browser that teaches older adults to use a PC,
10 minutes a day for 180 days. It covers files and folders, Notepad, Word, Excel,
Firefox, a practice Claude, printing and scanning, with games, treasure hunts and story missions.

Play: https://goran7000.github.io/pc-academy/

Built for an iPad with a keyboard and mouse (works in any modern browser too).
Profiles: Vera and Vesna. Progress is saved online (Firebase, project `days-to-pro`,
the same accounts as 90 Days to Pro) and on the device.

## Files
- `index.html`: the page
- `css/`: the Windows look (`os.css`), the programs (`apps.css`), the lesson screens (`academy.css`)
- `js/os/`: the pretend computer (windows, files, menus, clipboard, the desk with printers and scanner)
- `js/apps/`: File Explorer, Notepad, Word, Excel, Firefox and its practice websites, Claude, Photos, Scan, Settings, Calculator
- `js/academy/`: sign-in, journey map, curriculum (180 days), lessons, games, the helper

No build step: plain HTML, CSS and JavaScript modules served by GitHub Pages.

## Database rules
`firestore.rules` holds the rules for both games. Deploy with:

    firebase deploy --only firestore:rules --project days-to-pro
