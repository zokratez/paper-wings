# Fold videos

Add optional clips using the same prefixes as the fold cards, for example
`dart-1.mp4`, `nakamura-3.mp4`, or `bird-5.mp4`.

Run `npm run prepare:fold-videos` after adding clips. The command preserves the
source locally under the ignored `source/` folder, then prepares the bundled
asset as a muted, maximum-six-second, 720p H.265 MP4 and regenerates the static
Metro asset manifest. App start and typecheck run this command automatically.
