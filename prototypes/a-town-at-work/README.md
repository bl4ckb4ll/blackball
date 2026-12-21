# A Town at Work

Open `index.html` in a browser. The prototype works from local files. Links to
evidence records open the corresponding source pages when online.

This snapshot preserves the December 4, 2026 prototype. The original Python packer remains pending migration to Ithon.

## Edit the scene and records

| File | Contents |
| --- | --- |
| `scene.svg` | Original illustration on a 1000 × 600 canvas |
| `scene.js` | Hotspot labels, coordinates, and starting record IDs |
| `delivery.js` | Delivery records and evidence links drawn from Blackball issue #196 |
| `exploration.js` | Food, equipment repair, and household paper records |
| `app.js`, `styles.css` | Reading interface and layout |

The two data files are plain JavaScript records and can be edited independently.
Each stable ID maps to a `kind`, `status`, `title`, and `body`. A record can also
carry `links` with a reader-facing `question` and a target record ID `to`, and
`sources` with a `label` and `url`. Add a source for each documented record and
keep the question text and body as specific as the source allows.

- `documented` means a cited record supports the statement at the scope stated.
- `illustrative` means a plausible role, object, or situation in the scene.
- `open` means the link is unresolved and the record names evidence that could resolve it.

To make a standalone copy, run `python3 pack.py a-town-at-work.html` from this
directory. The resulting HTML embeds the same data, illustration and interface.
