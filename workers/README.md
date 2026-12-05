# Run the official starter on Cloudflare Workers

## Run locally

Install Node.js 24 and rustup, then run these commands from the starter root.

```sh
rustup toolchain install 1.99.0 --target wasm32-unknown-unknown
export RUSTUP_TOOLCHAIN=1.99.0
cargo install worker-build --version '=0.9.0' --locked
npm ci
```

The Worker uses Laravel's encrypted cookie sessions. Create a local key once and keep it out of version control.

```sh
(umask 077; set -o noclobber; printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32)" > workers/.dev.vars)
npm run dev:workers
```

## Deploy to Cloudflare

Sign in to Wrangler if needed. Create a separate deployment key once, then replace
`your-laravel-worker` with the Worker name you want in your account.

```sh
npm exec --yes --package=wrangler@4.170.0 -- wrangler login
(umask 077; set -o noclobber; printf 'APP_KEY=base64:%s\n' "$(openssl rand -base64 32)" > workers/.deploy.vars)
npm run build:worker
npm exec --yes --package=wrangler@4.170.0 -- wrangler deploy \
  --config workers/wrangler.jsonc --name your-laravel-worker --secrets-file workers/.deploy.vars
```

Open the URL printed by Wrangler. Keep the same deployment key across releases.
The app uses the request origin by default. Set `APP_URL` in Wrangler if you need to
override it. `INERTIA_SSR` defaults to `true`.

Rust runs the existing Laravel route and passes the Inertia page to React through a Wasm import. Vite builds the renderer from the starter's existing client entry. Wrangler serves the built browser assets, and the Rust build embeds the root view and its Vite asset tags. Both Rust and React run inside one Worker request.

The Worker uses the public [`laravel-workers` adapter](https://github.com/bosunski/laravel-workers-adapter)
with the `inertia-ssr` and `vite` features and its `vite-build` build helper. The Worker manifest pins the adapter and the matching Laravel framework
fork revision. Update the two together so both use the same Laravel types.

## Changes on top of the starter

- `src/worker.rs` passes the existing Laravel application and its embedded views to the adapter.
- `src/app.rs` and the Wasm module guards keep native database, authentication, and channel setup on the native target.
- `vite.config.ts` builds the SSR renderer. The Inertia middleware and Worker build script opt into the adapter helpers.
- `workers/Cargo.toml` and `workers/wrangler.jsonc` build the existing app as WebAssembly and serve its static assets.

The example uses cookie sessions and serves the official Welcome page with its existing routes and components.
