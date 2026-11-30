export type BandSegment = { text: string; tone: 'strong' | 'normal' | 'dim' | 'warning' }

declare module 'claude-code' {
  interface PluginState {
    atelier: { band: BandSegment[][]; launch: number }
  }
}
