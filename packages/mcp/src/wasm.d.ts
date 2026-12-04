/** Wrangler bundles a .wasm import as a precompiled module. */
declare module '*.wasm' {
  const module: WebAssembly.Module;
  export default module;
}
