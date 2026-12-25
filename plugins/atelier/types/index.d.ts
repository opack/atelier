export type BandSegment = { text: string; tone: 'strong' | 'normal' | 'dim' | 'warning' }

declare module 'claude-code' {
  interface PluginState {
    atelier: { band: { lines: BandSegment[][]; footer: string }; launch: number }
  }
}
