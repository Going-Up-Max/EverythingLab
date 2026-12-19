// Dev helper: ONLY=<module> (e.g. ONLY=science, or ONLY=science,brain) stubs out every other experiences/<module>/index.ts
// so one module's in-progress files cannot break another's build.
export function onlyPlugin() {
  const only = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean);
  return {
    name: 'only-modules',
    setup(build) {
      if (!only.length) return;
      build.onLoad({ filter: /src[\\/]experiences[\\/][a-z]+[\\/]index\.ts$/ }, (args) => {
        const mod = args.path.split(/[\\/]/).slice(-2)[0];
        if (only.includes(mod)) return null;
        return { contents: 'export const experiences = [];', loader: 'ts' };
      });
    },
  };
}
