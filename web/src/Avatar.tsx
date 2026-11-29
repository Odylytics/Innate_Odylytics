import type { Persona } from './story'

// Illustrations: Open Peeps by Pablo Stanley (CC0), bust SVGs exported from Figma and cropped to a square.
export default function Avatar({ p, size = 40, className = '' }: { p: Persona; size?: number; className?: string }) {
  return <img className={`avatar ${className}`} src={`${import.meta.env.BASE_URL}avatars/${p.id}.svg`} width={size} height={size} alt="" />
}
