export type BandSegment = { text: string; tone: 'strong' | 'normal' | 'dim' | 'warning' }

// Work item of `atelier status --json`, as the band reads it: `needsPlan` is true while its plan is still
// to be accepted; absent, the plan is accepted. `supervision` is the level in force, null while none is
// written; `supervisionProblem` says why a written one cannot be read.
export type BandWorkItem = { needsPlan?: boolean; supervision?: string | null; supervisionProblem?: string | null }

declare module 'claude-code' {
  interface PluginState {
    atelier: { band: { lines: BandSegment[][]; footer: string }; launch: number }
  }
}
