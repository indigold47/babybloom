// jest-expo installs lazy getters for Expo globals that try to load native modules.
// Predefine safe stubs before any test module triggers them.
const defs = {
  structuredClone: (obj) => JSON.parse(JSON.stringify(obj)),
  queueMicrotask: (fn) => Promise.resolve().then(fn),
  __ExpoImportMetaRegistry: new Map(),
};
for (const [name, impl] of Object.entries(defs)) {
  try {
    Object.defineProperty(globalThis, name, {
      value: impl,
      writable: true,
      configurable: true,
    });
  } catch (_) {}
}
