// Lets `node --test` run the app's TypeScript sources directly (Node >= 22.18
// strips types natively). Mirrors the bundler's extensionless resolution:
// `./foo` -> `./foo.ts`, and CommonJS package subpaths like `next/server` ->
// `next/server.js`, and the `@/` alias (tsconfig paths) -> `src/`.
import { registerHooks } from 'node:module';

const SRC = new URL('../src/', import.meta.url);

const HAS_EXTENSION = /\.[cm]?[jt]sx?$/;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      specifier = new URL(specifier.slice(2), SRC).href;
    }
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (HAS_EXTENSION.test(specifier) || specifier.startsWith('node:')) {
        throw error;
      }
      const isRelative = specifier.startsWith('.') || specifier.startsWith('file:');
      return nextResolve(`${specifier}${isRelative ? '.ts' : '.js'}`, context);
    }
  },
});
