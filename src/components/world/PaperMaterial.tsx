'use client'

import { createContext, useContext } from 'react'
import type { Side } from 'three'

export type MaterialKind = 'standard' | 'lambert' | 'basic'

export const MaterialContext = createContext<MaterialKind>('standard')

type Props = {
  color?: string
  vertexColors?: boolean
  flatShading?: boolean
  roughness?: number
  metalness?: number
  side?: Side
  transparent?: boolean
  opacity?: number
  depthWrite?: boolean
}

export default function PaperMaterial({ roughness, metalness, flatShading, ...rest }: Props) {
  const kind = useContext(MaterialContext)

  if (kind === 'lambert') {
    return <meshLambertMaterial flatShading={flatShading} {...rest} />
  }

  if (kind === 'basic') {
    return <meshBasicMaterial {...rest} />
  }

  return (
    <meshStandardMaterial
      roughness={roughness}
      metalness={metalness}
      flatShading={flatShading}
      {...rest}
    />
  )
}
