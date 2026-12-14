import { atom } from 'nanostores'

import type { Basket } from './basket'

/** The shopping basket, shared by the scan screen (which fills it) and checkout (which pays and empties it). */
export const $basket = atom<Basket>([])
