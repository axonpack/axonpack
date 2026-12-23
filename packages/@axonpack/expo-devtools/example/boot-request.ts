// Runs while modules load, before the provider renders: shows in the Network tab through boot capture.
fetch('https://httpbin.org/get?from=module-load').catch(() => {});
