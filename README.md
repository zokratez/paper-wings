# Paper Wings

Paper Wings (app name: Paper Wings World) is an Expo app for folding a real paper airplane from on-screen cards and fold videos, then flying that plane in a 3D world.

## Where the code is

The default branch (`main`) is an empty repository initial commit. The app itself is on these branches:

- `codex/m0-boot` — Expo app (flight, fold videos, card art, regions, EAS iOS dev client).
- `test/state-catalog-property` — the same app plus property tests for the flight store and plane catalog.

A checkout of `main` alone has no application files. To run the app, check out one of the branches above, then:

```sh
npm install
npm start
```

The Expo slug is `paper-wings`. Bundle IDs are `com.ooabisabi.paperwings`.
