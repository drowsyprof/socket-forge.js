# Contributing

[The project board](https://github.com/users/drowsyprof/projects/2) has the work planned in all the repositories. Take something from **Ready**: say so on its issue, and we'll assign it to you.

```bash
npm install
npm test
```

The tests use a pretend server, so they don't need Forge or Java. `node examples/bot.mjs`, run twice, tries the library on a real one.

- The messages come from [Socket Forge's `protocol/` folder](https://github.com/drowsyprof/socket-forge/tree/main/protocol). Change them there first. Then run `npm run protocol` here, with that repository beside this one, and commit `src/protocol.ts`.
- Add a class or method only for what most programs need. For the rest there is `forge.request`, which has every message.
- `examples/frontend` is there to be read. Keep it small and without a framework. Add to it only what a player can't do without.
- Keep the library free of dependencies, and of anything that is one app's own.
- The comments in `src/` become the API reference, so write them for people using the library.

You may use LLMs. You are the author either way: understand the change and be ready to explain it.
