// Auto-generated at build time by scripts/build.mjs.
// Also supports bundler-level define injection via __BUILD_TIME__.
declare const __BUILD_TIME__: string | undefined;

const GENERATED_BUILD_TIME = '2027-01-01 17:03 JST';

export const APP_BUILD_TIME: string =
  typeof __BUILD_TIME__ === 'string' && __BUILD_TIME__.length > 0
    ? __BUILD_TIME__
    : GENERATED_BUILD_TIME;
