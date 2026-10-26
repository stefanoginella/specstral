declare const SPECSTRAL_VERSION: string | undefined;

// The build injects the plugin.json version. Source runs (tests) see "dev".
export const VERSION: string = typeof SPECSTRAL_VERSION === 'string' ? SPECSTRAL_VERSION : 'dev';
