export type BandSegment = { text: string; tone: 'strong' | 'normal' | 'dim' | 'warning' }

// Work item of `atelier status --json`, as the band reads it: `needsPlan` is true while its plan is still
// to be accepted; absent, the plan is accepted.
export type BandWorkItem = { needsPlan?: boolean }

declare module 'claude-code' {
  interface PluginState {
    atelier: { band: { lines: BandSegment[][]; footer: string }; launch: number }
  }
}
