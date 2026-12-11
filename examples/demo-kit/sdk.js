// The RouterHouse SDK for the browser demos.
//
// In this repo the demos build (tools/build-demos.mjs) replaces this file with the SDK bundled from packages/sdk, so
// demo.routerhouse.xyz runs the SDK of the same commit from its own origin.
//
// When you copy an example out of the repo, keep this one line: it loads the hosted, version-pinned build (nothing to
// install). Or, once you use npm: `export * from '@routerhouse/sdk';` with your bundler.
export * from 'https://routerhouse.xyz/sdk/0.1.0/routerhouse-sdk.mjs';
