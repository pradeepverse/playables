import type { Phrase } from '../../lib/speech'
import type { KidLook } from './Kid'
import p from './phrases.json'

export type KidInfo = { id: string; name: Phrase; look: KidLook; /** what they get up to most */ quirk: Mischief }
export type Mischief = 'sleep' | 'dance' | 'hiccup' | 'window' | 'eat' | 'plane' | 'handup' | 'chat'

/** The class: Tamil, Malayalam, Telugu and Kannada names, all easy to say. Seat order = desk order. */
export const KIDS: KidInfo[] = [
  { id: 'kavin', name: p.n_kavin, quirk: 'handup', look: { skin: '#a0673c', hair: '#2a1c18', style: 'side' } },
  { id: 'malar', name: p.n_malar, quirk: 'window', look: { skin: '#8d5524', hair: '#1f1512', style: 'plaits', girl: true, ribbon: '#ff6fa5', flower: true, bindi: true } },
  { id: 'meena', name: p.n_meena, quirk: 'chat', look: { skin: '#c68642', hair: '#2a1c18', style: 'puffs', girl: true, ribbon: '#e84a5f', bindi: true } },
  { id: 'unni', name: p.n_unni, quirk: 'sleep', look: { skin: '#c68642', hair: '#1f1512', style: 'curly' } },
  { id: 'anu', name: p.n_anu, quirk: 'hiccup', look: { skin: '#e0ac69', hair: '#3b2418', style: 'bun', girl: true, glasses: true } },
  { id: 'ravi', name: p.n_ravi, quirk: 'dance', look: { skin: '#8d5524', hair: '#1f1512', style: 'crop', tilak: true } },
  { id: 'chinnu', name: p.n_chinnu, quirk: 'plane', look: { skin: '#a0673c', hair: '#2a1c18', style: 'bob', girl: true, ribbon: '#ffc93c', size: 0.86 } },
  { id: 'appu', name: p.n_appu, quirk: 'eat', look: { skin: '#e0ac69', hair: '#2a1c18', style: 'crop', glasses: true } },
  { id: 'kavya', name: p.n_kavya, quirk: 'chat', look: { skin: '#a0673c', hair: '#1f1512', style: 'plaits', girl: true, ribbon: '#ffc93c' } },
]
